/**
 * Auth module - Authentication & Authorization
 * Re-exports from existing locations for feature-based structure
 */

// API
export * from "@/api/auth";
export * from "@/api/user";
export * from "@/api/routes";
export * from "@/api/role";

// Stores
export { useUserStore } from "@/stores/user";
export { useUserStoreHook } from "@/stores/user";
export { useAuthStore, useAuthStoreHook } from "@/store/modules/auth";
export { usePermissionStore, usePermissionStoreLocal } from "@/stores/permission";

// Types
export type { ActionType, FieldPermission, ModulePermission, RolePermissions, UserContext, PermissionResult } from "@/types/permission";
export type { UserInfo } from "@/stores/user";
export type { DataInfo } from "@/utils/auth";

// Utils
export { getToken, setToken, removeToken, hasPerms, formatToken, userKey, TokenKey, multipleTabsKey } from "@/utils/auth";
export { roleToPermissions, setJwtToken, getJwtToken, signOut } from "@/utils/cloudbase";
