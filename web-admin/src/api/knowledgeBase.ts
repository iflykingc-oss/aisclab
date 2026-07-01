import { callFunction } from "@/utils/cloudbase"
import type {
  KbDocument,
  DocListParams,
  DocListResult,
  CourseGenerateResult,
  CoachGenerateRequest,
  CoachGenerateResponse,
  CoachScenario
} from "@/types/knowledgeBase"

const SERVICE = 'kb-service'

// ─── Document Management ──────────────────────────────────

export function uploadDoc(params: {
  fileName: string
  fileType: string
  fileSize: number
  fileUrl: string
  shopId?: string
}) {
  return callFunction(SERVICE, { action: 'uploadDoc', data: params }) as Promise<{ docId: string; parseStatus: string }>
}

export function getDocList(params: DocListParams) {
  return callFunction(SERVICE, { action: 'getDocList', data: params }) as Promise<DocListResult>
}

export function deleteDoc(docId: string) {
  return callFunction(SERVICE, { action: 'deleteDoc', data: { docId } }) as Promise<{ success: boolean }>
}

export function parseDoc(docId: string) {
  return callFunction(SERVICE, { action: 'triggerParse', data: { docId } }) as Promise<{ docId: string; parseStatus: string; textLength: number }>
}

export function regenerateCourse(docId: string) {
  return callFunction(SERVICE, { action: 'regenerateCourse', data: { docId } }) as Promise<CourseGenerateResult>
}

// ─── Course Management ────────────────────────────────────

export function getCourseList(params: {
  shopId?: string
  pageNum?: number
  pageSize?: number
}) {
  return callFunction(SERVICE, { action: 'getCourseList', data: params }) as Promise<{ list: any[]; total: number }>
}

export function getCourseDetail(courseId: string) {
  return callFunction(SERVICE, { action: 'getCourseDetail', data: { courseId } }) as Promise<any>
}

// ─── Coach Scenarios ──────────────────────────────────────

export function generateCoachScenario(params: CoachGenerateRequest) {
  return callFunction(SERVICE, { action: 'generateCoachScenario', data: params }) as Promise<CoachGenerateResponse>
}

export function getCoachScenarios(params: {
  shopId?: string
  pageNum?: number
  pageSize?: number
}) {
  return callFunction(SERVICE, { action: 'getCoachScenarios', data: params }) as Promise<{ list: CoachScenario[]; total: number }>
}
