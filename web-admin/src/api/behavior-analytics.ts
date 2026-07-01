import { callFunction } from "@/utils/cloudbase";

export function getBehaviorOverview(params?: { days?: number; groupBy?: string }) {
  return callFunction("analytics-service", { action: "getBehaviorOverview", data: params || {} });
}

export function getLearningPaths(params?: { userId?: string; days?: number }) {
  return callFunction("analytics-service", { action: "getLearningPaths", data: params || {} });
}

export function getDropoffAnalysis(params?: { module?: string }) {
  return callFunction("analytics-service", { action: "getDropoffAnalysis", data: params || {} });
}

export function getInteractionPatterns(params?: { days?: number; groupBy?: string }) {
  return callFunction("analytics-service", { action: "getInteractionPatterns", data: params || {} });
}

export function getSegmentComparison(params: {
  segments: Array<{ name: string; filters: Record<string, any> }>;
  metrics: string[];
}) {
  return callFunction("analytics-service", { action: "getSegmentComparison", data: params });
}
