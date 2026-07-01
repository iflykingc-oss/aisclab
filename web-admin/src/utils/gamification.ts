import type { Badge, BadgeId, UserGamification, MicroCourseDifficulty } from "@/types/knowledgeBase"

// ─── Badge Definitions ────────────────────────────────────

export const ALL_BADGES: Badge[] = [
  {
    id: 'learner_10',
    name: '学习达人',
    icon: '🎯',
    description: '完成 10 门课程',
    condition: 'totalCoursesCompleted >= 10',
    points: 100
  },
  {
    id: 'perfect_5',
    name: '满分王者',
    icon: '🏆',
    description: '5 次满分通过考核',
    condition: 'totalPerfectScores >= 5',
    points: 200
  },
  {
    id: 'streak_7',
    name: '连续学习',
    icon: '🔥',
    description: '连续 7 天学习',
    condition: 'streak >= 7',
    points: 150
  },
  {
    id: 'practice_expert',
    name: '实践专家',
    icon: '💡',
    description: '通过所有实战模拟',
    condition: 'totalSimulations >= 10',
    points: 250
  },
  {
    id: 'knowledge_50',
    name: '知识渊博',
    icon: '📚',
    description: '掌握 50+ 知识点',
    condition: 'knowledgePoints >= 50',
    points: 300
  },
  {
    id: 'course_creator',
    name: '课程创作者',
    icon: '✏️',
    description: '创建 5 门微课程',
    condition: 'coursesCreated >= 5',
    points: 150
  },
  {
    id: 'top_scorer',
    name: '高分达人',
    icon: '⭐',
    description: '平均分达到 90+',
    condition: 'avgScore >= 90',
    points: 200
  },
  {
    id: 'fast_learner',
    name: '快速学习者',
    icon: '⚡',
    description: '一天内完成 3 门课程',
    condition: 'dailyCompletions >= 3',
    points: 100
  }
]

// ─── Points Rules ─────────────────────────────────────────

export const POINTS_RULES = {
  course_complete: 10,
  quiz_pass: 20,
  quiz_perfect: 50,
  practice_complete: 15,
  streak_bonus: 5,
  simulation_complete: 30
} as const

export const DIFFICULTY_MULTIPLIER: Record<number, number> = {
  1: 1,
  2: 1.2,
  3: 1.5,
  4: 2
}

// ─── Level Thresholds ─────────────────────────────────────

export const LEVEL_THRESHOLDS = [
  0, 100, 300, 600, 1000, 1500, 2100, 2800, 3600, 4500,
  5500, 6600, 7800, 9100, 10500, 12000, 13600, 15300, 17100, 19000
]

// ─── Helper Functions ─────────────────────────────────────

export function calculateLevel(points: number): number {
  for (let i = LEVEL_THRESHOLDS.length - 1; i >= 0; i--) {
    if (points >= LEVEL_THRESHOLDS[i]) return i + 1
  }
  return 1
}

export function pointsToNextLevel(points: number): { current: number; needed: number; progress: number } {
  const level = calculateLevel(points)
  if (level >= LEVEL_THRESHOLDS.length) {
    return { current: points, needed: 0, progress: 100 }
  }
  const currentThreshold = LEVEL_THRESHOLDS[level - 1]
  const nextThreshold = LEVEL_THRESHOLDS[level]
  const progress = Math.round(((points - currentThreshold) / (nextThreshold - currentThreshold)) * 100)
  return { current: points - currentThreshold, needed: nextThreshold - currentThreshold, progress }
}

export function calculatePoints(
  action: keyof typeof POINTS_RULES,
  difficulty: MicroCourseDifficulty = 1,
  streak: number = 0
): number {
  const base = POINTS_RULES[action] || 0
  const multiplier = DIFFICULTY_MULTIPLIER[difficulty] || 1
  const streakBonus = streak > 1 ? Math.min(streak - 1, 7) * POINTS_RULES.streak_bonus : 0
  return Math.round(base * multiplier) + streakBonus
}

export function getBadgeById(id: BadgeId): Badge | undefined {
  return ALL_BADGES.find(b => b.id === id)
}

export function checkNewBadges(gamification: UserGamification): BadgeId[] {
  const newBadges: BadgeId[] = []
  for (const badge of ALL_BADGES) {
    if (gamification.badges.includes(badge.id)) continue
    const earned = evaluateBadgeCondition(badge, gamification)
    if (earned) newBadges.push(badge.id)
  }
  return newBadges
}

function evaluateBadgeCondition(badge: Badge, g: UserGamification): boolean {
  switch (badge.id) {
    case 'learner_10': return g.totalCoursesCompleted >= 10
    case 'perfect_5': return g.totalPerfectScores >= 5
    case 'streak_7': return g.streak >= 7
    case 'practice_expert': return g.totalSimulations >= 10
    case 'top_scorer': return false // Requires external avg score
    case 'fast_learner': return false // Requires daily tracking
    default: return false
  }
}

export function formatPoints(points: number): string {
  if (points >= 10000) return (points / 10000).toFixed(1) + '万'
  if (points >= 1000) return (points / 1000).toFixed(1) + 'k'
  return String(points)
}

export function getLevelTitle(level: number): string {
  const titles = [
    '初学者', '学习者', '探索者', '实践者', '熟练者',
    '专家', '大师', '宗师', '传奇', '传说',
    '神话', '永恒', '至尊', '无双', '天命',
    '星耀', '王者', '超凡', '绝世', '巅峰'
  ]
  return titles[Math.min(level - 1, titles.length - 1)] || '初学者'
}

export function getDifficultyLabel(d: number): string {
  const map: Record<number, string> = { 1: '初级', 2: '中级', 3: '高级', 4: '专家' }
  return map[d] || '未知'
}

export function getCategoryLabel(c: string): string {
  const map: Record<string, string> = {
    product: '产品知识',
    sales: '销售技巧',
    service: '客户服务',
    compliance: '合规培训',
    custom: '自定义'
  }
  return map[c] || c
}

export function getCategoryColor(c: string): string {
  const map: Record<string, string> = {
    product: '#409eff',
    sales: '#67c23a',
    service: '#e6a23c',
    compliance: '#f56c6c',
    custom: '#909399'
  }
  return map[c] || '#909399'
}
