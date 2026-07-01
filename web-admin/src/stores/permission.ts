import { defineStore } from "pinia";
import { store } from "@/store";
import {
  ascending,
  filterTree,
  filterNoPermissionTree,
  formatFlatteningRoutes,
  constantMenus
} from "@/store/utils";
import { type cacheType } from "@/store/types";
import { useMultiTagsStoreHook } from "@/store/modules/multiTags";
import { getKeyList } from "@pureadmin/utils";

// 角色权限映射：定义各角色可访问的路由 roles 标识
export const ROLE_ROUTE_MAP: Record<string, string[]> = {
  boss: ["boss", "admin", "shop_admin", "employee"],
  admin: ["admin", "shop_admin", "employee"],
  shop_admin: ["shop_admin", "employee"],
  employee: ["employee"]
};

interface PermissionState {
  /** 静态路由生成的菜单 */
  constantMenus: any[];
  /** 整体路由生成的菜单（静态 + 动态） */
  wholeMenus: any[];
  /** 整体路由（一维数组格式） */
  flatteningRoutes: any[];
  /** 缓存页面 keepAlive */
  cachePageList: string[];
}

export const usePermissionStore = defineStore("stores-permission", {
  state: (): PermissionState => ({
    constantMenus,
    wholeMenus: [],
    flatteningRoutes: [],
    cachePageList: []
  }),

  getters: {
    /** 当前可访问的扁平路由列表 */
    accessRoutes: (state) => state.flatteningRoutes,
    /** 当前可访问的菜单（树形结构） */
    accessMenus: (state) => state.wholeMenus
  },

  actions: {
    /** 组装整体路由生成的菜单 */
    handleWholeMenus(routes: any[]) {
      this.wholeMenus = filterNoPermissionTree(
        filterTree(ascending(this.constantMenus.concat(routes)))
      );
      this.flatteningRoutes = formatFlatteningRoutes(
        this.constantMenus.concat(routes) as any
      );
    },

    /** 根据角色过滤可访问路由，生成动态菜单 */
    filterRoutesByRole(role: string, routes: any[]) {
      const allowedRoles = ROLE_ROUTE_MAP[role] ?? ["employee"];
      function filterByRole(list: any[]): any[] {
        return list
          .filter((v: any) => {
            const routeRoles: string[] | undefined = v.meta?.roles;
            // 未配置 roles 或通配则放行（对 boss 全开）
            if (!routeRoles || routeRoles.length === 0) return true;
            return routeRoles.some((r) => allowedRoles.includes(r));
          })
          .map((v: any) => ({
            ...v,
            children: v.children ? filterByRole(v.children) : undefined
          }));
      }
      return filterByRole(routes);
    },

    /** 初始化动态路由（从后端获取后注入） */
    async initDynamicRoutes() {
      try {
        const { getAsyncRoutes } = await import("@/api/routes");
        const { addAsyncRoutes } = await import("@/router/utils");
        const { data } = await getAsyncRoutes();
        this.handleWholeMenus(data ?? []);
        addAsyncRoutes(data ?? []);
      } catch (err) {
        console.warn("[Permission] initDynamicRoutes failed:", err);
        this.handleWholeMenus([]);
      }
    },

    /** 监听缓存页面是否存在于标签页，不存在则删除 */
    clearCache() {
      let cacheLength = this.cachePageList.length;
      const nameList = getKeyList(
        useMultiTagsStoreHook().multiTags as any[],
        "name"
      );
      while (cacheLength > 0) {
        const current = this.cachePageList[cacheLength - 1];
        if (nameList.findIndex((v) => v === current) === -1) {
          this.cachePageList.splice(this.cachePageList.indexOf(current), 1);
        }
        cacheLength--;
      }
    },

    cacheOperate({ mode, name }: cacheType) {
      const delIndex = this.cachePageList.findIndex((v) => v === name);
      switch (mode) {
        case "refresh":
          this.cachePageList = this.cachePageList.filter((v) => v !== name);
          this.clearCache();
          break;
        case "add":
          this.cachePageList.push(name as string);
          break;
        case "delete":
          delIndex !== -1 && this.cachePageList.splice(delIndex, 1);
          this.clearCache();
          break;
      }
    },

    /** 清空缓存页面 */
    clearAllCachePage() {
      this.wholeMenus = [];
      this.cachePageList = [];
    }
  }
});

export function usePermissionStoreLocal() {
  return usePermissionStore(store);
}
