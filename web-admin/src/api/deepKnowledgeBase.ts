import { callFunction } from '@/utils/cloudbase'
import type {
  KnowledgeGraph,
  LearningPath,
  KbAssessment,
  AssessmentReport
} from '@/types/knowledgeBase'

const SERVICE = 'kb-service'

// ─── Knowledge Graph ──────────────────────────────────────

export function generateKnowledgeGraph(courseId: string) {
  return callFunction(SERVICE, { action: 'generateKnowledgeGraph', data: { courseId } }) as Promise<{
    graphId: string
    nodes: KnowledgeGraph['nodes']
    edges: KnowledgeGraph['edges']
  }>
}

export function getKnowledgeGraph(courseId: string) {
  return callFunction(SERVICE, { action: 'getKnowledgeGraph', data: { courseId } }) as Promise<KnowledgeGraph | null>
}

// ─── Learning Path ────────────────────────────────────────

export function generateLearningPath(courseId: string, targetCompetency?: number) {
  return callFunction(SERVICE, {
    action: 'generateLearningPath',
    data: { courseId, targetCompetency: targetCompetency || 80 }
  }) as Promise<LearningPath>
}

export function getLearningPath(courseId: string) {
  return callFunction(SERVICE, { action: 'getLearningPath', data: { courseId } }) as Promise<LearningPath | null>
}

export function updateLearningStep(courseId: string, pointId: string, status: string, score?: number) {
  return callFunction(SERVICE, {
    action: 'updateLearningStep',
    data: { courseId, pointId, status, score }
  }) as Promise<{ success: boolean }>
}

// ─── Assessment ───────────────────────────────────────────

export function assessKnowledge(pointId: string, answers: Array<{ quizId: string; answer: string }>) {
  return callFunction(SERVICE, {
    action: 'assessKnowledge',
    data: { pointId, answers }
  }) as Promise<AssessmentReport>
}

export function getAssessmentHistory(pointId: string) {
  return callFunction(SERVICE, {
    action: 'getAssessmentHistory',
    data: { pointId }
  }) as Promise<KbAssessment[]>
}

export function getOverallAssessment(courseId: string) {
  return callFunction(SERVICE, {
    action: 'getOverallAssessment',
    data: { courseId }
  }) as Promise<{
    dimensions: AssessmentReport['dimensions']
    overallScore: number
    radarData: number[]
    trend: Array<{ date: string; score: number }>
  }>
}
