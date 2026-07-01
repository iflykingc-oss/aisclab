import { callFunction } from "@/utils/cloudbase"

interface ReportDataParams {
  startDate?: Date
  endDate?: Date
}

interface ReportDataResult {
  list: Array<{
    date: string
    created: number
    approved: number
    rejected: number
    aiUsed: number
    download: number
    share: number
  }>
  kpi: {
    totalMaterials: number
    approvedRate: number
    aiUsage: number
    activeUsers: number
  }
}

interface TrendDataParams {
  period: string
}

interface TrendDataResult {
  labels: string[]
  created: number[]
  approved: number[]
  aiUsed: number[]
}

interface ExportParams {
  format: string
  dateRange?: [Date, Date]
}

interface AnalysisParams {
  type: string
  timeRange: string
}

interface AnalysisResult {
  trend: {
    labels: string[]
    current: number[]
    previous: number[]
  }
  pieData: Array<{ value: number; name: string }>
  comparison: Array<{
    name: string
    current: number
    previous: number
    change: number
  }>
}

export function getReportData(params: ReportDataParams) {
  return callFunction("getReportData", params) as Promise<ReportDataResult>
}

export function getTrendData(params: TrendDataParams) {
  return callFunction("getTrendData", params) as Promise<TrendDataResult>
}

export function exportReportData(params: ExportParams) {
  return callFunction("exportReportData", params) as Promise<{ url: string }>
}

export function getAnalysisData(params: AnalysisParams) {
  return callFunction("getAnalysisData", params) as Promise<AnalysisResult>
}
