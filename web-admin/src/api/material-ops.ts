import { callFunction } from "@/utils/cloudbase"

const FN = "material-ops"

// ==================== Recycle Bin ====================
export function getRecycleBin(params: { page?: number; pageSize?: number; keyword?: string }) {
  return callFunction(FN, { action: "getRecycleBin", data: params })
}
export function restoreMaterial(id: string, operatorId: string, operatorName: string) {
  return callFunction(FN, { action: "restoreMaterial", data: { id, operatorId, operatorName } })
}
export function permanentDelete(id: string, operatorId: string, operatorName: string) {
  return callFunction(FN, { action: "permanentDelete", data: { id, operatorId, operatorName } })
}
export function batchRestore(ids: string[], operatorId: string, operatorName: string) {
  return callFunction(FN, { action: "batchRestore", data: { ids, operatorId, operatorName } })
}
export function batchPermanentDelete(ids: string[], operatorId: string, operatorName: string) {
  return callFunction(FN, { action: "batchPermanentDelete", data: { ids, operatorId, operatorName } })
}
export function emptyRecycleBin(operatorId: string, operatorName: string) {
  return callFunction(FN, { action: "emptyRecycleBin", data: { operatorId, operatorName } })
}

// ==================== Version Management ====================
export function getVersionHistory(materialId: string, page?: number, pageSize?: number) {
  return callFunction(FN, { action: "getVersionHistory", data: { materialId, page, pageSize } })
}
export function rollbackVersion(versionId: string, operatorId: string, operatorName: string) {
  return callFunction(FN, { action: "rollbackVersion", data: { versionId, operatorId, operatorName } })
}
export function getVersionDiff(versionId1: string, versionId2: string) {
  return callFunction(FN, { action: "getVersionDiff", data: { versionId1, versionId2 } })
}

// ==================== Favorites ====================
export function getFavorites(params: { userId: string; folderId?: string; page?: number; pageSize?: number }) {
  return callFunction(FN, { action: "getFavorites", data: params })
}
export function addFavorite(userId: string, materialId: string, folderId?: string) {
  return callFunction(FN, { action: "addFavorite", data: { userId, materialId, folderId } })
}
export function removeFavorite(userId: string, materialId: string, folderId?: string) {
  return callFunction(FN, { action: "removeFavorite", data: { userId, materialId, folderId } })
}
export function batchAddFavorites(userId: string, materialIds: string[], folderId?: string) {
  return callFunction(FN, { action: "batchAddFavorites", data: { userId, materialIds, folderId } })
}
export function batchRemoveFavorites(userId: string, materialIds: string[]) {
  return callFunction(FN, { action: "batchRemoveFavorites", data: { userId, materialIds } })
}
export function getFolders(userId: string) {
  return callFunction(FN, { action: "getFolders", data: { userId } })
}
export function createFolder(userId: string, name: string, description?: string, color?: string) {
  return callFunction(FN, { action: "createFolder", data: { userId, name, description, color } })
}
export function updateFolder(id: string, data: { name?: string; description?: string; color?: string }) {
  return callFunction(FN, { action: "updateFolder", data: { id, ...data } })
}
export function deleteFolder(id: string, userId: string) {
  return callFunction(FN, { action: "deleteFolder", data: { id, userId } })
}
export function moveToFavorites(userId: string, materialIds: string[], targetFolderId: string) {
  return callFunction(FN, { action: "moveToFavorites", data: { userId, materialIds, targetFolderId } })
}

// ==================== Batch Operations ====================
export function batchChangeCategory(ids: string[], category: string, operatorId: string, operatorName: string) {
  return callFunction(FN, { action: "batchChangeCategory", data: { ids, category, operatorId, operatorName } })
}
export function batchAddTags(ids: string[], tags: string[], operatorId: string, operatorName: string) {
  return callFunction(FN, { action: "batchAddTags", data: { ids, tags, operatorId, operatorName } })
}
export function batchRemoveTags(ids: string[], tags: string[], operatorId: string, operatorName: string) {
  return callFunction(FN, { action: "batchRemoveTags", data: { ids, tags, operatorId, operatorName } })
}
export function batchChangeStatus(ids: string[], status: string, operatorId: string, operatorName: string) {
  return callFunction(FN, { action: "batchChangeStatus", data: { ids, status, operatorId, operatorName } })
}
export function batchSetSharePermission(ids: string[], permission: string, operatorId: string, operatorName: string) {
  return callFunction(FN, { action: "batchSetSharePermission", data: { ids, permission, operatorId, operatorName } })
}

// ==================== Operation Logs ====================
export function getOperationLogs(params: { materialId?: string; action?: string; operatorId?: string; page?: number; pageSize?: number }) {
  return callFunction(FN, { action: "getOperationLogs", data: params })
}
