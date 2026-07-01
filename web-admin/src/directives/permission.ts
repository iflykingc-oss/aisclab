import { useAuthStoreHook } from "@/store/modules/auth";
import type { Directive, DirectiveBinding } from "vue";

/**
 * v-permission 按钮级权限指令
 * 用法：v-permission="'material:create'" 或 v-permission="'system:config'"
 * 格式：module:action
 * 内置权限列表：
 *   material:create, material:edit, material:delete, material:export, material:review
 *   user:create, user:edit, user:delete
 *   system:config
 * 如果用户无权限，自动移除 DOM 节点
 */
export const permission: Directive = {
  mounted(el: HTMLElement, binding: DirectiveBinding<string>) {
    const { value } = binding;
    if (!value) {
      throw new Error(
        '[Directive: permission]: need permission string! Like v-permission="\'material:create\'"'
      );
    }
    const parts = value.split(":");
    if (parts.length !== 2) {
      throw new Error(
        '[Directive: permission]: format must be "module:action", e.g. "material:create"'
      );
    }
    const [module, action] = parts;
    const authStore = useAuthStoreHook();

    // 超级管理员拥有全部权限
    if (authStore._hasSuperPermission()) return;

    // 检查 module:action 权限，兼容 * 通配符
    const hasPermission = authStore.checkPermission(module, action as any)
      || authStore.checkPermission("*", action as any)
      || authStore.checkPermission(module, "view" as any);

    if (!hasPermission) {
      el.parentNode?.removeChild(el);
    }
  }
};

/**
 * v-perm-field 字段级权限指令
 * 用法：v-perm-field="'material:cost_price'"
 * 如果用户无权查看该字段，自动移除 DOM 节点
 *
 * 注意：前端权限控制仅用于 UI 体验优化，
 * 最终数据过滤必须在后端 API 层执行。
 */
export const permField: Directive = {
  mounted(el: HTMLElement, binding: DirectiveBinding<string>) {
    const { value } = binding;
    if (!value) {
      throw new Error(
        '[Directive: perm-field]: need field name! Like v-perm-field="\'material:cost_price\'"'
      );
    }
    const authStore = useAuthStoreHook();
    if (!authStore.canViewField(value)) {
      el.parentNode?.removeChild(el);
    }
  }
};

/**
 * v-perm-action 模块操作级权限指令
 * 用法：v-perm-action="'material:edit'"
 * 格式：module:action，如 "material:edit"、"material:delete"
 * 如果用户无权限执行该操作，自动移除 DOM 节点
 */
export const permAction: Directive = {
  mounted(el: HTMLElement, binding: DirectiveBinding<string>) {
    const { value } = binding;
    if (!value) {
      throw new Error(
        '[Directive: perm-action]: need module:action! Like v-perm-action="\'material:edit\'"'
      );
    }
    const parts = value.split(":");
    if (parts.length !== 2) {
      throw new Error(
        '[Directive: perm-action]: format must be "module:action", e.g. "material:edit"'
      );
    }
    const [module, action] = parts;
    const authStore = useAuthStoreHook();
    if (!authStore.checkPermission(module, action as any)) {
      el.parentNode?.removeChild(el);
    }
  }
};
