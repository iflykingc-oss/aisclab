import { callFunction } from "@/utils/cloudbase"

const FN = "material-service"

export interface WatermarkConfig {
  text: string
  position: "top-left" | "top-right" | "bottom-left" | "bottom-right" | "center"
  opacity: number
  fontSize: number
  color: string
}

export interface ResizeConfig {
  width: number
  height: number
  maintainAspectRatio: boolean
  fit: "cover" | "contain" | "fill"
}

export interface CompressConfig {
  quality: number
  format?: "jpg" | "png" | "webp"
}

export interface ConvertConfig {
  targetFormat: "jpg" | "png" | "webp" | "pdf"
}

export interface MetadataConfig {
  title?: string
  description?: string
  tags?: string[]
  category?: string
}

// Batch watermark
export function batchWatermark(materialIds: string[], config: WatermarkConfig) {
  return callFunction(FN, { action: "batchWatermark", data: { materialIds, config } })
}

// Batch resize
export function batchResize(materialIds: string[], config: ResizeConfig) {
  return callFunction(FN, { action: "batchResize", data: { materialIds, config } })
}

// Batch compress
export function batchCompress(materialIds: string[], config: CompressConfig) {
  return callFunction(FN, { action: "batchCompress", data: { materialIds, config } })
}

// Batch format conversion
export function batchConvert(materialIds: string[], config: ConvertConfig) {
  return callFunction(FN, { action: "batchConvert", data: { materialIds, config } })
}

// Batch metadata edit
export function batchEditMetadata(materialIds: string[], config: MetadataConfig) {
  return callFunction(FN, { action: "batchEditMetadata", data: { materialIds, config } })
}

// Get tool usage stats
export function getToolUsageStats(params?: { startDate?: string; endDate?: string }) {
  return callFunction(FN, { action: "getToolUsageStats", data: params || {} })
}

// Get batch task status
export function getBatchTaskStatus(taskId: string) {
  return callFunction(FN, { action: "getBatchTaskStatus", data: { taskId } })
}
