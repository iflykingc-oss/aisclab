import { callFunction } from "@/utils/cloudbase";

export interface ModelConfigItem {
  id: string;
  modelCode: string;
  modelName: string;
  provider: string;
  modelType: string;
  apiKey: string;
  endpoint: string;
  maxTokens: number;
  temperature: number;
  status: "enabled" | "disabled";
  isGlobal: boolean;
  tenantIds: string[];
  remark: string;
  createdAt: string;
  updatedAt: string;
}

export interface ModelConfigQuery {
  modelName?: string;
  provider?: string;
  modelType?: string;
  status?: string;
  skip?: number;
  limit?: number;
}

/** 获取模型配置列表（管理员） */
export async function getModelConfigList(params?: ModelConfigQuery) {
  return callFunction("product-service", {
    action: "getModelConfigList",
    data: params
  });
}

/** 获取当前租户可用模型列表（租户视图） */
export async function getTenantModelList() {
  return callFunction("product-service", {
    action: "getTenantModelList"
  });
}

/** 获取单个模型配置 */
export async function getModelConfig(id?: string) {
  return callFunction("product-service", {
    action: "getModelConfig",
    data: { id }
  });
}

/** 创建模型配置（管理员） */
export async function createModelConfig(data: Partial<ModelConfigItem>) {
  return callFunction("product-service", {
    action: "createModelConfig",
    data
  });
}

/** 更新模型配置（管理员） */
export async function updateModelConfig(data: Partial<ModelConfigItem>) {
  return callFunction("product-service", {
    action: "updateModelConfig",
    data
  });
}

/** 删除模型配置（管理员） */
export async function deleteModelConfig(id: string) {
  return callFunction("product-service", {
    action: "deleteModelConfig",
    data: { id }
  });
}

/** 测试模型连接 */
export async function testModelConnection(data: {
  provider: string;
  apiKey: string;
  endpoint?: string;
  modelCode?: string;
}) {
  return callFunction("ai-service", {
    action: "testModelConnection",
    data
  });
}

/** 切换模型启用/禁用状态（管理员） */
export async function toggleModelStatus(id: string, status: "enabled" | "disabled") {
  return callFunction("product-service", {
    action: "toggleModelStatus",
    data: { id, status }
  });
}
