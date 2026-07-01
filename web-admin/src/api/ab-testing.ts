import { callFunction } from "@/utils/cloudbase";

export function getExperiments(params?: { status?: string }) {
  return callFunction("analytics-service", { action: "getExperiments", data: params || {} });
}

export function createExperiment(params: {
  name: string;
  metric: string;
  variants: Array<{ id: string; name: string; trafficPercent: number; content: any }>;
  sampleSize: number;
  durationDays: number;
}) {
  return callFunction("analytics-service", { action: "createExperiment", data: params });
}

export function updateExperiment(params: { id: string; updates: Record<string, any> }) {
  return callFunction("analytics-service", { action: "updateExperiment", data: params });
}

export function recordExperimentEvent(params: {
  experimentId: string;
  variantId: string;
  eventType: "participant" | "conversion";
}) {
  return callFunction("analytics-service", { action: "recordExperimentEvent", data: params });
}

export function getExperimentResults(params: { experimentId: string }) {
  return callFunction("analytics-service", { action: "getExperimentResults", data: params });
}

export function stopExperiment(params: { id: string }) {
  return callFunction("analytics-service", { action: "stopExperiment", data: params });
}
