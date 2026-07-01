import { http } from "@/utils/http";
import { callFunction } from "@/utils/cloudbase";

type Result = {
  code: number;
  message: string;
  data?: any;
};

type ResultTable = {
  code: number;
  message: string;
  data?: {
    /** 列表数据 */
    list: Array<any>;
    /** 总条目数 */
    total?: number;
    /** 每页显示条目个数 */
    pageSize?: number;
    /** 当前页数 */
    currentPage?: number;
  };
};

/** 获取系统管理-用户管理列表 */
export const getUserList = (data?: object) => {
  return http.request<ResultTable>("post", "/user", { data });
};

/** 系统管理-用户管理-获取所有角色列表 */
export const getAllRoleList = () => {
  return http.request<Result>("get", "/list-all-role");
};

/** 系统管理-用户管理-根据userId，获取对应角色id列表（userId：用户id） */
export const getRoleIds = (data?: object) => {
  return http.request<Result>("post", "/list-role-ids", { data });
};

/** 获取系统管理-角色管理列表 */
export const getRoleList = async (data?: object): Promise<ResultTable> => {
  return callFunction("auth-service", { action: "listRoles", data });
};

/** 获取系统管理-菜单管理列表 */
export const getMenuList = (data?: object) => {
  return http.request<Result>("post", "/menu", { data });
};

/** 获取系统管理-部门管理列表 */
export const getDeptList = (data?: object) => {
  return http.request<Result>("post", "/dept", { data });
};

/** 获取系统监控-在线用户列表 */
export const getOnlineLogsList = (data?: object) => {
  return http.request<ResultTable>("post", "/online-logs", { data });
};

/** 获取系统监控-登录日志列表 */
export const getLoginLogsList = (data?: object) => {
  return http.request<ResultTable>("post", "/login-logs", { data });
};

/** 获取系统监控-操作日志列表 */
export const getOperationLogsList = (data?: object) => {
  return http.request<ResultTable>("post", "/operation-logs", { data });
};

/** 获取系统监控-系统日志列表 */
export const getSystemLogsList = (data?: object) => {
  return http.request<ResultTable>("post", "/system-logs", { data });
};

/** 获取系统监控-系统日志-根据 id 查日志详情 */
export const getSystemLogsDetail = (data?: object) => {
  return http.request<Result>("post", "/system-logs-detail", { data });
};

/** 获取角色管理-权限-菜单权限（从路由定义构建菜单树） */
export const getRoleMenu = async (_data?: object): Promise<Result> => {
  const menuTree = buildMenuTreeFromRoutes();
  return { code: 0, message: "", data: menuTree };
};

/** 获取角色管理-权限-菜单权限-根据角色 id 查对应菜单 */
export const getRoleMenuIds = async (data?: object): Promise<Result> => {
  const res = await callFunction("auth-service", { action: "listRoles", data: { pageSize: 100 } });
  if (res.code !== 0) return res;
  const roleId = (data as any)?.id;
  const role = res.data?.list?.find((r: any) => r._id === roleId);
  return { code: 0, message: "", data: role?.permissions || [] };
};

/** 从路由定义构建菜单树（6 大分组） */
function buildMenuTreeFromRoutes(): Array<any> {
  const routeMap: Record<string, any> = {
    workspace: {
      path: "/", meta: { icon: "ri/home-fill", title: "工作台", rank: 0 },
      children: [
        { path: "/dashboard/index", meta: { title: "经营看板" } },
        { path: "/welcome/index", meta: { title: "欢迎页" } },
        { path: "/notifications/index", meta: { title: "消息中心" } }
      ]
    },
    material: {
      path: "/material", meta: { icon: "ri/image-edit-line", title: "素材中心", rank: 1 },
      children: [
        { path: "/material/index", meta: { title: "素材列表" } },
        { path: "/material/upload", meta: { title: "素材上传" } },
        { path: "/material/templates", meta: { title: "模板市场" } },
        { path: "/material/market", meta: { title: "素材市场" } },
        { path: "/material/poster", meta: { title: "海报生成" } },
        { path: "/material/tools", meta: { title: "素材工具" } },
        { path: "/material/category", meta: { title: "分类管理" } },
        { path: "/material/tag-manage", meta: { title: "标签管理" } }
      ]
    },
    ai: {
      path: "/ai", meta: { icon: "ri/sparkling-2-line", title: "AI 中心", rank: 2 },
      children: [
        { path: "/chatai/index", meta: { title: "AI 助手" } },
        { path: "/ai-toolbox/index", meta: { title: "AI 工具箱" } },
        { path: "/ai-manage/model", meta: { title: "模型配置" } },
        { path: "/compliance/check", meta: { title: "AI 合规检测" } },
        { path: "/compliance/settings", meta: { title: "合规规则配置" } }
      ]
    },
    training: {
      path: "/training", meta: { icon: "ri/book-read-line", title: "培训中心", rank: 3 },
      children: [
        { path: "/system/training", meta: { title: "员工培训" } },
        { path: "/system/knowledge-base", meta: { title: "知识库管理" } },
        { path: "/system/course-learn", meta: { title: "课程学习" } },
        { path: "/system/certification", meta: { title: "认证中心" } }
      ]
    },
    data: {
      path: "/reports", meta: { icon: "ri/bar-chart-grouped-line", title: "数据中心", rank: 4 },
      children: [
        { path: "/system/report-center", meta: { title: "报表中心" } },
        { path: "/reports/export-center", meta: { title: "导出中心" } },
        { path: "/reports/custom-report", meta: { title: "自定义报表" } },
        { path: "/system/data-analysis", meta: { title: "数据分析" } }
      ]
    },
    system: {
      path: "/system", meta: { icon: "ri/settings-3-line", title: "系统设置", rank: 5 },
      children: [
        { path: "/user-manage/index", meta: { title: "用户管理" } },
        { path: "/system/role", meta: { title: "角色管理" } },
        { path: "/system/quota-allocation", meta: { title: "配额分配" } },
        { path: "/system/audit-logs", meta: { title: "审计日志" } },
        { path: "/system/announcements", meta: { title: "公告管理" } },
        { path: "/system/config", meta: { title: "站点配置" } },
        { path: "/system/tasks", meta: { title: "定时任务" } }
      ]
    }
  };

  const result: Array<any> = [];
  let idCounter = 1;

  for (const [, route] of Object.entries(routeMap)) {
    const parentId = `menu_${idCounter++}`;
    const children: Array<any> = [];

    if (route.children) {
      for (const child of route.children) {
        children.push({
          id: `menu_${idCounter++}`,
          title: child.meta?.title || "",
          path: child.path,
        });
      }
    }

    result.push({
      id: parentId,
      title: route.meta?.title || "",
      path: route.path,
      children: children.length > 0 ? children : undefined,
    });
  }

  return result;
}
