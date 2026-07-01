import { callFunction } from "@/utils/cloudbase"

const SERVICE = "compliance-service"

// ========== Types ==========

export interface ComplianceIssue {
  type: string
  severity: "high" | "medium" | "low"
  description: string
  location?: string
  suggestion: string
  word?: string
}

export interface ComplianceResult {
  passed: boolean
  score: number
  issues: ComplianceIssue[]
  summary: string
}

export interface DuplicateResult {
  phash: string
  isDuplicate: boolean
  duplicates: Array<{ material_id: string; material_name: string; similarity: number }>
  blocked: boolean
  message: string
}

export interface ComplianceReview {
  _id: string
  material_id: string
  material_name: string
  material_type: string
  content: string
  thumbnail: string
  type: "text" | "image"
  risk_score: number
  status: "pending" | "pass" | "reject"
  submitter_id: string
  submitter_name: string
  reviewer_id: string
  reviewer_name: string
  comment: string
  createdAt: number
  updatedAt: number
}

export interface ComplianceSettings {
  blockDuplicate: boolean
  aiSecondReview: boolean
  sensitiveWordScan: boolean
  autoRejectHighRisk: boolean
  customSensitiveWords: string[]
}

export interface TextScanResult {
  passed: boolean
  score: number
  issueCount: number
  issues: Array<{ word: string; type: string; severity: string; position?: number; description?: string; suggestion?: string }>
  summary: string
}

// ========== Legacy (ai-service) ==========

export async function checkCompliance(content: { text?: string; imageUrl?: string; imageBase64?: string }): Promise<ComplianceResult> {
  return callFunction("ai-service", { action: "checkCompliance", data: content })
}

export async function checkTextCompliance(text: string): Promise<ComplianceResult> {
  return callFunction("ai-service", { action: "checkTextCompliance", data: { text } })
}

export async function checkImageCompliance(imageBase64: string): Promise<ComplianceResult> {
  return callFunction("ai-service", { action: "checkImageCompliance", data: { imageBase64 } })
}

export async function getComplianceHistory(params?: { page?: number; pageSize?: number }) {
  return callFunction("ai-service", { action: "getComplianceHistory", data: params || {} })
}

// ========== Duplicate Check ==========

export function checkDuplicate(data: { imageBase64: string; materialId?: string; materialName?: string }): Promise<DuplicateResult> {
  return callFunction(SERVICE, { action: "checkDuplicate", data }) as any
}

export function getDuplicateStats() {
  return callFunction(SERVICE, { action: "getDuplicateStats" })
}

// ========== Second Review ==========

export function createReview(data: {
  materialId: string
  materialName?: string
  materialType?: string
  content?: string
  thumbnail?: string
  submitterId?: string
  submitterName?: string
}) {
  return callFunction(SERVICE, { action: "createReview", data })
}

export function submitReviewResult(data: {
  reviewId: string
  reviewerId?: string
  reviewerName?: string
  action: "approve" | "reject"
  comment: string
}) {
  return callFunction(SERVICE, { action: "submitReview", data })
}

export function listReviews(params?: { page?: number; pageSize?: number; status?: string; type?: string }): Promise<{ items: ComplianceReview[]; total: number }> {
  return callFunction(SERVICE, { action: "listReviews", data: params || {} }) as any
}

export function getReviewDetail(reviewId: string) {
  return callFunction(SERVICE, { action: "getReviewDetail", data: { reviewId } })
}

// ========== Sensitive Content ==========

export function scanText(data: { text: string; materialId?: string }): Promise<TextScanResult> {
  return callFunction(SERVICE, { action: "scanText", data }) as any
}

export function scanImage(data: { imageBase64: string; materialId?: string }): Promise<TextScanResult> {
  return callFunction(SERVICE, { action: "scanImage", data }) as any
}

// ========== Settings ==========

export function getComplianceSettings(): Promise<ComplianceSettings> {
  return callFunction(SERVICE, { action: "getSettings" }) as any
}

export function updateComplianceSettings(settings: Partial<ComplianceSettings>) {
  return callFunction(SERVICE, { action: "updateSettings", data: settings })
}

export function getSensitiveWords(): Promise<{ builtin: string[]; custom: string[]; total: number }> {
  return callFunction(SERVICE, { action: "getSensitiveWords" }) as any
}

export function addSensitiveWord(word: string) {
  return callFunction(SERVICE, { action: "addSensitiveWord", data: { word } })
}

export function removeSensitiveWord(word: string) {
  return callFunction(SERVICE, { action: "removeSensitiveWord", data: { word } })
}
