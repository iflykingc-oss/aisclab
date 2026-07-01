import { callFunction } from "@/utils/cloudbase"

export function getDashboardStats(params: any) {
  return callFunction("analytics-service", { action: "getDashboardStats", data: params })
}
export function getUsageTrends(params: any) {
  return callFunction("analytics-service", { action: "getUsageTrends", data: params })
}
export function getMaterialAnalytics(params: any) {
  return callFunction("analytics-service", { action: "getMaterialAnalytics", data: params })
}
export function getUserAnalytics(params: any) {
  return callFunction("analytics-service", { action: "getUserAnalytics", data: params })
}
export function getHealthScore() {
  return callFunction("analytics-service", { action: "getHealthScore", data: {} })
}
export function getAIProfile(params: any) {
  return callFunction("analytics-service", { action: "getAIProfile", data: params })
}
export function getComplianceOverview(params: any) {
  return callFunction("analytics-service", { action: "getComplianceOverview", data: params })
}
export function exportReport(params: any) {
  return callFunction("analytics-service", { action: "exportReport", data: params })
}
