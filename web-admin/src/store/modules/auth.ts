import { defineStore } from "pinia";
import { store } from "@/store";
import {
  type ActionType,
  type FieldPermission,
  type RolePermissions,
  type UserContext
} from "@/types/permission";

/**
 * 权限状态管理 Store
 * 动态字段权限 + API 层投影隔离
 *
 * 注意：前端权限控制仅用于 UI 体验优化，
 * 最终数据过滤必须在后端 API 层执行。
 */
export const useAuthStore = defineStore("pure-auth", {
  state: (): {
    userContext: UserContext | null;
    fieldPermissions: FieldPermission[];
    rolePermissions: RolePermissions | null;
  } => ({
    userContext: null,
    fieldPermissions: [],
    rolePermissions: null
  }),

  actions: {
    /** 初始化用户权限上下文 */
    initPermissions(context: UserContext) {
      this.userContext = context;
      this.rolePermissions = context.permissions;
      this._buildFieldPermissions();
    },

    /** 根据角色权限构建扁平化的字段权限列表 */
    _buildFieldPermissions() {
      if (!this.rolePermissions?.modules) {
        this.fieldPermissions = [];
        return;
      }
      const fields: FieldPermission[] = [];
      for (const [module, modPerm] of Object.entries(
        this.rolePermissions.modules
      )) {
        if (modPerm.fields) {
          for (const field of modPerm.fields) {
            const existing = fields.find(f => f.field === `${module}:${field}`);
            if (!existing) {
              fields.push({
                field: `${module}:${field}`,
                actions: modPerm.actions || []
              });
            }
          }
        }
      }
      this.fieldPermissions = fields;
    },

    /**
     * 检查当前用户对指定模块是否有指定操作权限
     * @param module 模块名，如 "material"
     * @param action 操作类型，如 "view" | "edit" | "delete" | "export"
     */
    checkPermission(module: string, action: ActionType): boolean {
      if (!this.rolePermissions?.modules) return false;
      const modPerm = this.rolePermissions.modules[module];
      if (!modPerm) return false;
      return modPerm.actions.includes(action);
    },

    /**
     * 判断当前用户是否有权限查看某个字段
     * @param field 字段名，格式 "module:fieldName" 或仅 "fieldName"
     */
    canViewField(field: string): boolean {
      // 超级权限
      if (this._hasSuperPermission()) return true;

      const normalized = field.includes(":") ? field : `default:${field}`;

      const perm = this.fieldPermissions.find(
        f => f.field === normalized
      );
      if (!perm) return true; // 未配置默认允许
      return perm.actions.includes("view");
    },

    /**
     * 过滤出当前用户有权查看的字段
     * @param allFields 所有字段列表
     * @returns 有权查看的字段列表
     */
    getVisibleFields(allFields: string[]): string[] {
      return allFields.filter(field => this.canViewField(field));
    },

    /**
     * API 层数据投影裁剪 — 根据权限过滤数据对象中的字段
     * @param data 原始数据数组
     * @param moduleFields 模块字段映射 { moduleName: string[] }
     * @returns 裁剪后的数据数组
     *
     * 注意：此方法仅用于前端 UI 展示，最终数据过滤需在后端 API 层执行。
     */
    filterDataByPermissions(
      data: any[],
      moduleFields: Record<string, string[]>
    ): any[] {
      if (!data || data.length === 0) return data;
      if (this._hasSuperPermission()) return data;

      // 收集所有可见字段
      const visibleFields = new Set<string>();
      for (const [module, fields] of Object.entries(moduleFields)) {
        const modulePrefix = `${module}:`;
        for (const field of fields) {
          if (this.canViewField(`${modulePrefix}${field}`)) {
            visibleFields.add(field);
          }
        }
      }

      // 裁剪每个数据对象
      return data.map(item => {
        const filtered: any = {};
        for (const key of Object.keys(item)) {
          if (visibleFields.has(key)) {
            filtered[key] = item[key];
          }
        }
        return filtered;
      });
    },

    /** 重置权限状态 */
    resetPermissions() {
      this.userContext = null;
      this.fieldPermissions = [];
      this.rolePermissions = null;
    },

    /** 判断是否为超级权限（拥有所有权限） */
    _hasSuperPermission(): boolean {
      if (!this.rolePermissions?.modules) return false;
      const allModule = this.rolePermissions.modules["*"];
      return (
        !!allModule &&
        allModule.actions.includes("view") &&
        (!allModule.fields || allModule.fields.length === 0)
      );
    }
  }
});

export function useAuthStoreHook() {
  return useAuthStore(store);
}
