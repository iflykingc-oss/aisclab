/**
 * Anomaly Detection System
 * 3-sigma, IQR, and rule-based anomaly detection
 */

export interface AnomalyAlert {
  id: string;
  shopId: string;
  metric: string;
  severity: "low" | "medium" | "high" | "critical";
  detectedAt: string;
  currentValue: number;
  expectedValue: number;
  deviation: number;
  possibleCauses: string[];
  suggestedActions: string[];
  status: "new" | "investigating" | "resolved" | "ignored";
}

export interface DetectionConfig {
  sigmaThreshold?: number;
  iqrMultiplier?: number;
  consecutiveDeclineThreshold?: number;
  percentChangeThreshold?: number;
}

const METRIC_CAUSES: Record<string, string[]> = {
  material_usage: ["素材质量下降", "员工工作负荷变化", "季节性因素", "系统故障"],
  training_completion: ["工作高峰期", "课程内容难度过高", "培训时间安排不合理", "员工抵触情绪"],
  ai_coach_usage: ["AI工具体验问题", "员工偏好传统方式", "培训不足", "工作流程未整合"],
  conversion_rate: ["市场环境变化", "销售策略调整", "竞争对手活动", "产品质量问题"],
  satisfaction: ["服务质量下降", "期望值变化", "反馈渠道不畅", "竞争对手提升"]
};

const METRIC_ACTIONS: Record<string, string[]> = {
  material_usage: ["优化素材推荐算法", "开展素材使用培训", "分析热门素材特征", "清理低质量素材"],
  training_completion: ["调整培训时间", "简化课程内容", "增加激励机制", "推送学习提醒"],
  ai_coach_usage: ["优化AI交互体验", "增加使用引导", "整合到工作流程", "收集用户反馈"],
  conversion_rate: ["分析转化漏斗", "优化销售话术", "针对性培训", "调整定价策略"],
  satisfaction: ["提升服务质量", "建立反馈闭环", "定期满意度调研", "对标行业最佳实践"]
};

function generateId(): string {
  return "anom_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

/** 3-Sigma anomaly detection */
function detectSigmaAnomalies(
  values: number[],
  threshold = 3
): Array<{ index: number; deviation: number }> {
  if (values.length < 3) return [];
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const std = Math.sqrt(
    values.reduce((sum, v) => sum + (v - mean) ** 2, 0) / (values.length - 1)
  );
  if (std === 0) return [];
  return values
    .map((v, i) => ({ index: i, deviation: Math.abs(v - mean) / std }))
    .filter(d => d.deviation >= threshold);
}

/** IQR anomaly detection */
function detectIQRAnomalies(
  values: number[],
  multiplier = 1.5
): Array<{ index: number; deviation: number }> {
  if (values.length < 4) return [];
  const sorted = [...values].sort((a, b) => a - b);
  const q1 = sorted[Math.floor(sorted.length * 0.25)];
  const q3 = sorted[Math.floor(sorted.length * 0.75)];
  const iqr = q3 - q1;
  const lower = q1 - multiplier * iqr;
  const upper = q3 + multiplier * iqr;
  return values
    .map((v, i) => ({
      index: i,
      deviation: v < lower ? (lower - v) / iqr : v > upper ? (v - upper) / iqr : 0
    }))
    .filter(d => d.deviation > 0);
}

/** Consecutive decline detection */
function detectConsecutiveDecline(
  values: number[],
  threshold: number
): Array<{ index: number; count: number }> {
  const results: Array<{ index: number; count: number }> = [];
  let count = 0;
  for (let i = 1; i < values.length; i++) {
    if (values[i] < values[i - 1]) {
      count++;
      if (count >= threshold) {
        results.push({ index: i, count });
      }
    } else {
      count = 0;
    }
  }
  return results;
}

/** Percent change detection */
function detectPercentChange(
  values: number[],
  threshold: number
): Array<{ index: number; change: number }> {
  const results: Array<{ index: number; change: number }> = [];
  for (let i = 1; i < values.length; i++) {
    if (values[i - 1] === 0) continue;
    const change = ((values[i] - values[i - 1]) / values[i - 1]) * 100;
    if (Math.abs(change) >= threshold) {
      results.push({ index: i, change });
    }
  }
  return results;
}

/** Determine severity */
function classifySeverity(deviation: number, percentChange: number): AnomalyAlert["severity"] {
  const absChange = Math.abs(percentChange);
  if (deviation > 4 || absChange > 50) return "critical";
  if (deviation > 3 || absChange > 30) return "high";
  if (deviation > 2 || absChange > 20) return "medium";
  return "low";
}

/** Main detection function */
export function detectAnomalies(
  metric: string,
  data: Array<{ date: string; value: number }>,
  config: DetectionConfig = {}
): AnomalyAlert[] {
  const {
    sigmaThreshold = 3,
    iqrMultiplier = 1.5,
    consecutiveDeclineThreshold = 3,
    percentChangeThreshold = 20
  } = config;

  const values = data.map(d => d.value);
  if (values.length < 3) return [];

  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const alerts: AnomalyAlert[] = [];
  const seen = new Set<number>();

  // 3-Sigma detection
  const sigmaAnomalies = detectSigmaAnomalies(values, sigmaThreshold);
  for (const a of sigmaAnomalies) {
    if (seen.has(a.index)) continue;
    seen.add(a.index);
    const change = mean === 0 ? 0 : ((values[a.index] - mean) / mean) * 100;
    alerts.push({
      id: generateId(),
      shopId: "",
      metric,
      severity: classifySeverity(a.deviation, change),
      detectedAt: data[a.index].date,
      currentValue: values[a.index],
      expectedValue: Math.round(mean * 100) / 100,
      deviation: Math.round(change * 100) / 100,
      possibleCauses: METRIC_CAUSES[metric] || ["数据异常波动"],
      suggestedActions: METRIC_ACTIONS[metric] || ["深入分析数据"],
      status: "new"
    });
  }

  // IQR detection
  const iqrAnomalies = detectIQRAnomalies(values, iqrMultiplier);
  for (const a of iqrAnomalies) {
    if (seen.has(a.index)) continue;
    seen.add(a.index);
    const change = mean === 0 ? 0 : ((values[a.index] - mean) / mean) * 100;
    alerts.push({
      id: generateId(),
      shopId: "",
      metric,
      severity: classifySeverity(a.deviation, change),
      detectedAt: data[a.index].date,
      currentValue: values[a.index],
      expectedValue: Math.round(mean * 100) / 100,
      deviation: Math.round(change * 100) / 100,
      possibleCauses: METRIC_CAUSES[metric] || ["数据异常波动"],
      suggestedActions: METRIC_ACTIONS[metric] || ["深入分析数据"],
      status: "new"
    });
  }

  // Percent change detection
  const pctChanges = detectPercentChange(values, percentChangeThreshold);
  for (const a of pctChanges) {
    if (seen.has(a.index)) continue;
    seen.add(a.index);
    alerts.push({
      id: generateId(),
      shopId: "",
      metric,
      severity: classifySeverity(0, a.change),
      detectedAt: data[a.index].date,
      currentValue: values[a.index],
      expectedValue: values[a.index - 1],
      deviation: Math.round(a.change * 100) / 100,
      possibleCauses: METRIC_CAUSES[metric] || ["数据异常波动"],
      suggestedActions: METRIC_ACTIONS[metric] || ["深入分析数据"],
      status: "new"
    });
  }

  // Consecutive decline detection
  const declines = detectConsecutiveDecline(values, consecutiveDeclineThreshold);
  for (const d of declines) {
    if (seen.has(d.index)) continue;
    seen.add(d.index);
    const totalDrop = values[d.index - d.count] === 0
      ? 0
      : ((values[d.index] - values[d.index - d.count]) / values[d.index - d.count]) * 100;
    alerts.push({
      id: generateId(),
      shopId: "",
      metric,
      severity: "high",
      detectedAt: data[d.index].date,
      currentValue: values[d.index],
      expectedValue: values[d.index - d.count],
      deviation: Math.round(totalDrop * 100) / 100,
      possibleCauses: ["连续下降趋势", ...(METRIC_CAUSES[metric] || [])],
      suggestedActions: ["立即排查根因", ...(METRIC_ACTIONS[metric] || [])],
      status: "new"
    });
  }

  alerts.sort((a, b) => {
    const sev: Record<string, number> = { critical: 4, high: 3, medium: 2, low: 1 };
    return (sev[b.severity] || 0) - (sev[a.severity] || 0);
  });

  return alerts;
}
