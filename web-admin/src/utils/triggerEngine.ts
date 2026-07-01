/**
 * Trigger Engine
 * Evaluates trigger conditions and dispatches actions.
 */
import type {
  TriggerDefinition,
  TriggerCondition,
  TriggerAction,
  WorkflowLog
} from "@/types/workflow"

/** Metric definitions for condition evaluation */
export interface MetricSnapshot {
  consecutive_failures?: number
  material_usage?: number
  customer_satisfaction?: number
  training_completion_rate?: number
  ai_practice_engagement?: number
  active_users?: number
  content_count?: number
  [key: string]: number | undefined
}

/** Result of evaluating a trigger */
export interface TriggerEvaluation {
  matched: boolean
  triggerId: string
  triggerName: string
  reason: string
}

/** Result of executing trigger actions */
export interface TriggerExecutionResult {
  triggerId: string
  triggerName: string
  actions: Array<{
    type: string
    success: boolean
    result?: any
    error?: string
  }>
  totalTime: number
}

/**
 * Evaluate whether a trigger's condition is met
 */
export function evaluateTriggerCondition(
  condition: TriggerCondition,
  metrics: MetricSnapshot
): { matched: boolean; reason: string } {
  // Cron-based triggers always match on schedule
  if (condition.cronExpression) {
    return { matched: true, reason: `Cron scheduled: ${condition.cronExpression}` }
  }
  // Event-based triggers
  if (condition.eventName) {
    return { matched: true, reason: `Event fired: ${condition.eventName}` }
  }
  // Metric-based triggers
  if (condition.metric && condition.operator && condition.threshold !== undefined) {
    const currentValue = metrics[condition.metric] ?? 0
    const matched = compareValues(currentValue, condition.operator, condition.threshold)
    return {
      matched,
      reason: matched
        ? `${condition.metric} ${condition.operator} ${condition.threshold} (current: ${currentValue})`
        : `${condition.metric} = ${currentValue}, not ${condition.operator} ${condition.threshold}`
    }
  }
  return { matched: false, reason: "Invalid condition" }
}

function compareValues(current: number, operator: string, threshold: number): boolean {
  switch (operator) {
    case "eq": return current === threshold
    case "neq": return current !== threshold
    case "gt": return current > threshold
    case "lt": return current < threshold
    case "gte": return current >= threshold
    case "lte": return current <= threshold
    default: return false
  }
}

/**
 * Evaluate all triggers against current metrics
 */
export function evaluateTriggers(
  triggers: TriggerDefinition[],
  metrics: MetricSnapshot
): TriggerEvaluation[] {
  return triggers
    .filter(t => t.enabled)
    .map(trigger => {
      const { matched, reason } = evaluateTriggerCondition(trigger.condition, metrics)
      return {
        matched,
        triggerId: trigger._id || "",
        triggerName: trigger.name,
        reason
      }
    })
}

/**
 * Build a mock execution result for trigger actions
 * In production, each action would call the appropriate service
 */
export function buildActionPreview(action: TriggerAction): string {
  switch (action.type) {
    case "send_notification":
      return `发送通知给 ${action.params.recipient || "用户"}: ${action.params.template || "默认模板"}`
    case "assign_task":
      return `分配任务: ${action.params.taskType || "待办"}`
    case "update_status":
      return `更新状态为: ${action.params.status || "已处理"}`
    case "run_workflow":
      return `执行工作流: ${action.params.workflowId || "未指定"}`
    case "call_api":
      return `调用接口: ${action.params.endpoint || "未指定"}`
    default:
      return `执行: ${action.type}`
  }
}

/**
 * Format a cron expression to human-readable text
 */
export function formatCronExpression(cron: string): string {
  if (!cron) return "未设置"
  const parts = cron.split(" ")
  if (parts.length < 5) return cron
  const [min, hour, dom, mon, dow] = parts
  const dayNames: Record<string, string> = {
    "0": "周日", "1": "周一", "2": "周二", "3": "周三",
    "4": "周四", "5": "周五", "6": "周六", "7": "周日",
    "*": "每天"
  }
  if (dow !== "*") {
    return `${dayNames[dow] || dow} ${hour}:${min.padStart(2, "0")}`
  }
  if (dom !== "*") {
    return `每月${dom}日 ${hour}:${min.padStart(2, "0")}`
  }
  return `${hour}:${min.padStart(2, "0")}`
}

/**
 * Common trigger presets for quick creation
 */
export const TRIGGER_PRESETS: Array<{
  name: string
  description: string
  eventType: TriggerDefinition["eventType"]
  condition: TriggerCondition
  actions: TriggerAction[]
}> = [
  {
    name: "连续未通过自动辅导",
    description: "员工连续3次未通过考核时，自动安排辅导",
    eventType: "user_action",
    condition: { metric: "consecutive_failures", operator: "gte", threshold: 3 },
    actions: [
      { type: "assign_task", params: { taskType: "remedial_training" } },
      { type: "send_notification", params: { recipient: "manager", template: "remedial_alert" } }
    ]
  },
  {
    name: "素材使用量扩容",
    description: "素材使用量达到阈值时自动扩容",
    eventType: "system_metric",
    condition: { metric: "material_usage", operator: "gte", threshold: 90 },
    actions: [
      { type: "call_api", params: { endpoint: "auto_expand" } },
      { type: "send_notification", params: { recipient: "admin", template: "capacity_alert" } }
    ]
  },
  {
    name: "满意度改进培训",
    description: "客户满意度低于阈值时触发改进培训",
    eventType: "system_metric",
    condition: { metric: "customer_satisfaction", operator: "lt", threshold: 70 },
    actions: [
      { type: "assign_task", params: { taskType: "service_improvement" } },
      { type: "send_notification", params: { recipient: "team", template: "satisfaction_alert" } }
    ]
  },
  {
    name: "每周学习计划",
    description: "每周一9:00自动生成本周学习计划",
    eventType: "time_based",
    condition: { cronExpression: "0 9 * * 1" },
    actions: [
      { type: "run_workflow", params: { workflowType: "weekly_plan" } }
    ]
  },
  {
    name: "每日未完成提醒",
    description: "每天18:00发送未完成学习提醒",
    eventType: "time_based",
    condition: { cronExpression: "0 18 * * *" },
    actions: [
      { type: "send_notification", params: { recipient: "incomplete_learners", template: "daily_reminder" } }
    ]
  }
]
