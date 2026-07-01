import { callFunction } from "@/utils/cloudbase";

export interface PendingOrder {
  id: string;
  shopId: string;
  shopName: string;
  itemCount: number;
  status: "pending" | "processing" | "completed" | "rejected";
  createTime: string;
  source: string; // "mini_program_batch"
  remark?: string;
}

export interface OrderListParams {
  status?: string;
  shopId?: string;
  page?: number;
  pageSize?: number;
}

export interface OrderProcessData {
  orderId: string;
  action: "approve" | "reject" | "process";
  remark?: string;
}

/** 获取待入库单列表 */
export async function getPendingOrders(params: OrderListParams) {
  return callFunction("product-service", {
    action: "getPendingOrders",
    data: params
  });
}

/** 处理入库单（审批/拒绝/处理中） */
export async function processOrder(data: OrderProcessData) {
  return callFunction("product-service", {
    action: "processOrder",
    data
  });
}

/** 批量导入入库单 */
export async function batchImportOrders(data: { orders: PendingOrder[] }) {
  return callFunction("product-service", {
    action: "batchImportOrders",
    data
  });
}
