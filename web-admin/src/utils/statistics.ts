/**
 * Statistical utilities for A/B testing significance calculations
 */

/** Normal CDF approximation (Abramowitz & Stegun) */
function normalCDF(x: number): number {
  const a1 = 0.254829592;
  const a2 = -0.284496736;
  const a3 = 1.421413741;
  const a4 = -1.453152027;
  const a5 = 1.061405429;
  const p = 0.3275911;
  const sign = x < 0 ? -1 : 1;
  const absX = Math.abs(x) / Math.sqrt(2);
  const t = 1.0 / (1.0 + p * absX);
  const y = 1.0 - ((((a5 * t + a4) * t + a3) * t + a2) * t + a1) * t * Math.exp(-absX * absX);
  return 0.5 * (1.0 + sign * y);
}

/** Two-proportion z-test: returns p-value */
export function twoProportionZTest(
  n1: number, conversions1: number,
  n2: number, conversions2: number
): number {
  if (n1 === 0 || n2 === 0) return 1;
  const p1 = conversions1 / n1;
  const p2 = conversions2 / n2;
  const pPool = (conversions1 + conversions2) / (n1 + n2);
  if (pPool === 0 || pPool === 1) return 1;
  const se = Math.sqrt(pPool * (1 - pPool) * (1 / n1 + 1 / n2));
  if (se === 0) return 1;
  const z = (p1 - p2) / se;
  return 2 * (1 - normalCDF(Math.abs(z)));
}

/** Calculate required sample size for desired power */
export function calculateSampleSize(
  baselineRate: number,
  minimumDetectableEffect: number,
  alpha: number = 0.05,
  power: number = 0.8
): number {
  const p1 = baselineRate;
  const p2 = baselineRate * (1 + minimumDetectableEffect);
  const zAlpha = 1.96; // two-tailed alpha=0.05
  const zBeta = 0.84;  // power=0.8
  const numerator = (zAlpha * Math.sqrt(2 * p1 * (1 - p1)) + zBeta * Math.sqrt(p1 * (1 - p1) + p2 * (1 - p2))) ** 2;
  const denominator = (p2 - p1) ** 2;
  if (denominator === 0) return Infinity;
  return Math.ceil(numerator / denominator);
}

/** Calculate confidence interval for a proportion */
export function confidenceInterval(
  n: number, conversions: number, confidence: number = 0.95
): { lower: number; upper: number } {
  if (n === 0) return { lower: 0, upper: 0 };
  const p = conversions / n;
  const z = confidence === 0.95 ? 1.96 : confidence === 0.99 ? 2.576 : 1.645;
  const se = Math.sqrt((p * (1 - p)) / n);
  return {
    lower: Math.max(0, Math.round((p - z * se) * 10000) / 10000),
    upper: Math.min(1, Math.round((p + z * se) * 10000) / 10000)
  };
}

/** Determine experiment outcome */
export function evaluateExperiment(
  participantsA: number, conversionsA: number,
  participantsB: number, conversionsB: number,
  alpha: number = 0.05
): {
  pValue: number;
  significant: boolean;
  winner: "A" | "B" | "none";
  rateA: number;
  rateB: number;
  lift: number;
} {
  const rateA = participantsA > 0 ? conversionsA / participantsA : 0;
  const rateB = participantsB > 0 ? conversionsB / participantsB : 0;
  const pValue = twoProportionZTest(participantsA, conversionsA, participantsB, conversionsB);
  const significant = pValue < alpha;
  let winner: "A" | "B" | "none" = "none";
  if (significant) {
    winner = rateB > rateA ? "B" : "A";
  }
  const lift = rateA > 0 ? ((rateB - rateA) / rateA) * 100 : 0;
  return {
    pValue: Math.round(pValue * 10000) / 10000,
    significant,
    winner,
    rateA: Math.round(rateA * 10000) / 100,
    rateB: Math.round(rateB * 10000) / 100,
    lift: Math.round(lift * 100) / 100
  };
}
