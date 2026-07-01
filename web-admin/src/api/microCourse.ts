import { callFunction } from "@/utils/cloudbase"
import type {
  MicroCourse,
  CourseTemplate,
  LearningPathway
} from "@/types/knowledgeBase"

const SERVICE = 'kb-service'

// ─── Micro Course CRUD ────────────────────────────────────

export function createMicroCourse(params: Partial<MicroCourse>) {
  return callFunction(SERVICE, { action: 'createMicroCourse', data: params }) as Promise<{
    courseId: string
    title: string
  }>
}

export function getMicroCourseList(params: {
  shopId?: string
  category?: string
  difficulty?: number
  status?: string
  pageNum?: number
  pageSize?: number
}) {
  return callFunction(SERVICE, { action: 'getMicroCourseList', data: params }) as Promise<{
    list: MicroCourse[]
    total: number
  }>
}

export function getMicroCourseDetail(courseId: string) {
  return callFunction(SERVICE, { action: 'getMicroCourseDetail', data: { courseId } }) as Promise<MicroCourse>
}

export function updateMicroCourse(courseId: string, updates: Partial<MicroCourse>) {
  return callFunction(SERVICE, { action: 'updateMicroCourse', data: { courseId, ...updates } }) as Promise<{ success: boolean }>
}

export function deleteMicroCourse(courseId: string) {
  return callFunction(SERVICE, { action: 'deleteMicroCourse', data: { courseId } }) as Promise<{ success: boolean }>
}

// ─── Course Templates ─────────────────────────────────────

export function getCourseTemplates() {
  return callFunction(SERVICE, { action: 'getCourseTemplates', data: {} }) as Promise<{ list: CourseTemplate[] }>
}

// ─── Learning Pathways ────────────────────────────────────

export function getLearningPathways(shopId?: string) {
  return callFunction(SERVICE, { action: 'getLearningPathways', data: { shopId } }) as Promise<{ list: LearningPathway[] }>
}
