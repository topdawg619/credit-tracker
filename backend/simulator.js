/**
 * FICO Score Simulator
 *
 * Weights:
 *  - Payment History     35%
 *  - Credit Utilization  30%
 *  - Length of History   15%
 *  - Credit Mix          10%
 *  - New Credit          10%
 *
 * FICO range: 300–850
 */

/**
 * Clamp a value between min and max.
 */
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

/**
 * Calculate a score component (0–100) for payment history.
 * Formula: ratio of on-time payments penalised for lates.
 */
function paymentHistoryScore(onTime, late) {
  const total = onTime + late;
  if (total === 0) return 75; // no history → neutral
  const ratio = onTime / total;
  // Every late payment is a hard hit
  const latePenalty = Math.min(late * 5, 40);
  return clamp(ratio * 100 - latePenalty, 0, 100);
}

/**
 * Credit utilization score (0–100).
 * Under 10% → 100, 10–30% → 80–99, 30–50% → 50–79, >50% → sharp drop.
 */
function utilizationScore(balance, creditLimit) {
  if (creditLimit <= 0) return 75;
  const util = balance / creditLimit;
  if (util <= 0.10) return 100;
  if (util <= 0.30) return clamp(100 - ((util - 0.10) / 0.20) * 20, 80, 100);
  if (util <= 0.50) return clamp(80 - ((util - 0.30) / 0.20) * 30, 50, 80);
  if (util <= 0.75) return clamp(50 - ((util - 0.50) / 0.25) * 30, 20, 50);
  return clamp(20 - ((util - 0.75) / 0.25) * 20, 0, 20);
}

/**
 * Length of credit history score (0–100).
 * Age in months. 120+ months → 100.
 */
function lengthScore(ageMonths) {
  if (ageMonths >= 120) return 100;
  if (ageMonths >= 84)  return clamp(80 + ((ageMonths - 84) / 36) * 20, 80, 100);
  if (ageMonths >= 48)  return clamp(60 + ((ageMonths - 48) / 36) * 20, 60, 80);
  if (ageMonths >= 24)  return clamp(40 + ((ageMonths - 24) / 24) * 20, 40, 60);
  if (ageMonths >= 12)  return clamp(20 + ((ageMonths - 12) / 12) * 20, 20, 40);
  return clamp((ageMonths / 12) * 20, 0, 20);
}

/**
 * Credit mix score (0–100).
 * We approximate from the number of cards and assume a moderate mix.
 * (Full mix data not available in basic inputs — use heuristic.)
 */
function creditMixScore(onTime, late) {
  // Use total account activity as a proxy for credit mix breadth
  const total = onTime + late;
  if (total === 0) return 60;
  if (total >= 24) return 90;
  if (total >= 12) return 80;
  if (total >= 6)  return 70;
  return 60;
}

/**
 * New credit score (0–100).
 * More new accounts and inquiries = lower score.
 */
function newCreditScore(newAccounts, hardInquiries) {
  const accountPenalty = Math.min(newAccounts * 8, 40);
  const inquiryPenalty = Math.min(hardInquiries * 5, 30);
  return clamp(100 - accountPenalty - inquiryPenalty, 0, 100);
}

/**
 * Convert weighted component score (0–100) to FICO range (300–850).
 */
function toFICO(weightedScore) {
  // weightedScore is 0–100; FICO is 300–850
  return Math.round(300 + (weightedScore / 100) * 550);
}

/**
 * Build recommendation list.
 */
function buildRecommendations(inputs, breakdown, ficoScore) {
  const recs = [];
  const util = inputs.totalCreditLimit > 0
    ? inputs.totalBalance / inputs.totalCreditLimit
    : 0;

  if (util > 0.30) {
    recs.push(`🔴 Your utilization is ${Math.round(util * 100)}% — pay down balances to below 30% (ideally under 10%) for the biggest score boost.`);
  } else if (util > 0.10) {
    recs.push(`🟡 Utilization at ${Math.round(util * 100)}% — bringing it under 10% could add significant points.`);
  } else {
    recs.push(`✅ Excellent utilization at ${Math.round(util * 100)}%! Keep it up.`);
  }

  if (inputs.latePayments > 0) {
    recs.push(`🔴 You have ${inputs.latePayments} late payment(s). Set up autopay to prevent future lates — payment history is 35% of your score.`);
  } else {
    recs.push(`✅ Perfect payment history — no late payments detected.`);
  }

  if (inputs.hardInquiries > 2) {
    recs.push(`🟡 ${inputs.hardInquiries} hard inquiries detected. Avoid applying for new credit for the next 6–12 months.`);
  }

  if (inputs.newAccounts > 2) {
    recs.push(`🟡 ${inputs.newAccounts} new accounts in the last 12 months. Space out new credit applications to minimize impact.`);
  }

  if (inputs.oldestAccountAge < 24) {
    recs.push(`🟡 Your oldest account is only ${inputs.oldestAccountAge} months old. Credit age improves over time — keep your oldest accounts open.`);
  }

  if (ficoScore < 670) {
    recs.push(`📌 Focus on: paying on time every month, reducing balances, and avoiding new credit applications for now.`);
  } else if (ficoScore < 740) {
    recs.push(`📌 You're in Good territory. A few months of on-time payments + lower utilization could push you to Very Good (740+).`);
  } else if (ficoScore < 800) {
    recs.push(`📌 Very Good score! Maintain low utilization and perfect payment history to reach Exceptional (800+).`);
  } else {
    recs.push(`🏆 Exceptional credit score! Maintain your habits and monitor your report for errors.`);
  }

  return recs;
}

/**
 * Build projected scores for different utilization targets.
 */
function buildProjections(inputs, ficoScore) {
  const projections = {};
  const targets = [0.10, 0.20, 0.30];

  for (const target of targets) {
    const currentUtil = inputs.totalCreditLimit > 0
      ? inputs.totalBalance / inputs.totalCreditLimit
      : 0;

    if (currentUtil <= target) {
      projections[`utilUnder${target * 100}pct`] = {
        label: `Utilization already under ${target * 100}%`,
        projectedScore: ficoScore,
        scoreDelta: 0
      };
      continue;
    }

    // Recalculate with target utilization
    const projectedBalance = inputs.totalCreditLimit * target * 0.99; // just under target
    const projUtil = utilizationScore(projectedBalance, inputs.totalCreditLimit);
    const ph = paymentHistoryScore(inputs.onTimePayments, inputs.latePayments);
    const len = lengthScore(inputs.oldestAccountAge);
    const mix = creditMixScore(inputs.onTimePayments, inputs.latePayments);
    const nc = newCreditScore(inputs.newAccounts, inputs.hardInquiries);

    const weighted = (ph * 0.35) + (projUtil * 0.30) + (len * 0.15) + (mix * 0.10) + (nc * 0.10);
    const projected = toFICO(weighted);

    projections[`utilUnder${target * 100}pct`] = {
      label: `If utilization drops below ${target * 100}%`,
      targetBalance: Math.round(projectedBalance),
      projectedScore: projected,
      scoreDelta: projected - ficoScore
    };
  }

  return projections;
}

/**
 * Main calculate function.
 *
 * @param {Object} inputs
 * @param {number} inputs.currentScore       - Current self-reported credit score
 * @param {number} inputs.totalCreditLimit   - Total credit limit across all cards
 * @param {number} inputs.totalBalance       - Total current balance
 * @param {number} inputs.onTimePayments     - Count of on-time payments
 * @param {number} inputs.latePayments       - Count of late payments
 * @param {number} inputs.oldestAccountAge   - Age of oldest account in months
 * @param {number} inputs.newAccounts        - New accounts in last 12 months
 * @param {number} inputs.hardInquiries      - Hard inquiries
 * @returns {Object} result
 */
function calculate(inputs) {
  const {
    currentScore = 0,
    totalCreditLimit = 0,
    totalBalance = 0,
    onTimePayments = 0,
    latePayments = 0,
    oldestAccountAge = 0,
    newAccounts = 0,
    hardInquiries = 0
  } = inputs;

  // Calculate component scores (each 0–100)
  const ph  = paymentHistoryScore(onTimePayments, latePayments);
  const cu  = utilizationScore(totalBalance, totalCreditLimit);
  const len = lengthScore(oldestAccountAge);
  const mix = creditMixScore(onTimePayments, latePayments);
  const nc  = newCreditScore(newAccounts, hardInquiries);

  // Weighted overall score (0–100)
  const weighted = (ph * 0.35) + (cu * 0.30) + (len * 0.15) + (mix * 0.10) + (nc * 0.10);

  // Convert to FICO
  const estimatedFICO = toFICO(weighted);

  // Blend slightly with self-reported score if provided (20% trust)
  const blendedFICO = currentScore > 0
    ? Math.round(estimatedFICO * 0.80 + currentScore * 0.20)
    : estimatedFICO;

  const finalFICO = clamp(blendedFICO, 300, 850);

  const utilization = totalCreditLimit > 0
    ? Math.round((totalBalance / totalCreditLimit) * 10000) / 100
    : 0;

  const breakdown = {
    paymentHistory: {
      weight: '35%',
      score: Math.round(ph),
      label: ph >= 90 ? 'Excellent' : ph >= 70 ? 'Good' : ph >= 50 ? 'Fair' : 'Poor',
      details: `${onTimePayments} on-time / ${latePayments} late payments`
    },
    creditUtilization: {
      weight: '30%',
      score: Math.round(cu),
      label: cu >= 90 ? 'Excellent' : cu >= 70 ? 'Good' : cu >= 50 ? 'Fair' : 'Poor',
      details: `${utilization}% utilization ($${totalBalance.toLocaleString()} of $${totalCreditLimit.toLocaleString()})`
    },
    lengthOfHistory: {
      weight: '15%',
      score: Math.round(len),
      label: len >= 90 ? 'Excellent' : len >= 70 ? 'Good' : len >= 50 ? 'Fair' : 'Poor',
      details: `Oldest account: ${oldestAccountAge} months (${Math.floor(oldestAccountAge / 12)}y ${oldestAccountAge % 12}m)`
    },
    creditMix: {
      weight: '10%',
      score: Math.round(mix),
      label: mix >= 80 ? 'Good' : mix >= 60 ? 'Fair' : 'Poor',
      details: 'Estimated from payment activity'
    },
    newCredit: {
      weight: '10%',
      score: Math.round(nc),
      label: nc >= 80 ? 'Good' : nc >= 60 ? 'Fair' : 'Poor',
      details: `${newAccounts} new account(s), ${hardInquiries} hard inquirie(s)`
    }
  };

  const scoreRange = finalFICO >= 800 ? 'Exceptional'
    : finalFICO >= 740 ? 'Very Good'
    : finalFICO >= 670 ? 'Good'
    : finalFICO >= 580 ? 'Fair'
    : 'Poor';

  const recommendations = buildRecommendations(
    { totalCreditLimit, totalBalance, latePayments, hardInquiries, newAccounts, oldestAccountAge },
    breakdown,
    finalFICO
  );

  const projections = buildProjections(
    { totalCreditLimit, totalBalance, onTimePayments, latePayments, oldestAccountAge, newAccounts, hardInquiries },
    finalFICO
  );

  return {
    estimatedFICO: finalFICO,
    scoreRange,
    breakdown,
    recommendations,
    projections,
    utilization,
    calculatedAt: new Date().toISOString()
  };
}

module.exports = { calculate };
