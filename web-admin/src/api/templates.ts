import { callFunction } from "@/utils/cloudbase"

export interface TemplateItem {
  id: string
  name: string
  industry: string
  size: string
  description: string
  thumbnail: string
  category?: string
  status?: string
  createdAt?: number
  updatedAt?: number
}

export interface TemplateListParams {
  page?: number
  pageSize?: number
  industry?: string
  keyword?: string
  shopId?: string
}

export async function getTemplateList(params: TemplateListParams) {
  return callFunction("template-service", {
    action: "getTemplates",
    data: params
  })
}

export async function getTemplate(id: string) {
  return callFunction("template-service", {
    action: "getTemplate",
    data: { id }
  })
}

export async function createTemplate(data: Partial<TemplateItem>) {
  return callFunction("template-service", {
    action: "createTemplate",
    data
  })
}

export async function updateTemplate(id: string, changes: Partial<TemplateItem>) {
  return callFunction("template-service", {
    action: "updateTemplate",
    data: { id, changes }
  })
}

export async function deleteTemplate(id: string) {
  return callFunction("template-service", {
    action: "deleteTemplate",
    data: { id }
  })
}

export async function getIndustries() {
  return callFunction("template-service", {
    action: "getIndustries",
    data: {}
  })
}

export const INDUSTRIES = [
  { label: "餐饮", value: "餐饮" },
  { label: "零售", value: "零售" },
  { label: "美业", value: "美业" },
  { label: "教育", value: "教育" },
  { label: "健身", value: "健身" },
  { label: "医疗", value: "医疗" },
  { label: "房产", value: "房产" },
  { label: "汽车", value: "汽车" },
  { label: "旅游", value: "旅游" },
  { label: "通用", value: "通用" }
]

export const TEMPLATE_SIZES = [
  { label: "朋友圈 (1080x1080)", value: "1080x1080" },
  { label: "公众号封面 (900x383)", value: "900x383" },
  { label: "小红书 (1080x1440)", value: "1080x1440" },
  { label: "抖音封面 (1080x1920)", value: "1080x1920" },
  { label: "电商主图 (800x800)", value: "800x800" },
  { label: "海报A3 (3508x4961)", value: "3508x4961" }
]
