import { callFunction } from "@/utils/cloudbase";

export interface DashboardStats {
  totalMaterials: number;
  todayAdded: number;
  totalCalls: number;
  activeUsers: number;
  materialsTrend: number;
  callsTrend: number;
}

export interface TrendData {
  overallChange: number;
  trend: string;
  totalCurrent: number;
  totalPrev: number;
  days: string[];
  trends: Array<{ date: string; count: number; prevCount: number; change: number }>;
  materialUsage: number[];
  calls: number[];
}

export interface CategoryData {
  name: string;
  value: number;
}

export interface AIInsight {
  type: "warning" | "info" | "success";
  message: string;
}

export async function getDashboardStats() {
  const res = await callFunction("analytics-service", {
    action: "getDashboardStats",
    data: { period: "7d" }
  });
  const d = res?.data || {};
  return {
    data: {
      totalMaterials: d.materialsCreated || 0,
      todayAdded: d.materialsApproved || 0,
      totalCalls: 0,
      activeUsers: d.activeUsers || 0,
      materialsTrend: 0,
      callsTrend: 0
    }
  };
}

export async function getDashboardTrends() {
  const res = await callFunction("analytics-service", {
    action: "getUsageTrends",
    data: { days: 7, metric: "materials" }
  });
  const d = res?.data || {};
  return {
    data: {
      overallChange: 0,
      trend: "stable",
      totalCurrent: d.values?.reduce((a: number, b: number) => a + b, 0) || 0,
      totalPrev: 0,
      days: d.labels || [],
      trends: [],
      materialUsage: d.values || [],
      calls: []
    }
  };
}

export async function getDashboardCategories() {
  const res = await callFunction("analytics-service", {
    action: "getMaterialAnalytics",
    data: { days: 30 }
  });
  const d = res?.data || {};
  const cats: CategoryData[] = [];
  if (d.byType) Object.entries(d.byType).forEach(([k, v]) => cats.push({ name: k, value: v as number }));
  if (d.byCategory) Object.entries(d.byCategory).forEach(([k, v]) => cats.push({ name: k, value: v as number }));
  return { data: cats };
}

export async function getAIInsights() {
  const res = await callFunction("analytics-service", {
    action: "getHealthScore",
    data: {}
  });
  const d = res?.data || {};
  const insights: AIInsight[] = [];
  if (d.compliance !== undefined && d.compliance < 80) insights.push({ type: "warning", message: `合规评分 ${d.compliance}%，低于80%，请检查AI标识设置` });
  if (d.overall !== undefined) insights.push({ type: "info", message: `数据健康评分：${d.overall}分` });
  if (insights.length === 0) insights.push({ type: "success", message: "数据状态良好" });
  return { data: insights };
}

export async function getRecentCalls() {
  const res = await callFunction("analytics-service", {
    action: "getUserAnalytics",
    data: { days: 7 }
  });
  const d = res?.data || {};
  return { data: d.users?.slice(0, 5) || [] };
}

export function callBusinessAdvice() {
  return callFunction("ai-service", {
    action: "generateCopywriting",
    data: { productType: "business", productName: "经营分析", style: "professional" }
  });
}
