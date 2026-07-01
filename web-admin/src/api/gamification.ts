import { callFunction } from "@/utils/cloudbase"
import type {
  UserGamification,
  LeaderboardData,
  Badge,
  BadgeId,
  PointsTransaction
} from "@/types/knowledgeBase"

const SERVICE = 'kb-service'

// ─── Gamification Data ────────────────────────────────────

export function getGamification() {
  return callFunction(SERVICE, { action: 'getGamification', data: {} }) as Promise<UserGamification>
}

export function getLeaderboard(period: 'weekly' | 'monthly' | 'allTime' = 'weekly') {
  return callFunction(SERVICE, { action: 'getLeaderboard', data: { period } }) as Promise<LeaderboardData>
}

export function getBadges() {
  return callFunction(SERVICE, { action: 'getBadges', data: {} }) as Promise<{ list: Badge[]; earned: BadgeId[] }>
}

export function getPointsHistory(params: { pageNum?: number; pageSize?: number }) {
  return callFunction(SERVICE, { action: 'getPointsHistory', data: params }) as Promise<{
    list: PointsTransaction[]
    total: number
  }>
}

export function updateGamification(data: {
  action_type: 'course_complete' | 'quiz_pass' | 'quiz_perfect' | 'practice_complete' | 'streak'
  refId?: string
  score?: number
}) {
  return callFunction(SERVICE, { action: 'updateGamification', data }) as Promise<{
    pointsEarned: number
    newBadges: BadgeId[]
    totalPoints: number
    streak: number
  }>
}
