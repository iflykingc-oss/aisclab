import { callFunction } from "@/utils/cloudbase"

export interface CopywritingInput {
  productName: string
  productCategory: string
  sellingPoints: string
  style: string
  targetAudience?: string
  platform?: string
}

export interface CopywritingResult {
  slogan: string
  description: string
  hashtags: string[]
  shortDesc: string
}

export async function generateCopywriting(data: CopywritingInput) {
  return callFunction("ai-service", {
    action: "generateCopywriting",
    data
  })
}

export async function getCopywritingHistory(params: any) {
  return callFunction("ai-service", {
    action: "getCopywritingHistory",
    data: params
  })
}

export async function saveCopywriting(data: any) {
  return callFunction("ai-service", {
    action: "saveCopywriting",
    data
  })
}

export const COPYWRITING_STYLES = [
  { label: "简洁", value: "简洁", desc: "精炼短促，直击要点" },
  { label: "幽默", value: "幽默", desc: "轻松诙谐，引人入胜" },
  { label: "专业", value: "专业", desc: "严谨权威，值得信赖" },
  { label: "煽情", value: "煽情", desc: "情感共鸣，打动人心" }
]

export const PRODUCT_CATEGORIES = [
  "食品饮料", "服装鞋包", "美妆护肤", "家居日用",
  "数码电器", "母婴用品", "运动户外", "图书文具",
  "服务行业", "教育培训", "健康养生", "其他"
]
