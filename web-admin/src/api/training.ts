import { callFunction } from "@/utils/cloudbase"
export function getTrainingGuide(role: string) { return callFunction("ai-service", { action: "getTrainingGuide", data: { role } }) }
export function generateGuide(params: any) { return callFunction("ai-service", { action: "generateTrainingGuide", data: params }) }
