import { callFunction } from "@/utils/cloudbase"

// ─── Workflow CRUD ──────────────────────────────────────────

export function getWorkflows(params: any) {
  return callFunction("workflow-service", { action: "getWorkflows", data: params })
}

export function createWorkflow(data: any) {
  return callFunction("workflow-service", { action: "createWorkflow", data })
}

export function updateWorkflow(data: any) {
  return callFunction("workflow-service", { action: "updateWorkflow", data })
}

export function deleteWorkflow(data: { id: string }) {
  return callFunction("workflow-service", { action: "deleteWorkflow", data })
}

export function toggleWorkflow(data: { id: string; enabled: boolean }) {
  return callFunction("workflow-service", { action: "toggleWorkflow", data })
}

export function testWorkflow(data: { id: string; testData?: any }) {
  return callFunction("workflow-service", { action: "testWorkflow", data })
}

// ─── Distribution CRUD ─────────────────────────────────────

export function getDistributions(params: any) {
  return callFunction("workflow-service", { action: "getDistributions", data: params })
}

export function createDistribution(data: any) {
  return callFunction("workflow-service", { action: "createDistribution", data })
}

export function updateDistribution(data: any) {
  return callFunction("workflow-service", { action: "updateDistribution", data })
}

export function deleteDistribution(data: { id: string }) {
  return callFunction("workflow-service", { action: "deleteDistribution", data })
}

export function toggleDistribution(data: { id: string; enabled: boolean }) {
  return callFunction("workflow-service", { action: "toggleDistribution", data })
}

export function executeDistribution(data: { id: string }) {
  return callFunction("workflow-service", { action: "executeDistribution", data })
}

// ─── Trigger CRUD ───────────────────────────────────────────

export function getTriggers(params: any) {
  return callFunction("workflow-service", { action: "getTriggers", data: params })
}

export function createTrigger(data: any) {
  return callFunction("workflow-service", { action: "createTrigger", data })
}

export function updateTrigger(data: any) {
  return callFunction("workflow-service", { action: "updateTrigger", data })
}

export function deleteTrigger(data: { id: string }) {
  return callFunction("workflow-service", { action: "deleteTrigger", data })
}

export function toggleTrigger(data: { id: string; enabled: boolean }) {
  return callFunction("workflow-service", { action: "toggleTrigger", data })
}

export function fireTrigger(data: { id: string; context?: any }) {
  return callFunction("workflow-service", { action: "fireTrigger", data })
}

// ─── Logs & Stats ───────────────────────────────────────────

export function getWorkflowLogs(params: any) {
  return callFunction("workflow-service", { action: "getWorkflowLogs", data: params })
}

export function getWorkflowStats(params: any) {
  return callFunction("workflow-service", { action: "getWorkflowStats", data: params })
}

export function retryWorkflowLog(data: { logId: string }) {
  return callFunction("workflow-service", { action: "retryWorkflowLog", data })
}
