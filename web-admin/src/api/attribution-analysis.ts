import { callFunction } from "@/utils/cloudbase";

export function getAttributionData(params: {
  model: string;
  dateRange?: { start: string; end: string };
}) {
  return callFunction("analytics-service", { action: "getAttributionData", data: params });
}

export function compareAttributionModels(params: {
  models: string[];
  dateRange?: { start: string; end: string };
}) {
  return callFunction("analytics-service", { action: "compareAttributionModels", data: params });
}

export function getROIAnalysis(params?: { dateRange?: { start: string; end: string } }) {
  return callFunction("analytics-service", { action: "getROIAnalysis", data: params || {} });
}

export function getChannelEffectiveness(params?: { days?: number }) {
  return callFunction("analytics-service", { action: "getChannelEffectiveness", data: params || {} });
}
