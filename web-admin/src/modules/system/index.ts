/**
 * System module - System management
 * Re-exports from existing locations for feature-based structure
 */

// API
export * from "@/api/system";
export * from "@/api/audit";
export { getQuotaList, adjustQuota, getQuotaOverview, getQuotaLogs, adjustQuotaLimit, resetQuota, getMyQuota, getUserList, getPlanList, adjustUserQuota, applyPlanToUser } from "@/api/quota";
export type { QuotaRow, QuotaListParams, AdjustQuotaData, QuotaConfig, QuotaOverviewRow, QuotaLogRow } from "@/api/quota";
export * from "@/api/plan";
export * from "@/api/notification";
export * from "@/api/training";
export * from "@/api/knowledgeBase";
export { getTrainingRecords, getScoreTrends, getMistakes } from "@/api/courseLearn";
export type { TrainingRecord, ScoreTrend } from "@/api/courseLearn";
export type { StudyMistake } from "@/types/knowledgeBase";
export * from "@/api/industry";
export * from "@/api/compliance";
