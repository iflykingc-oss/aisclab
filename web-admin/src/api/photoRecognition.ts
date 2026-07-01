import { callFunction } from "@/utils/cloudbase"

export interface RecognitionResult {
  category: string
  confidence: number
  suggestedTags: string[]
  suggestedCategory: string
  description: string
}

export async function recognizeImage(imageBase64: string, fileName: string): Promise<RecognitionResult> {
  return callFunction("ai-service", { action: "recognizeImage", data: { imageBase64, fileName } })
}

export async function getRecognitionHistory(params?: { page?: number; pageSize?: number }) {
  return callFunction("ai-service", { action: "getRecognitionHistory", data: params || {} })
}

export async function recognizeAndCreateMaterial(data: { imageBase64: string; fileName: string; category?: string; tags?: string[] }) {
  return callFunction("ai-service", { action: "recognizeAndCreateMaterial", data })
}