import { callFunction } from "@/utils/cloudbase";

export interface UsageByModel {
  model: string;
  totalTokens: number;
  calls: number;
}

export interface UsageByDay {
  day: string;
  totalTokens: number;
  calls: number;
}

export interface TopConsumer {
  userId: string;
  totalTokens: number;
  calls: number;
}

export interface UsageStats {
  byModel: UsageByModel[];
  byDay: UsageByDay[];
  byUser: { userId: string; totalTokens: number; calls: number }[];
}

export function getUsageStats(limit = 500) {
  return callFunction("ai-service", { action: "getUsageStats", data: { limit } });
}

export function getTopConsumers(limit = 500) {
  return callFunction("ai-service", { action: "getTopConsumers", data: { limit } });
}
