import { callFunction } from "@/utils/cloudbase"

export interface UploadFile {
  id: string
  fileName: string
  fileType: string
  fileSize: number
  fileUrl: string
  thumbnail?: string
  tags?: string[]
  category?: string
  status: string
  uploadedBy: string
  uploadedByName: string
  createdAt: number
  updatedAt: number
}

export interface UploadParams {
  page?: number
  pageSize?: number
  category?: string
  status?: string
  shopId?: string
}

export async function getUploadList(params: UploadParams) {
  return callFunction("material-service", {
    action: "getUploadList",
    data: params
  })
}

export async function uploadMaterial(data: any) {
  return callFunction("material-service", {
    action: "uploadMaterial",
    data
  })
}

export async function updateUpload(id: string, changes: any) {
  return callFunction("material-service", {
    action: "updateUpload",
    data: { id, changes }
  })
}

export async function deleteUpload(id: string) {
  return callFunction("material-service", {
    action: "deleteUpload",
    data: { id }
  })
}

export async function getUploadFileUrl(fileId: string) {
  return callFunction("material-service", {
    action: "getUploadFileUrl",
    data: { fileId }
  })
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return bytes + " B"
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB"
  if (bytes < 1024 * 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(1) + " MB"
  return (bytes / (1024 * 1024 * 1024)).toFixed(1) + " GB"
}
