function hasMeaningfulText(value) {
  return typeof value === "string" && value.trim().length > 2;
}

export function computeActionabilityScore(input) {
  const breakdown = [];
  let score = 50;

  if (input.contentLength > 100) {
    score += 10;
    breakdown.push({ rule: "content_length_gt_100", delta: 10 });
  }

  if (hasMeaningfulText(input.locationText)) {
    score += 15;
    breakdown.push({ rule: "location_provided", delta: 15 });
  }

  if (hasMeaningfulText(input.substanceType)) {
    score += 10;
    breakdown.push({ rule: "substance_type_provided", delta: 10 });
  }

  if (hasMeaningfulText(input.timeWindowText)) {
    score += 10;
    breakdown.push({ rule: "time_window_provided", delta: 10 });
  }

  if (hasMeaningfulText(input.vehicleDescription)) {
    score += 8;
    breakdown.push({ rule: "vehicle_description_provided", delta: 8 });
  }

  if (hasMeaningfulText(input.personDescription)) {
    score += 7;
    breakdown.push({ rule: "person_description_provided", delta: 7 });
  }

  if (input.isDuplicate) {
    score -= 25;
    breakdown.push({ rule: "duplicate_detected", delta: -25 });
  } else if (input.isSuspicious) {
    score -= 12;
    breakdown.push({ rule: "suspicious_similarity", delta: -12 });
  }

  if (input.tipsToday >= 3) {
    score -= 15;
    breakdown.push({ rule: "high_daily_volume", delta: -15 });
  }

  if (input.contentLength < 50) {
    score -= 20;
    breakdown.push({ rule: "very_short_tip", delta: -20 });
  }

  if (input.tokenFlagged) {
    score -= 30;
    breakdown.push({ rule: "token_previously_flagged", delta: -30 });
  }

  const reliabilityWindow = input.confirmedCount + input.falseCount;
  if (reliabilityWindow >= 3) {
    const reliability = input.confirmedCount / reliabilityWindow;
    if (reliability >= 0.7) {
      score += 8;
      breakdown.push({ rule: "historically_reliable_token", delta: 8 });
    } else if (reliability <= 0.3) {
      score -= 12;
      breakdown.push({ rule: "historically_unreliable_token", delta: -12 });
    }
  }

  const finalScore = Math.max(0, Math.min(100, score));

  return {
    score: finalScore,
    breakdown
  };
}
