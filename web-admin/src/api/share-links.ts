import { callFunction } from "@/utils/cloudbase"

const FN = "material-service"

export interface ShareLinkConfig {
  materialId: string
  expireHours: number
  maxAccessCount?: number
  password?: string
  permission: "view" | "download"
}

export interface ShareLink {
  id: string
  materialId: string
  materialName: string
  materialType: string
  link: string
  token: string
  permission: "view" | "download"
  password?: string
  maxAccessCount: number
  accessCount: number
  expireTime: string
  createTime: string
  status: "active" | "expired" | "revoked"
  creatorName: string
}

// Create share link with expiry
export function createShareLink(config: ShareLinkConfig) {
  return callFunction(FN, { action: "createShareLink", data: config })
}

// Get share links list
export function getShareLinks(params: { materialId?: string; status?: string; page?: number; pageSize?: number }) {
  return callFunction(FN, { action: "getShareLinks", data: params })
}

// Revoke a share link
export function revokeShareLink(linkId: string) {
  return callFunction(FN, { action: "revokeShareLink", data: { linkId } })
}

// Extend share link expiry
export function extendShareLink(linkId: string, additionalHours: number) {
  return callFunction(FN, { action: "extendShareLink", data: { linkId, additionalHours } })
}

// Get share link access logs
export function getShareLinkAccessLogs(linkId: string, page?: number, pageSize?: number) {
  return callFunction(FN, { action: "getShareLinkAccessLogs", data: { linkId, page, pageSize } })
}

// Batch revoke share links
export function batchRevokeShareLinks(linkIds: string[]) {
  return callFunction(FN, { action: "batchRevokeShareLinks", data: { linkIds } })
}

// Get expiring links (within N hours)
export function getExpiringLinks(withinHours: number) {
  return callFunction(FN, { action: "getExpiringLinks", data: { withinHours } })
}
