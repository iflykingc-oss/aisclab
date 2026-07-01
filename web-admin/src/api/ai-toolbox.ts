import { callFunction } from "@/utils/cloudbase"
import { ElMessage } from "element-plus"

const CLOUD_FUNC = "ai-toolbox"

async function withQuotaCheck<T>(quotaType: string, aiAction: string, data: any): Promise<T> {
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
    console.warn("[AI-Toolbox] Quota pre-check failed, proceeding:", e.message)
  }

  const result = await callFunction(CLOUD_FUNC, { action: aiAction, data })

  callFunction("quota-service", {
    action: "deductQuota",
    data: { quota_type: quotaType, amount: 1 }
  }).catch(err => console.warn("[AI-Toolbox] Quota deduction failed:", err.message))

  return result as T
}

export function removeBackground(data: { imageUrl: string; bgColor?: string }) {
  return withQuotaCheck<any>("image_process", "removeBackground", data)
}

export function upscaleImage(data: { imageUrl: string; scale?: 2 | 4 }) {
  return withQuotaCheck<any>("image_process", "upscaleImage", data)
}

export function pollTaskStatus(data: { taskId: string }) {
  return callFunction(CLOUD_FUNC, { action: "pollTaskStatus", data })
}

export function listTasks(data: { page?: number; pageSize?: number; status?: string; type?: string }) {
  return callFunction(CLOUD_FUNC, { action: "listTasks", data })
}

export function createPrompt(data: {
  title: string
  content: string
  category?: string
  tags?: string[]
  isPublic?: boolean
}) {
  return callFunction(CLOUD_FUNC, { action: "createPrompt", data })
}

export function updatePrompt(data: {
  id: string
  title?: string
  content?: string
  category?: string
  tags?: string[]
  isPublic?: boolean
}) {
  return callFunction(CLOUD_FUNC, { action: "updatePrompt", data })
}

export function deletePrompt(data: { id: string }) {
  return callFunction(CLOUD_FUNC, { action: "deletePrompt", data })
}

export function listPrompts(data: {
  page?: number
  pageSize?: number
  category?: string
  keyword?: string
  onlyFavorites?: boolean
  onlyMine?: boolean
}) {
  return callFunction(CLOUD_FUNC, { action: "listPrompts", data })
}

export function toggleFavorite(data: { id: string }) {
  return callFunction(CLOUD_FUNC, { action: "toggleFavorite", data })
}

export function sharePrompt(data: { id: string }) {
  return callFunction(CLOUD_FUNC, { action: "sharePrompt", data })
}
