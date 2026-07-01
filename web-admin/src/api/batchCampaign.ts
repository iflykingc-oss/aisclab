import { callFunction } from "@/utils/cloudbase"

export interface CampaignConfig {
  name: string
  templateId: string
  variations: { size: string; text?: string; style?: string }[]
  targetAudience?: string
  startDate?: string
  endDate?: string
}

export interface CampaignResult {
  id: string
  name: string
  materials: { id: string; url: string; size: string; status: string }[]
  status: string
  createdAt: string
}

export async function createCampaign(config: CampaignConfig): Promise<CampaignResult> {
  return callFunction("material-service", { action: "createCampaign", data: config })
}

export async function getCampaignList(params?: { page?: number; pageSize?: number }) {
  return callFunction("material-service", { action: "getCampaignList", data: params || {} })
}

export async function getCampaignDetail(id: string) {
  return callFunction("material-service", { action: "getCampaignDetail", data: { id } })
}

export async function deleteCampaign(id: string) {
  return callFunction("material-service", { action: "deleteCampaign", data: { id } })
}

export async function exportCampaignMaterials(id: string, format: string = "zip") {
  return callFunction("material-service", { action: "exportCampaignMaterials", data: { id, format } })
}

export async function getTemplates() {
  return callFunction("material-service", { action: "getTemplates", data: {} })
}