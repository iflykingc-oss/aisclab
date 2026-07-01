import { callFunction } from "@/utils/cloudbase";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface PromptTemplate {
  tone: string;
  content: string;
}

export interface IndustryPrompt {
  _id?: string;
  industry: string;
  category: string;
  subType: string;
  templates: PromptTemplate[];
  isPreset: boolean;
  createdAt?: number;
  updatedAt?: number;
}

export interface CustomPrompt {
  _id?: string;
  name: string;
  content: string;
  tags: string[];
  industry: string;
  tone: string;
  ownerId?: string;
  tenantId?: string;
  createdAt?: number;
  updatedAt?: number;
}

export interface TenantAccess {
  _id?: string;
  tenantId: string;
  industries: string[];
  quota: number;
  updatedAt?: number;
}

// ─── API Functions ────────────────────────────────────────────────────────────

export async function getIndustryPrompts(params?: { industry?: string }) {
  return callFunction("product-service", {
    action: "getIndustryPrompts",
    data: params
  });
}

export async function updateIndustryPrompts(data: {
  industry: string;
  category?: string;
  subType: string;
  templates: PromptTemplate[];
  promptId?: string;
}) {
  return callFunction("product-service", {
    action: "updateIndustryPrompts",
    data
  });
}

export async function getAllowedIndustries(tenantId?: string) {
  return callFunction("product-service", {
    action: "getAllowedIndustries",
    data: { tenantId }
  });
}

export async function setAllowedIndustries(
  tenantId: string,
  industries: string[]
) {
  return callFunction("product-service", {
    action: "setAllowedIndustries",
    data: { tenantId, industries }
  });
}

export async function createCustomPrompt(
  data: Omit<CustomPrompt, "_id" | "ownerId" | "tenantId" | "createdAt" | "updatedAt">
) {
  return callFunction("product-service", {
    action: "createCustomPrompt",
    data
  });
}

export async function updateCustomPrompt(data: {
  id: string;
  changes: Partial<CustomPrompt>;
}) {
  return callFunction("product-service", {
    action: "updateCustomPrompt",
    data
  });
}

export async function deleteCustomPrompt(id: string) {
  return callFunction("product-service", {
    action: "deleteCustomPrompt",
    data: { id }
  });
}
