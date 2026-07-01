import { callFunction } from "@/utils/cloudbase"
import { ElMessage } from "element-plus"

/**
 * AI 配额检查与扣费包装器
 * 每次 AI 调用前检查配额，调用后异步扣费
 */
async function withQuotaCheck<T>(
  quotaType: string,
  aiAction: string,
  data: any
): Promise<T> {
  // 前端配额预检
  try {
    const quotaRes: any = await callFunction("quota-service", {
      action: "checkQuota",
      data: { quota_type: quotaType }
    })
    if (quotaRes?.code === 0 && quotaRes?.data?.exceeded) {
      ElMessage.error("AI配额已用尽，请联系管理员提升配额")
      throw new Error("QuotaExceeded")
    }
  } catch (e: any) {
    if (e.message === "QuotaExceeded") throw e
    // 配额检查失败不阻断 AI 调用（降级处理）
    console.warn("[AI] Quota pre-check failed, proceeding:", e.message)
  }

  // 执行 AI 调用
  const result = await callFunction("ai-service", { action: aiAction, data })

  // 异步扣费（不阻断返回）
  callFunction("quota-service", {
    action: "deductQuota",
    data: { quota_type: quotaType, amount: 1 }
  }).catch(err => console.warn("[AI] Quota deduction failed:", err.message))

  return result as T
}

export function generatePosterCopy(data: any) {
  return withQuotaCheck<any>("copywriting", "generatePosterCopy", data)
}

export function generateCopywriting(data: any) {
  return withQuotaCheck<any>("copywriting", "generateCopywriting", data)
}

export function understandImage(data: any) {
  return withQuotaCheck<any>("image_recognition", "understandImage", data)
}

export function predictEffect(data: any) {
  return withQuotaCheck<any>("default", "predictEffect", data)
}

export function checkCompliance(data: any) {
  return withQuotaCheck<any>("default", "checkCompliance", data)
}

export function generateTable(data: any) {
  return withQuotaCheck<any>("default", "generateTable", data)
}

export function extractInfo(data: any) {
  return withQuotaCheck<any>("default", "extractInfo", data)
}

// Compatibility aliases
export function generateCopy(data: any) {
  return generateCopywriting(data)
}
export function ocrImage(data: any) {
  return understandImage(data)
}
