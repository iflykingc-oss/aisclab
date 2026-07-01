import { callFunction } from "@/utils/cloudbase"

export function getShareList(params: { storeId?: string; shareStatus?: string; pageNum?: number; pageSize?: number; shopId?: string }) {
  return callFunction("material-service", { action: "getShareList", data: params })
}

export function approveShare(id: string, approved: boolean, remark: string) {
  return callFunction("material-service", { action: "approveShare", data: { id, approved, remark } })
}

export function cancelShare(id: string) {
  return callFunction("material-service", { action: "cancelShare", data: { id } })
}

export function createShare(data: { materialId: string; targetStoreId: string; shopId?: string }) {
  return callFunction("material-service", { action: "createShare", data })
}
