/**
 * Industry Benchmark Module
 * Provides industry-standard benchmarks for key business metrics
 */

export interface BenchmarkData {
  metric: string;
  label: string;
  unit: string;
  industryAvg: number;
  top25: number;
  top10: number;
  shopValue?: number;
}

export interface BenchmarkGap {
  metric: string;
  label: string;
  shopValue: number;
  benchmark: number;
  gap: number;
  gapPercent: number;
  status: "ahead" | "on_track" | "behind" | "critical";
  recommendation: string;
}

export interface BenchmarkReport {
  overall: number;
  benchmarks: BenchmarkData[];
  gaps: BenchmarkGap[];
  strengths: string[];
  weaknesses: string[];
  roadmap: Array<{ metric: string; target: number; timeline: string; steps: string[] }>;
}

/** Industry benchmark data (simulated aggregated anonymized data) */
const INDUSTRY_BENCHMARKS: Record<string, Omit<BenchmarkData, "shopValue">> = {
  material_efficiency: {
    metric: "material_efficiency",
    label: "素材使用效率",
    unit: "素材数/员工",
    industryAvg: 12,
    top25: 20,
    top10: 30
  },
  training_completion: {
    metric: "training_completion",
    label: "培训完成率",
    unit: "%",
    industryAvg: 75,
    top25: 88,
    top10: 95
  },
  ai_adoption: {
    metric: "ai_adoption",
    label: "AI工具采纳率",
    unit: "%",
    industryAvg: 45,
    top25: 65,
    top10: 82
  },
  capability_growth: {
    metric: "capability_growth",
    label: "员工能力增长率",
    unit: "%/月",
    industryAvg: 8,
    top25: 15,
    top10: 22
  },
  customer_satisfaction: {
    metric: "customer_satisfaction",
    label: "客户满意度",
    unit: "分",
    industryAvg: 72,
    top25: 85,
    top10: 92
  }
};

/** Recommendation templates per metric */
const RECOMMENDATIONS: Record<string, { ahead: string; on_track: string; behind: string; critical: string }> = {
  material_efficiency: {
    ahead: "素材使用效率优秀，保持当前策略并探索更高价值素材类型",
    on_track: "素材使用效率达标，可通过推荐算法优化进一步提升",
    behind: "建议优化素材分类和搜索功能，开展素材使用培训",
    critical: "素材使用效率严重偏低，需立即排查素材质量和可用性问题"
  },
  training_completion: {
    ahead: "培训完成率领先行业，可作为内部最佳实践推广",
    on_track: "培训完成率正常，可增加进阶课程提升员工能力",
    behind: "建议简化课程内容、调整培训时间、增加激励机制",
    critical: "培训完成率严重不足，需重新设计培训体系，考虑微课程模式"
  },
  ai_adoption: {
    ahead: "AI工具采纳率领先，持续优化AI功能保持竞争优势",
    on_track: "AI采纳率达标，可通过集成到工作流程进一步提升",
    behind: "建议优化AI交互体验，增加使用引导和培训",
    critical: "AI采纳率极低，需重新评估工具价值，收集用户痛点并快速迭代"
  },
  capability_growth: {
    ahead: "员工能力增长优秀，建立知识分享机制放大效果",
    on_track: "能力增长正常，可通过导师制度加速成长",
    behind: "建议建立个人发展计划，增加实战演练机会",
    critical: "能力增长停滞，需全面审视培训体系和激励机制"
  },
  customer_satisfaction: {
    ahead: "客户满意度领先，持续收集反馈保持高标准",
    on_track: "满意度达标，可通过个性化服务进一步提升",
    behind: "建议建立客户反馈闭环，优化服务响应速度",
    critical: "满意度严重偏低，需立即开展服务质量专项整改"
  }
};

/** Timeline estimation based on gap size */
function estimateTimeline(gapPercent: number): string {
  const abs = Math.abs(gapPercent);
  if (abs <= 10) return "1个月";
  if (abs <= 25) return "3个月";
  if (abs <= 50) return "6个月";
  return "12个月";
}

/** Generate improvement steps */
function generateSteps(metric: string, gap: number): string[] {
  const stepsMap: Record<string, string[]> = {
    material_efficiency: [
      "优化素材分类和标签系统",
      "引入智能推荐算法",
      "定期清理低质量素材",
      "开展素材使用最佳实践培训"
    ],
    training_completion: [
      "分析未完成原因",
      "简化课程为微课模式",
      "设置学习提醒和激励",
      "调整培训时间至低峰期"
    ],
    ai_adoption: [
      "优化AI工具交互体验",
      "集成到日常工作流程",
      "开展AI功能培训",
      "建立AI使用案例库"
    ],
    capability_growth: [
      "建立个人发展计划",
      "增加实战演练机会",
      "引入导师辅导机制",
      "定期能力评估和反馈"
    ],
    customer_satisfaction: [
      "建立客户反馈收集机制",
      "优化服务响应流程",
      "开展服务技能培训",
      "定期满意度跟踪调研"
    ]
  };
  return stepsMap[metric] || ["分析差距原因", "制定改进计划", "执行并跟踪效果"];
}

/** Main benchmark analysis */
export function analyzeBenchmark(
  shopMetrics: Record<string, number>
): BenchmarkReport {
  const benchmarks: BenchmarkData[] = [];
  const gaps: BenchmarkGap[] = [];
  const strengths: string[] = [];
  const weaknesses: string[] = [];
  const roadmap: BenchmarkReport["roadmap"] = [];

  for (const [key, base] of Object.entries(INDUSTRY_BENCHMARKS)) {
    const shopValue = shopMetrics[key] ?? 0;
    const bm: BenchmarkData = { ...base, shopValue };
    benchmarks.push(bm);

    const gap = shopValue - base.industryAvg;
    const gapPercent = base.industryAvg === 0 ? 0 : (gap / base.industryAvg) * 100;
    let status: BenchmarkGap["status"];
    if (shopValue >= base.top25) status = "ahead";
    else if (shopValue >= base.industryAvg * 0.9) status = "on_track";
    else if (shopValue >= base.industryAvg * 0.7) status = "behind";
    else status = "critical";

    const recs = RECOMMENDATIONS[key] || RECOMMENDATIONS.material_efficiency;
    gaps.push({
      metric: key,
      label: base.label,
      shopValue,
      benchmark: base.industryAvg,
      gap: Math.round(gap * 100) / 100,
      gapPercent: Math.round(gapPercent * 100) / 100,
      status,
      recommendation: recs[status]
    });

    if (status === "ahead") {
      strengths.push(base.label);
    } else if (status === "behind" || status === "critical") {
      weaknesses.push(base.label);
      roadmap.push({
        metric: key,
        target: base.industryAvg,
        timeline: estimateTimeline(gapPercent),
        steps: generateSteps(key, gap)
      });
    }
  }

  // Overall score: weighted average of how shop compares to industry
  const scores = gaps.map(g => {
    const ratio = g.benchmark === 0 ? 1 : g.shopValue / g.benchmark;
    return Math.min(1.5, Math.max(0, ratio));
  });
  const overall = Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 100);

  return { overall, benchmarks, gaps, strengths, weaknesses, roadmap };
}
