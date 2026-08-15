import { useEffect, useMemo, useState } from "react";
import {
  apiFetch,
  clearOfficerSession,
  getOfficerProfile,
  getOfficerToken
} from "../api";

function riskTone(tip) {
  if (tip.actionabilityScore >= 80) {
    return "border-accent-500/50";
  }
  if (tip.isDuplicate || tip.tokenFlagged) {
    return "border-danger/50";
  }
  return "border-base-700";
}

export default function OfficerDashboard() {
  const profile = useMemo(() => getOfficerProfile(), []);
  const [tips, setTips] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [filters, setFilters] = useState({
    minScore: 0,
    status: "",
    flagged: false,
    zone: profile?.zone || "Delhi-North"
  });

  const loadTips = async () => {
    setLoading(true);
    setError("");

    try {
      const query = new URLSearchParams();
      query.set("zone", filters.zone);
      query.set("minScore", String(filters.minScore));
      if (filters.status) {
        query.set("status", filters.status);
      }
      if (filters.flagged) {
        query.set("flagged", "true");
      }

      const data = await apiFetch(`/tips/dashboard?${query.toString()}`, {
        headers: {
          Authorization: `Bearer ${getOfficerToken()}`
        }
      });

      setTips(data.tips);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTips();
  }, []);

  const updateOutcome = async (tipId, outcome) => {
    const notes = window.prompt("Optional officer notes", "") || "";

    try {
      await apiFetch(`/tips/${tipId}/outcome`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${getOfficerToken()}`
        },
        body: JSON.stringify({ outcome, notes })
      });

      await loadTips();
    } catch (e) {
      setError(e.message);
    }
  };

  const logout = () => {
    clearOfficerSession();
    window.location.href = "/officer/login";
  };

  return (
    <main className="min-h-screen px-4 sm:px-8 py-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <p className="text-accent-400 uppercase text-xs tracking-[0.3em]">Officer Console</p>
            <h1 className="text-3xl font-semibold mt-2">Actionability Prioritized Intelligence Feed</h1>
            <p className="text-slate-400 mt-2">
              Logged in as {profile?.email || "officer"} | Zone: {profile?.zone || "-"}
            </p>
          </div>
          <button
            type="button"
            onClick={logout}
            className="rounded-md border border-base-600 px-4 py-2 hover:border-accent-500"
          >
            Logout
          </button>
        </header>

        <section className="panel p-4 grid sm:grid-cols-4 gap-3">
          <div>
            <label className="label">Zone</label>
            <input
              className="input"
              value={filters.zone}
              onChange={(e) => setFilters((p) => ({ ...p, zone: e.target.value }))}
            />
          </div>
          <div>
            <label className="label">Min Score</label>
            <input
              type="number"
              min="0"
              max="100"
              className="input"
              value={filters.minScore}
              onChange={(e) => setFilters((p) => ({ ...p, minScore: Number(e.target.value) }))}
            />
          </div>
          <div>
            <label className="label">Status</label>
            <select
              className="input"
              value={filters.status}
              onChange={(e) => setFilters((p) => ({ ...p, status: e.target.value }))}
            >
              <option value="">All</option>
              <option value="pending">Pending</option>
              <option value="confirmed">Confirmed</option>
              <option value="false">False</option>
            </select>
          </div>
          <div className="flex items-end gap-3">
            <label className="inline-flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={filters.flagged}
                onChange={(e) => setFilters((p) => ({ ...p, flagged: e.target.checked }))}
              />
              Flagged only
            </label>
            <button
              type="button"
              onClick={loadTips}
              className="btn-primary"
            >
              Apply
            </button>
          </div>
        </section>

        {loading && <p>Loading tips...</p>}
        {error && <p className="text-red-300">{error}</p>}

        <section className="space-y-3">
          {!loading && tips.length === 0 && (
            <div className="panel p-5">No tips match current filters.</div>
          )}

          {tips.map((tip) => (
            <article key={tip.id} className={`panel p-5 border ${riskTone(tip)}`}>
              <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3">
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-400">{tip.zone}</p>
                  <h2 className="text-xl font-semibold mt-1">
                    Score {tip.actionabilityScore} | Status {tip.status}
                  </h2>
                  <p className="text-xs text-slate-400 mt-1">
                    Similarity {tip.duplicateSimilarity} | Duplicate {String(tip.isDuplicate)} | Suspicious {String(tip.isSuspicious)}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => updateOutcome(tip.id, "confirmed")}
                    className="px-3 py-1 rounded-md bg-accent-500 text-base-950"
                  >
                    Confirmed
                  </button>
                  <button
                    type="button"
                    onClick={() => updateOutcome(tip.id, "false")}
                    className="px-3 py-1 rounded-md bg-danger text-base-950"
                  >
                    False
                  </button>
                  <button
                    type="button"
                    onClick={() => updateOutcome(tip.id, "pending")}
                    className="px-3 py-1 rounded-md border border-warn text-warn"
                  >
                    Pending
                  </button>
                </div>
              </div>

              <p className="mt-4 text-slate-100 whitespace-pre-wrap">{tip.content}</p>

              <div className="mt-4 grid sm:grid-cols-2 gap-2 text-sm text-slate-300">
                <p><strong>Location:</strong> {tip.locationText || "-"}</p>
                <p><strong>Substance:</strong> {tip.substanceType || "-"}</p>
                <p><strong>Time:</strong> {tip.timeWindowText || "-"}</p>
                <p><strong>Vehicle:</strong> {tip.vehicleDescription || "-"}</p>
                <p><strong>Person:</strong> {tip.personDescription || "-"}</p>
                <p><strong>Reliability:</strong> C {tip.reliability.confirmedCount} / F {tip.reliability.falseCount}</p>
              </div>
            </article>
          ))}
        </section>
      </div>
    </main>
  );
}
