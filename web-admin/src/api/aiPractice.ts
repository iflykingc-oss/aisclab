import { callFunction } from "@/utils/cloudbase"
import type {
  CoachScenario,
  CoachGenerateRequest,
  CoachGenerateResponse,
  TutorSession,
  TutorScore
} from "@/types/knowledgeBase"

const SERVICE = 'kb-service'

// ─── Coach Scenarios (Practice Tasks) ─────────────────────

export function getPracticeTasks() {
  return callFunction(SERVICE, { action: 'getCoachScenarios', data: {} }) as Promise<{ list: CoachScenario[]; total: number }>
}

export function generateCoachScenario(params: CoachGenerateRequest) {
  return callFunction(SERVICE, { action: 'generateCoachScenario', data: params }) as Promise<CoachGenerateResponse>
}

// ─── Tutor Sessions ───────────────────────────────────────

export function startPracticeSession(scenarioId: string) {
  return callFunction(SERVICE, { action: 'startTutorSession', data: { scenarioId } }) as Promise<{
    sessionId: string
    opening: string
    scenario: { name: string; roleName: string; coachingGoal: string }
  }>
}

export function sendPracticeMessage(sessionId: string, message: string) {
  return callFunction(SERVICE, { action: 'tutorChat', data: { sessionId, message } }) as Promise<{ reply: string }>
}

export function endPracticeSession(sessionId: string) {
  return callFunction(SERVICE, { action: 'endTutorSession', data: { sessionId } }) as Promise<{ score: TutorScore }>
}

// ─── Stats ────────────────────────────────────────────────

export function getPracticeStats() {
  return callFunction(SERVICE, { action: 'getTutorStats', data: {} }) as Promise<{
    totalPractices: number
    avgScore: number
    bestScore: number
    weeklyPractices: number
  }>
}
