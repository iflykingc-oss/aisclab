/**
 * RBAC 2.0 权限工具
 * 统一路由权限、按钮权限、数据权限管理
 */

import { storageLocal } from "@pureadmin/utils";
import { userKey, type DataInfo } from "@/utils/auth";

// ── 角色定义 ──

export type Role = "admin" | "boss" | "shop_admin" | "employee";

/**角色继承关系（boss继承所有角色权限） */
export const ROLE_HIERARCHY: Record<Role, Role[]> = {
  boss: ["boss", "admin", "shop_admin", "employee"],
  admin: ["admin", "shop_admin", "employee"],
  shop_admin: ["shop_admin", "employee"],
  employee: ["employee"]
};

// ── 权限字符串定义 ──

/**模块权限枚举 */
export const PERMISSIONS = {
  // 素材模块
  MATERIAL_VIEW: "material:view",
  MATERIAL_ADD: "material:add",
  MATERIAL_EDIT: "material:edit",
  MATERIAL_DELETE: "material:delete",
  MATERIAL_BATCH: "material:batch",
  MATERIAL_EXPORT: "material:export",

  // AI模块
  AI_VIEW: "ai:view",
  AI_USE: "ai:use",
  AI_GENERATE: "ai:generate",
  AI_CONFIG: "ai:config",

  // 订单模块
  ORDER_VIEW: "order:view",
  ORDER_EDIT: "order:edit",

  // 系统模块
  SYSTEM_VIEW: "system:view",
  SYSTEM_MANAGE: "system:manage",

  // 用户模块
  USER_VIEW: "user:view",
  USER_MANAGE: "user:manage",

  // 审计模块
  AUDIT_VIEW: "audit:view",
  AUDIT_MANAGE: "audit:manage"
} as const;

/**角色默认权限映射 */
export const ROLE_PERMISSIONS: Record<Role, string[]> = {
  admin: ["*:*:*"],
  boss: [
    PERMISSIONS.MATERIAL_VIEW, PERMISSIONS.MATERIAL_ADD,
    PERMISSIONS.MATERIAL_EDIT, PERMISSIONS.MATERIAL_DELETE,
    PERMISSIONS.MATERIAL_BATCH, PERMISSIONS.MATERIAL_EXPORT,
    PERMISSIONS.AI_VIEW, PERMISSIONS.AI_USE, PERMISSIONS.AI_GENERATE,
    PERMISSIONS.ORDER_VIEW, PERMISSIONS.ORDER_EDIT,
    PERMISSIONS.USER_VIEW, PERMISSIONS.USER_MANAGE,
    PERMISSIONS.SYSTEM_VIEW
  ],
  shop_admin: [
    PERMISSIONS.MATERIAL_VIEW, PERMISSIONS.MATERIAL_ADD,
    PERMISSIONS.MATERIAL_EDIT, PERMISSIONS.MATERIAL_DELETE,
    PERMISSIONS.MATERIAL_BATCH, PERMISSIONS.MATERIAL_EXPORT,
    PERMISSIONS.AI_VIEW, PERMISSIONS.AI_USE, PERMISSIONS.AI_GENERATE,
    PERMISSIONS.ORDER_VIEW, PERMISSIONS.ORDER_EDIT
  ],
  employee: [
    PERMISSIONS.MATERIAL_VIEW, PERMISSIONS.MATERIAL_ADD,
    PERMISSIONS.AI_VIEW, PERMISSIONS.AI_USE, PERMISSIONS.AI_GENERATE,
    PERMISSIONS.ORDER_VIEW
  ]
};

// ── 权限检查函数 ──

/**
 * 获取当前用户信息
 */
export function getCurrentUser(): DataInfo<number> | null {
  return storageLocal().getItem<DataInfo<number>>(userKey);
}

/**
 * 获取当前用户角色列表
 */
export function getCurrentRoles(): string[] {
  const user = getCurrentUser();
  return user?.roles ?? [];
}

/**
 * 获取当前用户权限列表
 */
export function getCurrentPermissions(): string[] {
  const user = getCurrentUser();
  return user?.permissions ?? [];
}

/**
 * 判断是否为超级管理员
 */
export function isSuperAdmin(): boolean {
  const perms = getCurrentPermissions();
  return perms.includes("*:*:*");
}

/**
 * 路由权限检查
 * @param requiredRoles 路由要求的角色列表
 * @returns 是否有权限访问
 */
export function hasRoutePermission(requiredRoles?: string[]): boolean {
  if (!requiredRoles || requiredRoles.length === 0) return true;
  if (isSuperAdmin()) return true;

  const currentRoles = getCurrentRoles();
  return requiredRoles.some(role => currentRoles.includes(role));
}

/**
 * 按钮权限检查
 * @param permission 需要的权限字符串，如 "material:add"
 * @param permissions 用户权限列表（可选，默认从localStorage获取）
 * @returns 是否有权限
 */
export function hasButtonPermission(
  permission: string | string[],
  permissions?: string[]
): boolean {
  const perms = permissions ?? getCurrentPermissions();
  if (!perms || perms.length === 0) return false;

  // 超级权限
  if (perms.includes("*:*:*")) return true;

  if (typeof permission === "string") {
    return perms.includes(permission);
  }

  // 数组形式：需要全部满足
  return permission.every(p => perms.includes(p));
}

/**
 * 按钮权限检查（任一满足即可）
 */
export function hasAnyPermission(
  permissions: string[],
  userPermissions?: string[]
): boolean {
  const perms = userPermissions ?? getCurrentPermissions();
  if (!perms || perms.length === 0) return false;
  if (perms.includes("*:*:*")) return true;

  return permissions.some(p => perms.includes(p));
}

/**
 * 数据权限过滤 - 根据店铺ID过滤数据
 * 员工只能看到自己店铺的数据
 * @param data 数据数组
 * @param shopIdField 店铺ID字段名（默认"shop_id"）
 * @returns 过滤后的数据
 */
export function filterByDataPermission<T extends Record<string, any>>(
  data: T[],
  shopIdField = "shop_id"
): T[] {
  if (isSuperAdmin()) return data;

  const user = getCurrentUser();
  const roles = getCurrentRoles();

  // admin 和 boss 可以看所有数据
  if (roles.includes("admin") || roles.includes("boss")) {
    return data;
  }

  // employee 只能看自己店铺的数据
  const userShopId = user?.shop_id || (user as any)?.shopId;
  if (!userShopId) return data;

  return data.filter(item => item[shopIdField] === userShopId);
}

/**
 * 获取用户可访问的路由模块
 */
export function getAccessibleModules(): string[] {
  const roles = getCurrentRoles();
  const role = roles[0] || "employee";

  const MODULE_ACCESS: Record<string, string[]> = {
    admin: ["board", "material", "order", "system", "chatai", "ai-manage", "user-manage"],
    boss: ["board", "material", "order", "chatai", "ai-manage", "user-manage"],
    shop_admin: ["board", "material", "order", "chatai", "ai-manage", "user-manage"],
    employee: ["board", "material"]
  };

  return MODULE_ACCESS[role] || MODULE_ACCESS.employee;
}

// ── Vue 指令支持 ──

/**
 * 权限指令处理函数
 * 用法：v-permission="'material:add'" 或 v-permission="['material:add', 'material:edit']"
 */
export function permissionDirectiveHandler(
  el: HTMLElement,
  permission: string | string[]
) {
  if (!hasButtonPermission(permission)) {
    el.parentNode?.removeChild(el);
  }
}
