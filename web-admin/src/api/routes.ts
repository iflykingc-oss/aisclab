/**
 * 动态路由 API - 重构版
 * 按 6 大菜单分组：工作台/素材中心/AI中心/培训中心/数据中心/系统设置
 */

import { storageLocal } from "@pureadmin/utils";
import { userKey, type DataInfo } from "@/utils/auth";

type Result = {
  code: number;
  message: string;
  data: Array<any>;
};

/**
 * 角色对应的可见路由模块
 * - admin: 所有路由
 * - boss/shop_admin: 工作台、素材、AI中心、培训、数据中心、用户管理
 * - employee: 工作台、素材、AI工具箱、培训
 */
const ROLE_ROUTES: Record<string, string[]> = {
  admin: ["workspace", "material", "order", "ai", "training", "data", "system"],
  boss: ["workspace", "material", "order", "ai", "training", "data", "system"],
  shop_admin: ["workspace", "material", "order", "ai", "training", "data", "system"],
  employee: ["workspace", "material", "ai", "training"]
};

// 已在 router/index.ts 中静态定义的路径，动态路由跳过
const STATIC_ROUTE_PATHS = new Set([
  "/", "/material", "/order", "/ai", "/training", "/reports", "/system",
  "/notifications", "/chatai", "/ai-manage", "/ai-toolbox", "/user-manage"
]);

function buildRoutesByRole(role: string): Array<any> {
  const allowedModules = ROLE_ROUTES[role] || ROLE_ROUTES.employee;
  const routes: Array<any> = [];

  const routeMap: Record<string, any> = {};

  // 只添加不在静态路由中的模块
  for (const module of allowedModules) {
    const route = routeMap[module];
    if (!route) continue;
    if (STATIC_ROUTE_PATHS.has(route.path)) continue;
    routes.push(route);
  }

  return routes;
}

export const getAsyncRoutes = (): Promise<Result> => {
  const userInfo = storageLocal().getItem<DataInfo<number>>(userKey);
  const roles = userInfo?.roles ?? [];
  const role = roles.includes("admin") ? "admin" : roles.find(r => ROLE_ROUTES[r]) || "employee";
  return Promise.resolve({ code: 0, message: "", data: buildRoutesByRole(role) });
};
