import { callFunction } from "@/utils/cloudbase"

export interface SysConfigItem {
  _id?: string
  key: string
  value: any
  updated_at?: string
}

export interface ScheduledTask {
  _id: string
  name: string
  description?: string
  cron?: string
  status: "running" | "paused" | "failed"
  last_run_at?: string
  next_run_at?: string
  created_at?: string
}

export interface AuditLogItem {
  _id: string
  username: string
  action: string
  module?: string
  target?: string
  detail?: string
  risk_level?: "low" | "medium" | "high"
  ip?: string
  data_snapshot?: { before?: any; after?: any }
  created_at?: string
}

export function getConfig(key?: string) {
  return callFunction("sys-config", { action: "getConfig", data: { key } })
}

export function updateConfig(key: string, value: any) {
  return callFunction("sys-config", { action: "updateConfig", data: { key, value } })
}

export function listTasks(params?: { skip?: number; limit?: number }) {
  return callFunction("sys-config", { action: "listTasks", data: params || {} }) as Promise<{ list: ScheduledTask[]; total: number }>
}

export function controlTask(taskId: string, action: "start" | "stop" | "run") {
  return callFunction("sys-config", { action: "controlTask", data: { taskId, action } })
}

export function exportLogs(params: {
  startDate?: string
  endDate?: string
  module?: string
  riskLevel?: string
  user?: string
  ip?: string
}) {
  return callFunction("sys-config", { action: "exportLogs", data: params }) as Promise<{ list: AuditLogItem[]; total: number; exportedAt: string }>
}
