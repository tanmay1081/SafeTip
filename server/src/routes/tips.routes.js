import express from "express";
import { pool } from "../db/pool.js";
import { requireOfficer } from "../middleware/auth.middleware.js";
import { encryptTip, decryptTip } from "../services/crypto.service.js";
import { getSimilarityAgainstRecent } from "../services/nlp.service.js";
import { computeActionabilityScore } from "../services/scoring.service.js";
import { generateCitizenToken, hashToken } from "../services/token.service.js";

const tipsRouter = express.Router();

tipsRouter.get("/token", (_req, res) => {
  const token = generateCitizenToken();
  res.json({ token });
});

tipsRouter.post("/submit", async (req, res, next) => {
  const client = await pool.connect();

  try {
    const {
      token,
      zone,
      content,
      locationText,
      substanceType,
      timeWindowText,
      vehicleDescription,
      personDescription
    } = req.body;

    if (!token || !zone || !content) {
      const err = new Error("token, zone, and content are required");
      err.status = 400;
      throw err;
    }

    const trimmedContent = String(content).trim();
    if (trimmedContent.length < 10) {
      const err = new Error("Tip content must be at least 10 characters");
      err.status = 400;
      throw err;
    }

    const tokenHash = hashToken(String(token));

    await client.query("BEGIN");

    let tokenRow = await client.query(
      "SELECT * FROM reporter_tokens WHERE token_hash = $1 FOR UPDATE",
      [tokenHash]
    );

    if (!tokenRow.rows.length) {
      tokenRow = await client.query(
        `INSERT INTO reporter_tokens (token_hash, last_hour_reset_at)
         VALUES ($1, NOW())
         RETURNING *`,
        [tokenHash]
      );
    }

    let reporter = tokenRow.rows[0];

    const lastReset = reporter.last_hour_reset_at
      ? new Date(reporter.last_hour_reset_at)
      : null;
    const now = new Date();

    if (!lastReset || now.getTime() - lastReset.getTime() >= 60 * 60 * 1000) {
      const resetResult = await client.query(
        `UPDATE reporter_tokens
         SET tip_count_last_hour = 0,
             last_hour_reset_at = NOW(),
             updated_at = NOW()
         WHERE token_hash = $1
         RETURNING *`,
        [tokenHash]
      );
      reporter = resetResult.rows[0];
    }

    if (reporter.tip_count_last_hour >= 5) {
      await client.query(
        `UPDATE reporter_tokens
         SET is_flagged = TRUE,
             updated_at = NOW()
         WHERE token_hash = $1`,
        [tokenHash]
      );
      await client.query("COMMIT");

      return res.status(429).json({
        message: "Rate limit exceeded: max 5 tips per token per hour"
      });
    }

    const tipsTodayResult = await client.query(
      `SELECT COUNT(*)::int AS count
       FROM tips
       WHERE token_hash = $1 AND created_at >= NOW() - INTERVAL '24 hours'`,
      [tokenHash]
    );

    const recentTipsResult = await client.query(
      `SELECT encrypted_content, iv, auth_tag
       FROM tips
       ORDER BY created_at DESC
       LIMIT 50`
    );

    const recentPlainTips = recentTipsResult.rows
      .map((row) => {
        try {
          return decryptTip({
            iv: row.iv,
            authTag: row.auth_tag,
            cipherText: row.encrypted_content
          });
        } catch {
          return "";
        }
      })
      .filter(Boolean);

    const similarity = getSimilarityAgainstRecent(trimmedContent, recentPlainTips);

    const scoreResult = computeActionabilityScore({
      contentLength: trimmedContent.length,
      locationText,
      substanceType,
      timeWindowText,
      vehicleDescription,
      personDescription,
      isDuplicate: similarity.maxSimilarity > 0.85,
      isSuspicious: similarity.maxSimilarity > 0.7,
      tipsToday: tipsTodayResult.rows[0].count,
      tokenFlagged: reporter.is_flagged,
      confirmedCount: reporter.confirmed_count,
      falseCount: reporter.false_count
    });

    const encrypted = encryptTip(trimmedContent);

    const insertTipResult = await client.query(
      `INSERT INTO tips (
        token_hash,
        zone,
        encrypted_content,
        iv,
        auth_tag,
        content_length,
        location_text,
        substance_type,
        time_window_text,
        vehicle_description,
        person_description,
        duplicate_similarity,
        is_duplicate,
        is_suspicious,
        actionability_score,
        score_breakdown
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16::jsonb
      ) RETURNING id, actionability_score, is_duplicate, is_suspicious, duplicate_similarity`,
      [
        tokenHash,
        zone,
        encrypted.cipherText,
        encrypted.iv,
        encrypted.authTag,
        trimmedContent.length,
        locationText || null,
        substanceType || null,
        timeWindowText || null,
        vehicleDescription || null,
        personDescription || null,
        similarity.maxSimilarity,
        similarity.maxSimilarity > 0.85,
        similarity.maxSimilarity > 0.7,
        scoreResult.score,
        JSON.stringify(scoreResult.breakdown)
      ]
    );

    await client.query(
      `UPDATE reporter_tokens
       SET tip_count_total = tip_count_total + 1,
           tip_count_last_hour = tip_count_last_hour + 1,
           last_submission_at = NOW(),
           updated_at = NOW()
       WHERE token_hash = $1`,
      [tokenHash]
    );

    await client.query("COMMIT");

    res.status(201).json({
      message: "Tip submitted successfully",
      tip: insertTipResult.rows[0]
    });
  } catch (error) {
    await client.query("ROLLBACK");
    next(error);
  } finally {
    client.release();
  }
});

tipsRouter.get("/dashboard", requireOfficer, async (req, res, next) => {
  try {
    const zone = String(req.query.zone || req.officer.zone);
    const minScore = Number(req.query.minScore || 0);
    const status = req.query.status ? String(req.query.status) : null;
    const onlyFlagged = req.query.flagged === "true";

    const params = [];//zone, minScore];
    let query = `
      SELECT
        t.id,
        t.zone,
        t.encrypted_content,
        t.iv,
        t.auth_tag,
        t.location_text,
        t.substance_type,
        t.time_window_text,
        t.vehicle_description,
        t.person_description,
        t.duplicate_similarity,
        t.is_duplicate,
        t.is_suspicious,
        t.actionability_score,
        t.score_breakdown,
        t.status,
        t.officer_notes,
        t.created_at,
        rt.is_flagged AS token_flagged,
        rt.confirmed_count,
        rt.false_count
      FROM tips t
      JOIN reporter_tokens rt ON rt.token_hash = t.token_hash
    
    `;
      //WHERE t.zone = $1
      //  AND t.actionability_score >= $2

    if (status) {
      params.push(status);
      query += ` AND t.status = $${params.length}`;
    }

    if (onlyFlagged) {
      query += " AND (t.is_duplicate = TRUE OR t.is_suspicious = TRUE OR rt.is_flagged = TRUE)";
    }

    query += " ORDER BY t.actionability_score DESC, t.created_at DESC LIMIT 200";

    const result = await pool.query(query, params);

    const tips = result.rows.map((row) => {
      let content = "Unable to decrypt tip";
      try {
        content = decryptTip({
          iv: row.iv,
          authTag: row.auth_tag,
          cipherText: row.encrypted_content
        });
      } catch {
        content = "Unable to decrypt tip";
      }

      return {
        id: row.id,
        zone: row.zone,
        content,
        locationText: row.location_text,
        substanceType: row.substance_type,
        timeWindowText: row.time_window_text,
        vehicleDescription: row.vehicle_description,
        personDescription: row.person_description,
        actionabilityScore: row.actionability_score,
        duplicateSimilarity: Number(row.duplicate_similarity),
        isDuplicate: row.is_duplicate,
        isSuspicious: row.is_suspicious,
        tokenFlagged: row.token_flagged,
        reliability: {
          confirmedCount: row.confirmed_count,
          falseCount: row.false_count
        },
        scoreBreakdown: row.score_breakdown,
        status: row.status,
        officerNotes: row.officer_notes,
        createdAt: row.created_at
      };
    });

    res.json({ tips });
  } catch (error) {
    next(error);
  }
});

tipsRouter.patch("/:id/outcome", requireOfficer, async (req, res, next) => {
  const client = await pool.connect();

  try {
    const { id } = req.params;
    const { outcome, notes } = req.body;

    if (!["confirmed", "false", "pending"].includes(outcome)) {
      const err = new Error("Outcome must be confirmed, false, or pending");
      err.status = 400;
      throw err;
    }

    await client.query("BEGIN");

    const tipResult = await client.query(
      "SELECT id, token_hash FROM tips WHERE id = $1 FOR UPDATE",
      [id]
    );

    if (!tipResult.rows.length) {
      const err = new Error("Tip not found");
      err.status = 404;
      throw err;
    }

    const tip = tipResult.rows[0];

    const existingOutcomeResult = await client.query(
      "SELECT outcome FROM tip_outcomes WHERE tip_id = $1 FOR UPDATE",
      [id]
    );

    const previousOutcome = existingOutcomeResult.rows[0]?.outcome || "pending";

    await client.query(
      `UPDATE tips
       SET status = $1,
           officer_notes = $2,
           updated_at = NOW()
       WHERE id = $3`,
      [outcome, notes || null, id]
    );

    if (existingOutcomeResult.rows.length) {
      await client.query(
        `UPDATE tip_outcomes
         SET outcome = $1,
             notes = $2,
             updated_by = $3,
             updated_at = NOW()
         WHERE tip_id = $4`,
        [outcome, notes || null, req.officer.id, id]
      );
    } else {
      await client.query(
        `INSERT INTO tip_outcomes (tip_id, outcome, notes, updated_by)
         VALUES ($1, $2, $3, $4)`,
        [id, outcome, notes || null, req.officer.id]
      );
    }

    let confirmedDelta = 0;
    let falseDelta = 0;

    if (previousOutcome === "confirmed") {
      confirmedDelta -= 1;
    }
    if (previousOutcome === "false") {
      falseDelta -= 1;
    }

    if (outcome === "confirmed") {
      confirmedDelta += 1;
    }
    if (outcome === "false") {
      falseDelta += 1;
    }

    if (confirmedDelta !== 0 || falseDelta !== 0) {
      await client.query(
        `UPDATE reporter_tokens
         SET confirmed_count = GREATEST(0, confirmed_count + $1),
             false_count = GREATEST(0, false_count + $2),
             updated_at = NOW()
         WHERE token_hash = $3`,
        [confirmedDelta, falseDelta, tip.token_hash]
      );
    }

    await client.query("COMMIT");

    res.json({ message: "Outcome updated" });
  } catch (error) {
    await client.query("ROLLBACK");
    next(error);
  } finally {
    client.release();
  }
});

export { tipsRouter };
