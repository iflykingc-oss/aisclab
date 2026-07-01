import { callFunction } from "@/utils/cloudbase"

export function getMarketList(params: { keyword?: string; category?: string; sortBy?: string; pageNum?: number; pageSize?: number }) {
  return callFunction("getMarketList", params)
}

export function likeItem(id: string) {
  return callFunction("likeItem", { id })
}

export function collectItem(id: string) {
  return callFunction("collectItem", { id })
}

export function downloadItem(id: string) {
  return callFunction("downloadItem", { id })
}
