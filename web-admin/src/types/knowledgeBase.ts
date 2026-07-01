// ============================================================
// AI Knowledge Base & Coach System — TypeScript Interfaces
// Maps to CloudBase collections: sys_*, kb_*
// ============================================================

// ─── SaaS Core: Tenant & Permissions ───────────────────────

export interface SysTenantConfig {
  _id: string
  shopId: string
  ai_enabled: boolean
  kb_enabled: boolean
  tutor_enabled: boolean
  token_quota: number
  token_used: number
  createdAt: number
  updatedAt: number
}

export interface SysPermission {
  _id: string
  roleId: string
  permissions: KbPermission[]
  createdAt: number
  updatedAt: number
}

export type KbPermission =
  | 'kb:upload'
  | 'kb:ai_parse'
  | 'kb:tutor'
  | 'kb:coach'
  | 'kb:course_view'
  | 'kb:quiz'

// ─── Knowledge Base: Documents ─────────────────────────────

export type ParseStatus = 'pending' | 'processing' | 'success' | 'failed'

export interface KbDocument {
  _id: string
  docId: string
  shopId: string
  userId: string
  fileName: string
  fileType: 'pdf' | 'docx' | 'pptx' | 'txt' | 'md'
  fileSize: number
  fileUrl: string
  parseStatus: ParseStatus
  textContent: string
  errorMessage?: string
  createdAt: number
  updatedAt: number
}

// ─── Knowledge Base: Courses ───────────────────────────────

export interface KbCourse {
  _id: string
  courseId: string
  docId: string
  shopId: string
  title: string
  summary: string
  structure: CourseStructureNode
  totalChapters: number
  totalKnowledgePoints: number
  totalQuizzes: number
  createdAt: number
  updatedAt: number
}

export interface CourseStructureNode {
  title: string
  children?: CourseStructureNode[]
}

// ─── Knowledge Base: Chapters ──────────────────────────────

export interface KbChapter {
  _id: string
  chapterId: string
  courseId: string
  title: string
  summary: string
  order: number
  createdAt: number
}

// ─── Knowledge Base: Knowledge Points (Core Cards) ────────

export interface KbKnowledgePoint {
  _id: string
  kpId: string
  chapterId: string
  courseId: string
  title: string
  summary: string
  content: string
  sourceRef: string
  vectorEmbedding?: number[]
  createdAt: number
}

// ─── Knowledge Base: Quizzes ──────────────────────────────

export type QuizType = 'single' | 'boolean'

export interface KbQuiz {
  _id: string
  quizId: string
  kpId: string
  chapterId: string
  courseId: string
  type: QuizType
  question: string
  options: QuizOption[]
  answer: string
  explanation: string
  createdAt: number
}

export interface QuizOption {
  label: string
  value: string
}

// ─── Knowledge Base: Study Records ────────────────────────

export interface KbStudyRecord {
  _id: string
  recordId: string
  userId: string
  courseId: string
  shopId: string
  progress: number
  score: number
  totalQuizzes: number
  correctQuizzes: number
  mistakes: StudyMistake[]
  lastStudyAt: number
  createdAt: number
  updatedAt: number
}

export interface StudyMistake {
  quizId: string
  question: string
  userAnswer: string
  correctAnswer: string
  explanation?: string
  timestamp: number
}

// ─── AI Coach: One-Sentence Generator ─────────────────────

export interface CoachScenario {
  _id: string
  scenarioId: string
  shopId: string
  name: string
  roleName: string
  rolePersona: string
  difficulty: 'easy' | 'medium' | 'hard'
  kpIds: string[]
  coachingGoal: string
  scoringCriteria: ScoringCriterion[]
  category?: string
  createdAt: number
}

export interface ScoringCriterion {
  key: string
  label: string
  weight: number
  description: string
}

// ─── AI Tutor Chat ────────────────────────────────────────

export interface TutorSession {
  _id: string
  sessionId: string
  userId: string
  scenarioId: string
  shopId: string
  status: 'active' | 'completed'
  messages: TutorMessage[]
  score?: TutorScore
  startedAt: number
  endedAt?: number
}

export interface TutorMessage {
  role: 'user' | 'assistant' | 'system'
  content: string
  timestamp: number
}

export interface TutorScore {
  total: number
  breakdown: Record<string, number>
  feedback: string
  strengths: string[]
  improvements: string[]
}

// ─── API Request / Response Types ─────────────────────────

export interface DocListParams {
  shopId?: string
  fileType?: string
  parseStatus?: ParseStatus
  pageNum?: number
  pageSize?: number
}

export interface DocListResult {
  list: KbDocument[]
  total: number
}

export interface CourseGenerateResult {
  courseId: string
  title: string
  totalChapters: number
  totalKnowledgePoints: number
  totalQuizzes: number
}

export interface TutorChatRequest {
  sessionId: string
  message: string
  scenarioId: string
}

export interface TutorChatResponse {
  reply: string
  score?: Partial<TutorScore>
}

export interface CoachGenerateRequest {
  kpIds?: string[]
  scenarioName?: string
  difficulty?: 'easy' | 'medium' | 'hard'
}

export interface CoachGenerateResponse {
  scenarioId: string
  name: string
  roleName: string
  rolePersona: string
  coachingGoal: string
  scoringCriteria: ScoringCriterion[]
  difficulty?: 'easy' | 'medium' | 'hard'
}

export interface QuizSubmitRequest {
  courseId: string
  answers: Array<{ quizId: string; answer: string }>
}

export interface QuizSubmitResult {
  score: number
  correct: number
  total: number
  mistakes: Array<{
    quizId: string
    question: string
    userAnswer: string
    correctAnswer: string
    explanation: string
  }>
}

// ─── Deep Knowledge Base: Knowledge Graph ───────────────────

export interface KnowledgeGraphNode {
  id: string
  kpId: string
  title: string
  description: string
  difficulty: 1 | 2 | 3 | 4 | 5
  tags: string[]
  chapterId: string
  courseId: string
  masteryLevel: number
  category?: string
}

export interface KnowledgeGraphEdge {
  source: string
  target: string
  relation: 'prerequisite' | 'related' | 'contains' | 'extends'
  strength: number
}

export interface KnowledgeGraph {
  _id?: string
  graphId: string
  docId: string
  courseId: string
  shopId: string
  nodes: KnowledgeGraphNode[]
  edges: KnowledgeGraphEdge[]
  createdAt: number
  updatedAt: number
}

export interface GraphNodeECharts {
  id: string
  name: string
  symbolSize: number
  category: number
  value: number
  itemStyle?: Record<string, any>
  label?: Record<string, any>
}

export interface GraphEdgeECharts {
  source: string
  target: string
  value: number
  lineStyle?: Record<string, any>
}

export interface GraphEChartsData {
  nodes: GraphNodeECharts[]
  edges: GraphEdgeECharts[]
  categories: Array<{ name: string }>
}

// ─── Deep Knowledge Base: Learning Path ─────────────────────

export type LearningStepStatus = 'pending' | 'in_progress' | 'completed' | 'skipped'

export interface LearningStep {
  pointId: string
  title: string
  chapterTitle: string
  difficulty: number
  status: LearningStepStatus
  score?: number
  timeSpent?: number
  completedAt?: number
  order: number
}

export interface LearningPath {
  _id?: string
  pathId: string
  userId: string
  shopId: string
  courseId: string
  roleId: string
  targetCompetency: number
  currentCompetency: number
  currentSteps: LearningStep[]
  recommendedNext: string
  estimatedCompletion: number
  createdAt: number
  updatedAt: number
}

// ─── Deep Knowledge Base: Assessment ────────────────────────

export interface AssessmentDimensions {
  memory: number
  understanding: number
  application: number
  analysis: number
}

export interface KbAssessment {
  _id?: string
  assessId: string
  userId: string
  pointId: string
  shopId: string
  dimensions: AssessmentDimensions
  overallScore: number
  weakPoints: string[]
  feedback: string
  recommendations: string[]
  createdAt: number
}

export interface AssessmentReport {
  dimensions: AssessmentDimensions
  overallScore: number
  weakPoints: string[]
  feedback: string
  recommendations: string[]
  radarData: number[]
}

// ─── Micro Course System ──────────────────────────────────

export type MicroCourseCategory = 'product' | 'sales' | 'service' | 'compliance' | 'custom'
export type MicroCourseDifficulty = 1 | 2 | 3 | 4
export type MicroModuleType = 'video' | 'text' | 'quiz' | 'practice' | 'simulation'

export interface MicroCourseModule {
  type: MicroModuleType
  title: string
  content: string
  duration?: number
  quiz?: QuizQuestion[]
}

export interface QuizQuestion {
  question: string
  options: string[]
  answer: number
  explanation?: string
}

export interface MicroCourse {
  _id?: string
  courseId: string
  shopId: string
  title: string
  category: MicroCourseCategory
  difficulty: MicroCourseDifficulty
  estimatedMinutes: number
  objectives: string[]
  modules: MicroCourseModule[]
  prerequisites: string[]
  tags: string[]
  rating: number
  completionRate: number
  coverUrl?: string
  status: 'draft' | 'published' | 'archived'
  createdBy: string
  createdAt: number
  updatedAt: number
}

export interface CourseTemplate {
  _id?: string
  templateId: string
  name: string
  category: MicroCourseCategory
  difficulty: MicroCourseDifficulty
  description: string
  modules: Partial<MicroCourseModule>[]
  objectives: string[]
  tags: string[]
}

export interface LearningPathway {
  _id?: string
  pathwayId: string
  shopId: string
  title: string
  description: string
  courseIds: string[]
  prerequisites: string[]
  estimatedHours: number
  difficulty: MicroCourseDifficulty
  category: MicroCourseCategory
  createdAt: number
}

// ─── Gamification System ──────────────────────────────────

export type BadgeId =
  | 'learner_10'
  | 'perfect_5'
  | 'streak_7'
  | 'practice_expert'
  | 'knowledge_50'
  | 'course_creator'
  | 'top_scorer'
  | 'fast_learner'

export interface Badge {
  id: BadgeId
  name: string
  icon: string
  description: string
  condition: string
  points: number
}

export interface UserGamification {
  _id?: string
  userId: string
  shopId: string
  points: number
  badges: BadgeId[]
  streak: number
  lastActive: string
  level: number
  totalCoursesCompleted: number
  totalPerfectScores: number
  totalSimulations: number
  weeklyPoints: number
  monthlyPoints: number
  createdAt: number
  updatedAt: number
}

export interface LeaderboardEntry {
  userId: string
  username: string
  avatar?: string
  points: number
  badges: BadgeId[]
  level: number
  rank: number
}

export interface LeaderboardData {
  weekly: LeaderboardEntry[]
  monthly: LeaderboardEntry[]
  allTime: LeaderboardEntry[]
  myRank?: LeaderboardEntry
}

export interface PointsTransaction {
  _id?: string
  userId: string
  shopId: string
  amount: number
  reason: string
  refId?: string
  createdAt: number
}

// ─── Certification System ─────────────────────────────────

export type CertLevel = 'beginner' | 'intermediate' | 'advanced' | 'expert'
export type CertStatus = 'active' | 'expired' | 'revoked'

export interface CertificationDef {
  _id?: string
  certificationId: string
  name: string
  level: CertLevel
  category: string
  description: string
  icon?: string
  requirements: {
    courses: string[]
    minScore: number
    simulations: string[]
    minHours: number
    minBadges?: BadgeId[]
  }
  validityMonths: number
  template: string
  shopId: string
  createdAt: number
}

export interface UserCertification {
  _id?: string
  userId: string
  shopId: string
  certificationId: string
  certName?: string
  certLevel?: CertLevel
  awardedAt: number
  expiresAt: number
  status: CertStatus
  score?: number
  certificateUrl?: string
}

// ─── Enhanced Practice Scenario ───────────────────────────

export type ScenarioCategory = 'complaint' | 'negotiation' | 'presentation' | 'crisis'
export type AIPersonality = 'rational' | 'emotional' | 'hesitant' | 'decisive'
export type PracticeMode = 'free' | 'exam' | 'challenge'

export interface PracticeScenarioV2 {
  _id?: string
  scenarioId: string
  shopId: string
  title: string
  category: ScenarioCategory
  difficulty: 1 | 2 | 3 | 4 | 5
  aiRole: {
    persona: string
    personality: AIPersonality
    background: string
    goals: string[]
    objections: string[]
  }
  phases: Array<{
    name: string
    aiOpening: string
    expectedResponses: string[]
    scoringWeights: Record<string, number>
  }>
  evaluationCriteria: Record<string, number>
  mode: PracticeMode
  createdAt: number
}

export interface PracticeHint {
  type: 'suggestion' | 'emotion' | 'keypoint'
  content: string
  timestamp: number
}
