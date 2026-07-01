/**
 * AI Decision Advisor
 * Generates actionable insights and recommendations from data patterns
 */

export interface DecisionRecommendation {
  id: string;
  shopId: string;
  category: "material" | "training" | "ai_coach" | "resource_allocation";
  insight: string;
  action: string;
  expectedImpact: {
    metric: string;
    improvement: number;
    confidence: number;
  };
  effort: "low" | "medium" | "high";
  priority: number;
  deadline?: string;
  status: "pending" | "adopted" | "rejected" | "completed";
}

export interface AnalysisContext {
  materialUsage?: number[];
  trainingRates?: number[];
  aiCoachUsage?: number[];
  conversionRates?: number[];
  satisfactionScores?: number[];
  dates?: string[];
  industryAvg?: Record<string, number>;
}

function generateId(): string {
  return "rec_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

/** Pearson correlation coefficient */
function correlation(x: number[], y: number[]): number {
  const n = Math.min(x.length, y.length);
  if (n < 3) return 0;
  const mx = x.reduce((a, b) => a + b, 0) / n;
  const my = y.reduce((a, b) => a + b, 0) / n;
  let num = 0, dx2 = 0, dy2 = 0;
  for (let i = 0; i < n; i++) {
    const dx = x[i] - mx;
    const dy = y[i] - my;
    num += dx * dy;
    dx2 += dx * dx;
    dy2 += dy * dy;
  }
  const denom = Math.sqrt(dx2 * dy2);
  return denom === 0 ? 0 : num / denom;
}

/** Period-over-period change */
function periodChange(values: number[], periodSize: number): number {
  if (values.length < periodSize * 2) return 0;
  const current = values.slice(-periodSize).reduce((a, b) => a + b, 0) / periodSize;
  const prev = values.slice(-periodSize * 2, -periodSize).reduce((a, b) => a + b, 0) / periodSize;
  return prev === 0 ? 0 : ((current - prev) / prev) * 100;
}

/** Generate recommendations based on analysis */
export function generateRecommendations(ctx: AnalysisContext): DecisionRecommendation[] {
  const recs: DecisionRecommendation[] = [];
  const {
    materialUsage = [],
    trainingRates = [],
    aiCoachUsage = [],
    conversionRates = [],
    satisfactionScores = [],
    industryAvg = {}
  } = ctx;

  // Material usage analysis
  if (materialUsage.length > 7) {
    const change = periodChange(materialUsage, 7);
    if (change > 15) {
      recs.push({
        id: generateId(),
        shopId: "",
        category: "material",
        insight: `素材使用量近一周提升 ${Math.round(change)}%，呈上升趋势`,
        action: "增加热门类型素材投放，优化素材推荐算法，扩大优质素材覆盖面",
        expectedImpact: { metric: "conversion_rate", improvement: 12, confidence: 0.75 },
        effort: "medium",
        priority: 8,
        status: "pending"
      });
    } else if (change < -15) {
      recs.push({
        id: generateId(),
        shopId: "",
        category: "material",
        insight: `素材使用量近一周下降 ${Math.abs(Math.round(change))}%，需关注`,
        action: "分析下降原因，清理低质量素材，增加新素材入库频率",
        expectedImpact: { metric: "material_usage", improvement: 20, confidence: 0.7 },
        effort: "medium",
        priority: 9,
        status: "pending"
      });
    }
  }

  // Training completion analysis
  if (trainingRates.length > 0) {
    const avg = trainingRates.reduce((a, b) => a + b, 0) / trainingRates.length;
    const industryKey = "training_completion";
    if (industryAvg[industryKey] && avg < industryAvg[industryKey] * 0.85) {
      recs.push({
        id: generateId(),
        shopId: "",
        category: "training",
        insight: `培训完成率 ${Math.round(avg)}%，低于行业平均 ${Math.round(industryAvg[industryKey])}%`,
        action: "针对未完成培训的员工推送提醒，简化课程内容，调整培训时间至工作低峰期",
        expectedImpact: { metric: "training_completion", improvement: 15, confidence: 0.78 },
        effort: "low",
        priority: 8,
        status: "pending"
      });
    }
  }

  // AI coach and conversion correlation
  if (aiCoachUsage.length > 7 && conversionRates.length > 7) {
    const corr = correlation(aiCoachUsage.slice(-14), conversionRates.slice(-14));
    if (corr > 0.5) {
      recs.push({
        id: generateId(),
        shopId: "",
        category: "ai_coach",
        insight: `AI陪练参与度与转化率呈正相关 (r=${corr.toFixed(2)})`,
        action: "增加AI陪练推送频次，在销售高峰期前安排集中训练，提升实战能力",
        expectedImpact: { metric: "conversion_rate", improvement: Math.round(corr * 15), confidence: 0.72 },
        effort: "low",
        priority: 7,
        status: "pending"
      });
    } else if (corr < -0.3) {
      recs.push({
        id: generateId(),
        shopId: "",
        category: "ai_coach",
        insight: `AI陪练参与度与转化率呈负相关 (r=${corr.toFixed(2)})，需优化陪练策略`,
        action: "优化AI陪练内容质量，收集用户反馈，调整陪练难度和推送时机",
        expectedImpact: { metric: "ai_coach_usage", improvement: 25, confidence: 0.65 },
        effort: "high",
        priority: 6,
        status: "pending"
      });
    }
  }

  // Satisfaction analysis
  if (satisfactionScores.length > 0) {
    const avg = satisfactionScores.reduce((a, b) => a + b, 0) / satisfactionScores.length;
    if (avg < 70) {
      recs.push({
        id: generateId(),
        shopId: "",
        category: "resource_allocation",
        insight: `满意度评分 ${Math.round(avg)}分，低于70分警戒线`,
        action: "建立客户反馈闭环机制，定期满意度调研，提升服务响应速度",
        expectedImpact: { metric: "satisfaction", improvement: 18, confidence: 0.68 },
        effort: "high",
        priority: 9,
        status: "pending"
      });
    }
  }

  // Cross-metric insights
  if (materialUsage.length > 7 && trainingRates.length > 7) {
    const matChange = periodChange(materialUsage, 7);
    const trainChange = periodChange(trainingRates, 7);
    if (matChange > 10 && trainChange < -5) {
      recs.push({
        id: generateId(),
        shopId: "",
        category: "resource_allocation",
        insight: "素材使用量上升但培训完成率下降，可能存在技能差距",
        action: "为新素材配套简短培训课程，安排导师一对一辅导，降低学习门槛",
        expectedImpact: { metric: "training_completion", improvement: 10, confidence: 0.7 },
        effort: "medium",
        priority: 7,
        status: "pending"
      });
    }
  }

  // Sort by priority descending
  recs.sort((a, b) => b.priority - a.priority);
  return recs;
}
