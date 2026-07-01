import { callFunction } from "@/utils/cloudbase"

// ==================== Types ====================

export interface ReportFilter {
  startDate?: string
  endDate?: string
  department?: string
  employee?: string
  materialType?: string
  metrics?: string[]
}

export interface ExportTask {
  _id: string
  reportType: string
  format: "xlsx" | "pdf"
  status: "pending" | "processing" | "completed" | "failed"
  filters: ReportFilter
  downloadUrl?: string
  createdAt: number
  completedAt?: number
  createdBy: string
}

export interface AnomalyLog {
  _id: string
  type: "ai_spike" | "review_backlog" | "material_anomaly"
  severity: "low" | "medium" | "high" | "critical"
  title: string
  description: string
  metric: string
  currentValue: number
  threshold: number
  detectedAt: number
  status: "new" | "acknowledged" | "resolved"
  resolvedBy?: string
  resolvedAt?: number
}

export interface CustomReportData {
  labels: string[]
  datasets: Array<{
    name: string
    data: number[]
  }>
  summary: Record<string, number>
}

// ==================== API Functions ====================

export function generateReport(params: ReportFilter) {
  return callFunction("report-service", {
    action: "generateReport",
    data: params
  }) as Promise<{ code: number; data: CustomReportData }>
}

export function getExportTasks(params?: { status?: string; page?: number; pageSize?: number }) {
  return callFunction("report-service", {
    action: "getExportTasks",
    data: params || {}
  }) as Promise<{ code: number; data: { list: ExportTask[]; total: number } }>
}

export function createExportTask(params: { reportType: string; format: "xlsx" | "pdf"; filters: ReportFilter }) {
  return callFunction("report-service", {
    action: "createExportTask",
    data: params
  }) as Promise<{ code: number; data: ExportTask }>
}

export function getAnomalyLogs(params?: { type?: string; severity?: string; status?: string; page?: number; pageSize?: number }) {
  return callFunction("report-service", {
    action: "getAnomalyLogs",
    data: params || {}
  }) as Promise<{ code: number; data: { list: AnomalyLog[]; total: number } }>
}

export function updateAnomalyStatus(id: string, status: "acknowledged" | "resolved") {
  return callFunction("report-service", {
    action: "updateAnomalyStatus",
    data: { id, status }
  }) as Promise<{ code: number; message: string }>
}

export function getReportOverview() {
  return callFunction("report-service", {
    action: "getReportOverview",
    data: {}
  }) as Promise<{
    code: number
    data: {
      totalExports: number
      pendingExports: number
      anomalyCount: number
      recentReports: Array<{ type: string; date: string; status: string }>
    }
  }>
}
