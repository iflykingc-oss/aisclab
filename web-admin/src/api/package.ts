import { callFunction } from "@/utils/cloudbase";

export interface PackageItem {
  _id: string;
  name: string;
  monthly_price: number;
  yearly_price: number;
  ai_quota: number;
  max_members: number;
  features: string[];
  description: string;
  sort_order: number;
  status: "enabled" | "disabled";
  createdAt: string;
  updatedAt: string;
}

export async function getPackageList(params?: { page?: number; pageSize?: number }) {
  return callFunction("product-service", {
    action: "getPackageList",
    data: params || {}
  });
}

export async function createPackage(data: Partial<PackageItem>) {
  return callFunction("product-service", {
    action: "createPackage",
    data
  });
}

export async function updatePackage(data: Partial<PackageItem>) {
  return callFunction("product-service", {
    action: "updatePackage",
    data
  });
}

export async function deletePackage(id: string) {
  return callFunction("product-service", {
    action: "deletePackage",
    data: { id }
  });
}

export async function togglePackageStatus(
  id: string,
  status: "enabled" | "disabled"
) {
  return callFunction("product-service", {
    action: "togglePackageStatus",
    data: { id, status }
  });
}
