// ============================================================
// Smart Workflow Engine — TypeScript Interfaces
// Maps to CloudBase collections: kb_workflows, kb_distributions, kb_triggers, kb_workflow_logs
// ============================================================

// ─── Workflow Definition (Auto-Approval Rules) ──────────────

export type TriggerType = 'material_publish' | 'campaign_launch' | 'training_plan' | 'custom'
export type ConditionOperator = 'eq' | 'gt' | 'lt' | 'gte' | 'lte' | 'contains' | 'matches' | 'neq'
export type LogicOperator = 'AND' | 'OR'
export type ActionType = 'auto_approve' | 'manual_review' | 'escalate' | 'notify'
export type TimeoutAction = 'approve' | 'reject' | 'escalate'

export interface WorkflowCondition {
  field: string
  operator: ConditionOperator
  value: any
}

export interface WorkflowAction {
  type: ActionType
  assignee?: string
  timeout?: number
  onTimeout?: TimeoutAction
}

export interface WorkflowDefinition {
  _id?: string
  shopId: string
  name: string
  description?: string
  triggerType: TriggerType
  conditions: WorkflowCondition[]
  logic: LogicOperator
  actions: WorkflowAction[]
  enabled: boolean
  executionCount: number
  lastExecuted?: number
  createdAt: number
  updatedAt: number
}

// ─── Smart Distribution System ──────────────────────────────

export type EngagementLevel = 'high' | 'medium' | 'low'
export type DistributionFrequency = 'daily' | 'weekly' | 'monthly' | 'on_demand'

export interface TargetAudience {
  roles?: string[]
  competencyRange?: { min: number; max: number }
  engagementLevel?: EngagementLevel
  customCondition?: string
}

export interface ContentFilters {
  types?: string[]
  difficulty?: number
  tags?: string[]
  excludeLearned?: boolean
}

export interface TimeSlot {
  start: string
  end: string
}

export interface DistributionSchedule {
  frequency: DistributionFrequency
  timeSlot?: TimeSlot
  maxItems: number
}

export interface DistributionStrategy {
  _id?: string
  shopId: string
  name: string
  description?: string
  targetAudience: TargetAudience
  contentFilters: ContentFilters
  schedule: DistributionSchedule
  enabled: boolean
  lastDistributed?: number
  distributionCount: number
  createdAt: number
  updatedAt: number
}

// ─── Trigger Engine ─────────────────────────────────────────

export type EventType = 'user_action' | 'system_metric' | 'time_based' | 'custom'
export type TriggerActionType = 'send_notification' | 'assign_task' | 'update_status' | 'run_workflow' | 'call_api'

export interface TriggerConditionMetric {
  metric?: string
  operator?: string
  threshold?: number
  window?: string
  cronExpression?: never
  eventName?: never
}

export interface TriggerConditionCron {
  metric?: never
  operator?: never
  threshold?: never
  window?: never
  cronExpression?: string
  eventName?: never
}

export interface TriggerConditionEvent {
  metric?: never
  operator?: never
  threshold?: never
  window?: never
  cronExpression?: never
  eventName?: string
}

export type TriggerCondition = TriggerConditionMetric | TriggerConditionCron | TriggerConditionEvent

export interface TriggerAction {
  type: TriggerActionType
  params: Record<string, any>
}

export interface TriggerDefinition {
  _id?: string
  shopId: string
  name: string
  description?: string
  eventType: EventType
  condition: TriggerCondition
  actions: TriggerAction[]
  enabled: boolean
  executionCount: number
  lastExecuted?: number
  createdAt: number
  updatedAt: number
}

// ─── Workflow Execution Logs ────────────────────────────────

export type WorkflowLogStatus = 'success' | 'failed' | 'pending' | 'running'

export interface WorkflowLog {
  _id?: string
  workflowId: string
  workflowName?: string
  shopId: string
  triggerType: TriggerType | 'trigger' | 'distribution'
  triggeredAt: number
  completedAt?: number
  status: WorkflowLogStatus
  executionTime: number
  result?: Record<string, any>
  error?: string
  createdAt: number
}

// ─── API Request / Response Types ──────────────────────────

export interface WorkflowListParams {
  shopId?: string
  triggerType?: TriggerType
  enabled?: boolean
  page?: number
  pageSize?: number
}

export interface WorkflowListResult {
  items: WorkflowDefinition[]
  total: number
  page: number
  pageSize: number
}

export interface DistributionListParams {
  shopId?: string
  enabled?: boolean
  page?: number
  pageSize?: number
}

export interface DistributionListResult {
  items: DistributionStrategy[]
  total: number
  page: number
  pageSize: number
}

export interface TriggerListParams {
  shopId?: string
  eventType?: EventType
  enabled?: boolean
  page?: number
  pageSize?: number
}

export interface TriggerListResult {
  items: TriggerDefinition[]
  total: number
  page: number
  pageSize: number
}

export interface WorkflowLogParams {
  shopId?: string
  workflowId?: string
  status?: WorkflowLogStatus
  startDate?: number
  endDate?: number
  page?: number
  pageSize?: number
}

export interface WorkflowLogResult {
  items: WorkflowLog[]
  total: number
  page: number
  pageSize: number
}

export interface WorkflowStats {
  totalWorkflows: number
  activeWorkflows: number
  totalExecutions: number
  successRate: number
  avgExecutionTime: number
  recentLogs: WorkflowLog[]
  executionsByDay: Array<{ date: string; success: number; failed: number }>
  topWorkflows: Array<{ id: string; name: string; executions: number; successRate: number }>
}
