import { callFunction } from "@/utils/cloudbase"
import type {
  QuizSubmitRequest,
  QuizSubmitResult,
  KbStudyRecord
} from "@/types/knowledgeBase"

const SERVICE = 'kb-service'

// ─── Course Detail ────────────────────────────────────────

export function getCourseDetail(courseId: string) {
  return callFunction(SERVICE, { action: 'getCourseDetail', data: { courseId } }) as Promise<any>
}

// ─── Quiz ─────────────────────────────────────────────────

export function submitQuizAnswer(courseId: string, answers: Array<{ quizId: string; answer: string }>) {
  return callFunction(SERVICE, { action: 'submitQuiz', data: { courseId, answers } }) as Promise<QuizSubmitResult>
}

// ─── AI Q&A (uses kb-service tutor with course context) ───

export function sendQuestion(courseId: string, question: string) {
  return callFunction(SERVICE, { action: 'tutorChat', data: { sessionId: `qa_${courseId}`, message: question, scenarioId: '' } }) as Promise<{ reply: string }>
}

// ─── Study Progress ───────────────────────────────────────

export function updateProgress(courseId: string, progress: number) {
  return callFunction(SERVICE, { action: 'updateProgress', data: { courseId, progress } }) as Promise<{ success: boolean }>
}

export function getStudyRecords(params: {
  shopId?: string
  pageNum?: number
  pageSize?: number
}) {
  return callFunction(SERVICE, { action: 'getStudyRecords', data: params }) as Promise<{ list: KbStudyRecord[]; total: number }>
}

// ─── My Training (学习中心) ──────────────────────────────

export interface MyCourseItem {
  courseId: string
  title: string
  summary: string
  progress: number
  totalChapters: number
  totalQuizzes: number
  status: 'pending' | 'in_progress' | 'completed'
  lastStudyAt?: number
  score?: number
}

export interface MyStudyStats {
  totalCourses: number
  completedCourses: number
  totalHours: number
  avgScore: number
}

export function getMyCourses() {
  return callFunction(SERVICE, { action: 'getMyCourses', data: {} }) as Promise<{ list: MyCourseItem[]; stats: MyStudyStats }>
}

// ─── My Records (培训记录) ────────────────────────────────

export interface TrainingRecord {
  recordId: string
  courseId: string
  courseTitle: string
  completedAt: number
  score: number
  status: 'completed' | 'failed' | 'in_progress'
}

export interface ScoreTrend {
  date: string
  score: number
}

export function getTrainingRecords(params?: {
  pageNum?: number
  pageSize?: number
  status?: string
}) {
  return callFunction(SERVICE, { action: 'getTrainingRecords', data: params || {} }) as Promise<{ list: TrainingRecord[]; total: number }>
}

export function getScoreTrends() {
  return callFunction(SERVICE, { action: 'getScoreTrends', data: {} }) as Promise<ScoreTrend[]>
}

export function getMistakes(params?: { pageNum?: number; pageSize?: number }) {
  return callFunction(SERVICE, { action: 'getMistakes', data: params || {} }) as Promise<{ list: KbStudyRecord['mistakes']; total: number }>
}
