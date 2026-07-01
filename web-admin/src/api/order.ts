import { callFunction } from "@/utils/cloudbase";

// ===== Types =====

export interface OrderListParams {
  status?: string;
  platform?: string;
  keyword?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  pageSize?: number;
}

export interface SyncOrdersParams {
  platforms: string[];
  range?: string;
}

export interface PlatformConfigData {
  platform: string;
  appKey: string;
  appSecret: string;
  accessToken: string;
  sessionKey?: string;
  shopName?: string;
  enabled: boolean;
}

export interface OrderAnalyticsParams {
  dateRange?: string;
  platform?: string;
}

// ===== API Functions =====

/** 获取订单列表 */
export async function getOrderList(params: OrderListParams) {
  return callFunction("order-service", {
    action: "getOrderList",
    data: params
  });
}

/** 同步订单 */
export async function syncOrders(params: SyncOrdersParams) {
  return callFunction("order-service", {
    action: "syncOrders",
    data: params
  });
}

/** 获取平台配置 */
export async function getPlatformConfig() {
  return callFunction("order-service", {
    action: "getPlatformConfig",
    data: {}
  });
}

/** 保存平台配置 */
export async function savePlatformConfig(params: PlatformConfigData) {
  return callFunction("order-service", {
    action: "savePlatformConfig",
    data: params
  });
}

/** 获取订单分析数据 */
export async function getOrderAnalytics(params?: OrderAnalyticsParams) {
  return callFunction("order-service", {
    action: "getOrderAnalytics",
    data: params || {}
  });
}
