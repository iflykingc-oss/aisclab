/**
 * 权限类型定义
 * 动态字段权限 + API 层投影隔离
 *
 * 注意：前端权限控制仅用于 UI 体验优化，
 * 最终数据过滤必须在后端 API 层执行。
 */

/** 权限操作类型 */
export type ActionType = "view" | "edit" | "delete" | "export";

/** 单个字段的权限配置 */
export interface FieldPermission {
  /** 字段名 */
  field: string;
  /** 允许的操作列表 */
  actions: ActionType[];
}

/** 角色在某个模块下的权限 */
export interface ModulePermission {
  /** 模块级操作权限 */
  actions: ActionType[];
  /** 有权限查看的字段列表（为空表示全部可见） */
  fields?: string[];
}

/** 角色权限映射：模块名 -> 模块权限 */
export type RolePermissions = {
  role: string;
  modules: Record<string, ModulePermission>;
};

/** 用户上下文 */
export interface UserContext {
  userId: string;
  role: string;
  permissions: RolePermissions;
}

/** 权限检查辅助结果 */
export interface PermissionResult {
  /** 是否有权限 */
  allowed: boolean;
  /** 可见字段列表 */
  visibleFields: string[];
}
