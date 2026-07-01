import { callFunction } from "@/utils/cloudbase";

export function getScreenData() {
  return callFunction("analytics-service", { action: "getScreenData", data: {} });
}

export function predictMetrics(params: {
  metrics: string[];
  daysAhead?: number;
  scenario?: string;
}) {
  return callFunction("analytics-service", {
    action: "predictMetrics",
    data: params
  });
}

export function detectAnomalies(params: { metrics?: string[] }) {
  return callFunction("analytics-service", {
    action: "detectAnomalies",
    data: params
  });
}

export function getDecisionRecommendations() {
  return callFunction("analytics-service", {
    action: "getDecisionRecommendations",
    data: {}
  });
}

export function getIndustryBenchmark() {
  return callFunction("analytics-service", {
    action: "getIndustryBenchmark",
    data: {}
  });
}

export function generateReport(params: {
  type: "weekly" | "monthly";
  startDate?: string;
  endDate?: string;
}) {
  return callFunction("analytics-service", {
    action: "generateReport",
    data: params
  });
}
