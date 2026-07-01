import { callFunction } from "@/utils/cloudbase";

export interface QuotaRow {
  id: number;
  name: string;
  copywritingUsed: number;
  copywritingTotal: number;
  posterUsed: number;
  posterTotal: number;
  status: "active" | "banned";
}

export interface QuotaListParams {
  name?: string;
  status?: string;
  page?: number;
  pageSize?: number;
}

export interface AdjustQuotaData {
  id: number;
  copywritingTotal: number;
  posterTotal: number;
}

export interface QuotaConfig {
  daily_limit: number;
  monthly_limit: number;
  image_recognition_limit: number;
  copywriting_limit: number;
}

export interface QuotaOverviewRow {
  user_id: string;
  username: string;
  role: string;
  shop_id: string;
  quota_config: QuotaConfig;
  daily_used: {
    calls: number;
    image_recognition: number;
    copywriting: number;
  };
  monthly_used: {
    calls: number;
    image_recognition: number;
    copywriting: number;
  };
}

export interface QuotaLogRow {
  _id: string;
  user_id: string;
  username?: string;
  shop_id: string;
  quota_type: string;
  amount: number;
  period: string;
  type?: string;
  used_calls?: number;
  used_image_recognition?: number;
  used_copywriting?: number;
  created_at: number;
  updated_at?: number;
}

// Legacy APIs (product-service based)
export async function getQuotaList(params: QuotaListParams): Promise<{ list: QuotaRow[]; total: number }> {
  return callFunction("product-service", { action: "getQuotaList", ...params });
}

export async function adjustQuota(data: AdjustQuotaData): Promise<void> {
  return callFunction("product-service", { action: "adjustQuota", ...data });
}

export async function getUserList(params?: any) {
  return callFunction("product-service", { action: "getUserList", data: params || {} });
}

export async function getPlanList(params?: any) {
  return callFunction("product-service", { action: "getPlanList", data: params || {} });
}

export async function adjustUserQuota(data: any) {
  return callFunction("product-service", { action: "adjustUserQuota", data });
}

export async function applyPlanToUser(data: any) {
  return callFunction("product-service", { action: "applyPlanToUser", data });
}

// New quota-service APIs
export async function getQuotaOverview(params: {
  page?: number;
  pageSize?: number;
  keyword?: string;
  shop_id?: string;
}) {
  return callFunction("quota-service", {
    action: "getQuotaOverview",
    data: params
  });
}

export async function getQuotaLogs(params: {
  user_id?: string;
  type?: string;
  page?: number;
  pageSize?: number;
  start_date?: string;
  end_date?: string;
}) {
  return callFunction("quota-service", {
    action: "getQuotaLogs",
    data: params
  });
}

export async function adjustQuotaLimit(data: {
  user_id: string;
  quota_config: QuotaConfig;
}) {
  return callFunction("quota-service", {
    action: "adjustQuotaLimit",
    data
  });
}

export async function resetQuota(data: {
  user_id: string;
  type?: string;
}) {
  return callFunction("quota-service", {
    action: "resetQuota",
    data
  });
}

export async function getMyQuota() {
  return callFunction("quota-service", {
    action: "getMyQuota"
  });
}
