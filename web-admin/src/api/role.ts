import { callFunction } from "@/utils/cloudbase";

export interface RolePermission {
  modules: Record<string, {
    actions: string[];
    fields?: string[];
  }>;
}

export interface RoleItem {
  _id?: string;
  name: string;
  description?: string;
  permissions: RolePermission;
  dataScope: "all" | "self" | "shops";
  shopIds?: string[];
  isBuiltIn?: boolean;
  createdAt?: number;
  updatedAt?: number;
}

export async function getRoleList() {
  return callFunction("product-service", {
    action: "getRoleList"
  });
}

export async function createRole(data: Omit<RoleItem, "_id" | "createdAt" | "updatedAt">) {
  return callFunction("product-service", {
    action: "createRole",
    data
  });
}

export async function updateRole(data: { id: string; changes: Partial<RoleItem> }) {
  return callFunction("product-service", {
    action: "updateRole",
    data
  });
}

export async function deleteRole(data: { id: string }) {
  return callFunction("product-service", {
    action: "deleteRole",
    data
  });
}

export async function getRolePermissions(roleName: string) {
  return callFunction("product-service", {
    action: "getRolePermissions",
    data: { roleName }
  });
}
