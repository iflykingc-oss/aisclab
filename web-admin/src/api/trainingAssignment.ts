import { callFunction } from "@/utils/cloudbase"

const SERVICE = "training-service"

// ── Types ──────────────────────────────────────────────────

export interface TrainingAssignment {
  _id: string
  title: string
  course_id: string
  description: string
  target_user_ids: string[]
  deadline: number
  priority: "urgent" | "normal" | "low"
  status: "active" | "expired" | "completed" | "draft"
  created_by: string
  created_at: number
  updated_at: number
}

export interface LearningProgress {
  _id: string
  assignment_id: string
  user_id: string
  start_time: number
  end_time: number | null
  duration: number
  progress: number
  score: number | null
  completed: boolean
}

export interface AssignmentWithProgress extends TrainingAssignment {
  progress: number
  completed: boolean
  score: number | null
  start_time: number | null
}

export interface AssignmentStatItem {
  _id: string
  title: string
  deadline: number
  priority: string
  targetCount: number
  completedCount: number
  uncompletedCount: number
  completionRate: number
  uncompletedUserIds: string[]
}

export interface TrainingStats {
  totalAssignments: number
  totalTarget: number
  totalCompleted: number
  overallRate: number
  assignmentStats: AssignmentStatItem[]
}

// ── API Functions ──────────────────────────────────────────

export function createAssignment(data: {
  title: string
  course_id?: string
  description?: string
  target_user_ids: string[]
  deadline?: number
  priority?: "urgent" | "normal" | "low"
}) {
  return callFunction(SERVICE, { action: "createAssignment", data }) as Promise<{ code: number; data: TrainingAssignment }>
}

export function getAllAssignments(params?: {
  page?: number
  pageSize?: number
  status?: string
}) {
  return callFunction(SERVICE, { action: "getAllAssignments", data: params || {} }) as Promise<{
    items: TrainingAssignment[]
    total: number
    page: number
    pageSize: number
  }>
}

export function getUserAssignments(params?: { status?: string }) {
  return callFunction(SERVICE, { action: "getUserAssignments", data: params || {} }) as Promise<{
    items: AssignmentWithProgress[]
  }>
}

export function updateProgress(data: {
  assignment_id: string
  progress?: number
  score?: number
  completed?: boolean
}) {
  return callFunction(SERVICE, { action: "updateProgress", data }) as Promise<{ code: number; data: LearningProgress }>
}

export function getTrainingStats(params?: { assignmentId?: string }) {
  return callFunction(SERVICE, { action: "getStats", data: params || {} }) as Promise<TrainingStats>
}

export function sendReminder(data: {
  assignmentId: string
  userIds?: string[]
}) {
  return callFunction(SERVICE, { action: "sendReminder", data }) as Promise<{
    sentCount: number
    totalTarget: number
  }>
}

export function deleteAssignment(assignmentId: string) {
  return callFunction(SERVICE, { action: "deleteAssignment", data: { assignmentId } }) as Promise<{ code: number; message: string }>
}
