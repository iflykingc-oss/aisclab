/**
 * Dashboard module - Business dashboard & analytics
 * Re-exports from existing locations for feature-based structure
 */

// API
export { getDashboardStats, getDashboardTrends, getDashboardCategories, getAIInsights, getRecentCalls, callBusinessAdvice } from "@/api/dashboard";
export type { DashboardStats, TrendData, CategoryData, AIInsight } from "@/api/dashboard";
export * from "@/api/analytics";
export * from "@/api/dataScreen";
export * from "@/api/report";
export * from "@/api/order-api";
export * from "@/api/usage";
