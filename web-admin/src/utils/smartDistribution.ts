/**
 * Smart Distribution Engine
 * Matches content to users based on role, competency, and engagement patterns.
 */
import type {
  DistributionStrategy,
  TargetAudience,
  ContentFilters,
  DistributionSchedule
} from "@/types/workflow"

/** Role-to-content mapping for default distribution strategies */
const ROLE_CONTENT_MAP: Record<string, string[]> = {
  sales: ["product_knowledge", "sales_pitch", "customer_case"],
  customer_service: ["service_standard", "faq", "emotion_management"],
  manager: ["team_management", "data_analysis", "decision_case"],
  employee: ["basic_training", "compliance", "onboarding"]
}

/** Engagement level thresholds */
const ENGAGEMENT_THRESHOLDS = {
  high: { minCompletions: 10, minScore: 80 },
  medium: { minCompletions: 5, minScore: 60 },
  low: { minCompletions: 0, minScore: 0 }
}

export interface UserProfile {
  userId: string
  role: string
  competencyScore: number
  engagementLevel: "high" | "medium" | "low"
  completedContentIds: string[]
  activeHours: string[]
  consecutiveMisses: number
}

export interface ContentItem {
  contentId: string
  title: string
  type: string
  difficulty: number
  tags: string[]
  category: string
}

export interface DistributionResult {
  userId: string
  contentIds: string[]
  reason: string
  scheduledTime?: string
}

/**
 * Evaluate whether a user matches the target audience criteria
 */
export function matchAudience(user: UserProfile, audience: TargetAudience): boolean {
  // Role filter
  if (audience.roles && audience.roles.length > 0) {
    if (!audience.roles.includes(user.role)) return false
  }
  // Competency range filter
  if (audience.competencyRange) {
    const { min, max } = audience.competencyRange
    if (user.competencyScore < min || user.competencyScore > max) return false
  }
  // Engagement level filter
  if (audience.engagementLevel) {
    if (user.engagementLevel !== audience.engagementLevel) return false
  }
  return true
}

/**
 * Filter content based on distribution content filters
 */
export function filterContent(
  items: ContentItem[],
  filters: ContentFilters,
  completedIds: string[] = []
): ContentItem[] {
  let result = items
  if (filters.types && filters.types.length > 0) {
    result = result.filter(item => filters.types!.includes(item.type))
  }
  if (filters.difficulty !== undefined) {
    result = result.filter(item => item.difficulty <= filters.difficulty!)
  }
  if (filters.tags && filters.tags.length > 0) {
    result = result.filter(item =>
      filters.tags!.some(tag => item.tags.includes(tag))
    )
  }
  if (filters.excludeLearned) {
    result = result.filter(item => !completedIds.includes(item.contentId))
  }
  return result
}

/**
 * Determine optimal push time based on user activity patterns
 */
export function getOptimalPushTime(user: UserProfile, timeSlot?: { start: string; end: string }): string {
  if (timeSlot) return timeSlot.start
  if (user.activeHours && user.activeHours.length > 0) {
    return user.activeHours[0]
  }
  return "09:00"
}

/**
 * Adjust distribution strategy based on engagement patterns
 */
export function adjustForEngagement(
  items: ContentItem[],
  user: UserProfile
): ContentItem[] {
  if (user.engagementLevel === "high") {
    // High engagement: push advanced content
    return items.sort((a, b) => b.difficulty - a.difficulty)
  }
  if (user.engagementLevel === "low") {
    // Low engagement: push shorter, interactive content first
    return items.sort((a, b) => a.difficulty - b.difficulty)
  }
  if (user.consecutiveMisses >= 3) {
    // Consecutive misses: push reminder + simplified version
    return items.filter(item => item.difficulty <= 2)
  }
  return items
}

/**
 * Get default content types for a role
 */
export function getDefaultContentTypes(role: string): string[] {
  return ROLE_CONTENT_MAP[role] || ROLE_CONTENT_MAP.employee
}

/**
 * Build a complete distribution plan for a strategy
 */
export function buildDistributionPlan(
  strategy: DistributionStrategy,
  users: UserProfile[],
  contentPool: ContentItem[]
): DistributionResult[] {
  const results: DistributionResult[] = []
  for (const user of users) {
    if (!matchAudience(user, strategy.targetAudience)) continue
    const filtered = filterContent(
      contentPool,
      strategy.contentFilters,
      user.completedContentIds
    )
    const adjusted = adjustForEngagement(filtered, user)
    const selected = adjusted.slice(0, strategy.schedule.maxItems)
    if (selected.length === 0) continue
    results.push({
      userId: user.userId,
      contentIds: selected.map(c => c.contentId),
      reason: buildReason(user, strategy),
      scheduledTime: getOptimalPushTime(user, strategy.schedule.timeSlot)
    })
  }
  return results
}

function buildReason(user: UserProfile, strategy: DistributionStrategy): string {
  const parts: string[] = []
  if (strategy.targetAudience.roles) {
    parts.push(`角色: ${user.role}`)
  }
  if (strategy.targetAudience.engagementLevel) {
    parts.push(`参与度: ${user.engagementLevel}`)
  }
  if (user.competencyScore > 0) {
    parts.push(`能力值: ${user.competencyScore}`)
  }
  return parts.join(" | ") || "自动匹配"
}
