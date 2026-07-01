/**
 * Predictive Analytics Engine
 * Time-series forecasting with moving average + exponential smoothing
 */

export interface PredictionResult {
  metric: string;
  historical: Array<{ date: string; value: number }>;
  predicted: Array<{ date: string; value: number; lower: number; upper: number }>;
  trend: "up" | "down" | "stable";
  confidence: number;
  scenario: "optimistic" | "neutral" | "pessimistic";
}

export interface PredictionConfig {
  daysAhead?: number;
  scenario?: "optimistic" | "neutral" | "pessimistic";
  smoothingFactor?: number;
  windowSize?: number;
}

const SCENARIO_MULTIPLIER = {
  optimistic: 1.15,
  neutral: 1.0,
  pessimistic: 0.85
};

/** Simple Moving Average */
function sma(data: number[], window: number): number[] {
  const result: number[] = [];
  for (let i = 0; i < data.length; i++) {
    const start = Math.max(0, i - window + 1);
    const slice = data.slice(start, i + 1);
    result.push(slice.reduce((a, b) => a + b, 0) / slice.length);
  }
  return result;
}

/** Exponential Smoothing */
function exponentialSmoothing(data: number[], alpha: number): number[] {
  if (data.length === 0) return [];
  const result: number[] = [data[0]];
  for (let i = 1; i < data.length; i++) {
    result.push(alpha * data[i] + (1 - alpha) * result[i - 1]);
  }
  return result;
}

/** Calculate standard deviation */
function stdDev(data: number[]): number {
  if (data.length < 2) return 0;
  const mean = data.reduce((a, b) => a + b, 0) / data.length;
  const variance = data.reduce((sum, v) => sum + (v - mean) ** 2, 0) / (data.length - 1);
  return Math.sqrt(variance);
}

/** Linear trend slope */
function linearSlope(data: number[]): number {
  const n = data.length;
  if (n < 2) return 0;
  let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0;
  for (let i = 0; i < n; i++) {
    sumX += i;
    sumY += data[i];
    sumXY += i * data[i];
    sumX2 += i * i;
  }
  const denom = n * sumX2 - sumX * sumX;
  return denom === 0 ? 0 : (n * sumXY - sumX * sumY) / denom;
}

/** Generate date strings */
function generateDates(startDate: Date, count: number): string[] {
  const dates: string[] = [];
  for (let i = 0; i < count; i++) {
    const d = new Date(startDate);
    d.setDate(d.getDate() + i);
    dates.push(d.toISOString().split("T")[0]);
  }
  return dates;
}

/** Main prediction function */
export function predictMetrics(
  historical: Array<{ date: string; value: number }>,
  config: PredictionConfig = {}
): PredictionResult {
  const {
    daysAhead = 30,
    scenario = "neutral",
    smoothingFactor = 0.3,
    windowSize = 7
  } = config;

  const values = historical.map(h => h.value);
  if (values.length < 3) {
    return {
      metric: "",
      historical,
      predicted: [],
      trend: "stable",
      confidence: 0,
      scenario
    };
  }

  // Apply smoothing
  const smoothed = exponentialSmoothing(values, smoothingFactor);
  const ma = sma(values, windowSize);

  // Detect trend
  const slope = linearSlope(smoothed);
  const avgValue = values.reduce((a, b) => a + b, 0) / values.length;
  const normalizedSlope = avgValue === 0 ? 0 : slope / avgValue;
  const trend: PredictionResult["trend"] =
    normalizedSlope > 0.02 ? "up" : normalizedSlope < -0.02 ? "down" : "stable";

  // Calculate residual standard deviation for confidence intervals
  const residuals = values.map((v, i) => v - smoothed[i]);
  const residualStd = stdDev(residuals);
  const lastSmoothed = smoothed[smoothed.length - 1];
  const scenarioMul = SCENARIO_MULTIPLIER[scenario];

  // Generate predictions
  const lastDate = new Date(historical[historical.length - 1].date);
  const predDates = generateDates(new Date(lastDate.getTime() + 86400000), daysAhead);
  const predicted = predDates.map((date, i) => {
    const base = lastSmoothed + slope * (i + 1);
    const adjusted = base * scenarioMul;
    const spread = residualStd * Math.sqrt(i + 1) * 1.96;
    return {
      date,
      value: Math.max(0, Math.round(adjusted * 100) / 100),
      lower: Math.max(0, Math.round((adjusted - spread) * 100) / 100),
      upper: Math.round((adjusted + spread) * 100) / 100
    };
  });

  // Confidence based on data quality
  const cv = avgValue === 0 ? 1 : residualStd / avgValue;
  const dataScore = Math.min(1, values.length / 30);
  const confidence = Math.round(Math.max(0.1, Math.min(0.95, (1 - cv) * dataScore)) * 100) / 100;

  return {
    metric: "",
    historical,
    predicted,
    trend,
    confidence,
    scenario
  };
}

/** Multi-scenario prediction */
export function predictMultiScenario(
  historical: Array<{ date: string; value: number }>,
  daysAhead = 30
): Record<string, PredictionResult> {
  const scenarios: Array<"optimistic" | "neutral" | "pessimistic"> = [
    "optimistic", "neutral", "pessimistic"
  ];
  const results: Record<string, PredictionResult> = {};
  for (const scenario of scenarios) {
    results[scenario] = predictMetrics(historical, { daysAhead, scenario });
  }
  return results;
}
