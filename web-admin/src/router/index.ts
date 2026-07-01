import { createRouter, createWebHashHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'

// Static routes
const constantRoutes: RouteRecordRaw[] = [
  { path: "/login", name: "Login", component: () => import("@/views/login/index.vue"), meta: { title: "登录", showLink: false } },
  { path: "/redirect", component: () => import("@/layout/redirect.vue"), meta: { title: "Loading", showLink: false } },
  { path: "/:pathMatch(.*)*", redirect: "/404", meta: { title: "NotFound", showLink: false } },
  { path: "/403", name: "Forbidden", component: () => import("@/views/error/403.vue"), meta: { title: "403", showLink: false } },
  { path: "/404", name: "NotFound", component: () => import("@/views/error/404.vue"), meta: { title: "404", showLink: false } },
  { path: "/500", name: "Error", component: () => import("@/views/error/500.vue"), meta: { title: "500", showLink: false } }
];

const Layout = () => import("@/layout/index.vue");

// Default routes
const defaultRoutes: RouteRecordRaw[] = [
  {
    path: "/",
    component: Layout,
    redirect: "/dashboard/index",
    meta: { title: "首页", icon: "ri/home-fill", rank: 0 },
    children: [
      { path: "/dashboard/index", name: "Dashboard", component: () => import("@/views/dashboard/index.vue"), meta: { title: "经营看板", icon: "ri/artboard-line", roles: ["admin", "boss", "shop_admin", "employee"] } },
      { path: "/welcome/index", name: "Welcome", component: () => import("@/views/welcome/index.vue"), meta: { title: "欢迎页", icon: "ri/door-open-line", roles: ["admin", "boss", "shop_admin", "employee"] } }
    ]
  },
  {
    path: "/material",
    component: Layout,
    redirect: "/material/index",
    meta: { title: "素材管理", icon: "ep/goods", rank: 2 },
    children: [
      { path: "/material/index", name: "MaterialPage", component: () => import("@/views/material/list.vue"), meta: { title: "素材列表", roles: ["admin", "boss", "shop_admin", "employee"] } },
      { path: "/material/upload", name: "MaterialUpload", component: () => import("@/views/material/upload.vue"), meta: { title: "素材上传", roles: ["admin", "boss", "shop_admin", "employee"] } },
      { path: "/material/poster", name: "MaterialPoster", component: () => import("@/views/material/poster.vue"), meta: { title: "海报生成", roles: ["admin", "boss", "shop_admin", "employee"] } },
      { path: "/material/templates", name: "MaterialTemplates", component: () => import("@/views/material/templates.vue"), meta: { title: "模板市场", roles: ["admin", "boss", "shop_admin", "employee"] } },
      { path: "/material/market", name: "MaterialMarket", component: () => import("@/views/material/market.vue"), meta: { title: "素材市场", roles: ["admin", "boss", "shop_admin", "employee"] } },
      { path: "/material/share-market", name: "ShareMarket", component: () => import("@/views/material/share-market.vue"), meta: { title: "共享市场", roles: ["admin", "boss", "shop_admin", "employee"] } },
      { path: "/material/review-workflow", name: "ReviewWorkflow", component: () => import("@/views/material/review-workflow.vue"), meta: { title: "审核工作流", roles: ["admin", "boss", "shop_admin"] } },
      { path: "/material/ai-copywriting", name: "AICopywriting", component: () => import("@/views/material/ai-copywriting.vue"), meta: { title: "AI文案", roles: ["admin", "boss", "shop_admin"] } },
      { path: "/material/photo-recognition", name: "PhotoRecognition", component: () => import("@/views/material/photo-recognition.vue"), meta: { title: "拍照识图", roles: ["admin", "boss", "shop_admin"] } },
      { path: "/material/batch-campaign", name: "BatchCampaign", component: () => import("@/views/material/batch-campaign.vue"), meta: { title: "批量营销", roles: ["admin", "boss", "shop_admin"] } },
      { path: "/material/cross-store-share", name: "CrossStoreShare", component: () => import("@/views/material/cross-store-share.vue"), meta: { title: "跨店共享", roles: ["admin", "boss", "shop_admin"] } },
      { path: "/material/tag-manage", name: "TagManage", component: () => import("@/views/material/tag-manage.vue"), meta: { title: "标签管理", roles: ["admin", "boss", "shop_admin"] } },
      { path: "/material/category", name: "MaterialCategory", component: () => import("@/views/material/category-manage.vue"), meta: { title: "分类管理", roles: ["admin", "boss", "shop_admin"] } },
      { path: "/material/detail/:id", name: "MaterialDetail", component: () => import("@/views/material/detail.vue"), meta: { title: "素材详情", showLink: false, roles: ["admin", "boss", "shop_admin", "employee"] } },
      { path: "/material/smart-table", name: "SmartTable", component: () => import("@/views/material/smart-table.vue"), meta: { title: "智能建表", roles: ["admin", "boss", "shop_admin"] } },
      { path: "/material/review", name: "MaterialReview", component: () => import("@/views/material/review.vue"), meta: { title: "审核管理", roles: ["admin", "boss", "shop_admin"] } },
      { path: "/material/category-manage", name: "CategoryManageRoute", component: () => import("@/views/material/category-manage.vue"), meta: { title: "分类管理", roles: ["admin", "boss", "shop_admin"] } },
      { path: "/material/operation-logs", name: "MaterialOpLogs", component: () => import("@/views/material/operation-logs.vue"), meta: { title: "操作日志", roles: ["admin", "boss"] } },
      { path: "/material/recycle-bin", name: "MaterialRecycleBin", component: () => import("@/views/material/recycle-bin.vue"), meta: { title: "回收站", roles: ["admin", "boss"] } },
      { path: "/material/version-history", name: "MaterialVersionHistory", component: () => import("@/views/material/version-history.vue"), meta: { title: "版本历史", roles: ["admin", "boss"] } },
      { path: "/compliance/check", name: "ComplianceCheck", component: () => import("@/views/compliance/check.vue"), meta: { title: "合规检查", roles: ["admin", "boss", "shop_admin"] } },
      { path: "/compliance/review-pool", name: "ComplianceReviewPool", component: () => import("@/views/compliance/review-pool.vue"), meta: { title: "审核池", roles: ["admin", "boss", "shop_admin"] } },
      { path: "/data-reports/index", name: "DataReports", component: () => import("@/views/data-reports/index.vue"), meta: { title: "数据报表", roles: ["admin", "boss"] } },
      { path: "/data-reports/export-center", name: "ExportCenter", component: () => import("@/views/data-reports/export-center.vue"), meta: { title: "导出中心", roles: ["admin", "boss"] } },
      { path: "/data-reports/anomaly-log", name: "AnomalyLog", component: () => import("@/views/data-reports/anomaly-log.vue"), meta: { title: "异常日志", roles: ["admin"] } },
      { path: "/data-reports/custom-report", name: "CustomReport", component: () => import("@/views/data-reports/custom-report.vue"), meta: { title: "自定义报表", roles: ["admin", "boss"] } },
      { path: "/notifications", name: "Notifications", component: () => import("@/views/notifications/index.vue"), meta: { title: "消息中心", roles: ["admin", "boss", "shop_admin", "employee"] } },
      { path: "/order/index", name: "OrderManage", component: () => import("@/views/order/index.vue"), meta: { title: "订单管理", roles: ["admin", "boss", "shop_admin"] } },
      { path: "/order/analytics", name: "OrderAnalytics", component: () => import("@/views/order/analytics.vue"), meta: { title: "订单分析", roles: ["admin", "boss"] } },
      { path: "/order/sync", name: "OrderSync", component: () => import("@/views/order/sync.vue"), meta: { title: "订单同步", roles: ["admin", "boss"] } },
      { path: "/order/platform-config", name: "OrderPlatformConfig", component: () => import("@/views/order/platform-config.vue"), meta: { title: "平台配置", roles: ["admin"] } },
      { path: "/ai-toolbox", name: "AiToolbox", component: () => import("@/views/ai-toolbox/index.vue"), meta: { title: "AI工具箱", roles: ["admin", "boss", "shop_admin"] } },
      { path: "/ai-toolbox/prompt-library", name: "PromptLibrary", component: () => import("@/views/ai-toolbox/prompt-library.vue"), meta: { title: "提示词库", roles: ["admin", "boss", "shop_admin"] } },
      { path: "/ai-toolbox/remove-bg", name: "RemoveBg", component: () => import("@/views/ai-toolbox/remove-bg.vue"), meta: { title: "智能抠图", roles: ["admin", "boss", "shop_admin"] } },
      { path: "/ai-toolbox/upscale", name: "AiUpscale", component: () => import("@/views/ai-toolbox/upscale.vue"), meta: { title: "图片放大", roles: ["admin", "boss", "shop_admin"] } },
      { path: "/system/site-config", name: "SiteConfig", component: () => import("@/views/system/site-config.vue"), meta: { title: "站点配置", roles: ["admin"] } },
      { path: "/system/security-settings", name: "SecuritySettings", component: () => import("@/views/system/security-settings.vue"), meta: { title: "安全设置", roles: ["admin", "boss"] } },
      { path: "/system/model-config", name: "ModelConfig", component: () => import("@/views/system/model-config.vue"), meta: { title: "模型配置", roles: ["admin"] } },
      { path: "/system/login", name: "SystemLogin", component: () => import("@/views/system/login.vue"), meta: { title: "登录日志", roles: ["admin"] } },
      { path: "/system/task-manager", name: "TaskManager", component: () => import("@/views/system/task-manager.vue"), meta: { title: "任务管理", roles: ["admin", "boss"] } },
      { path: "/system/quota-management", name: "QuotaManagement", component: () => import("@/views/system/quota-management.vue"), meta: { title: "配额管理", roles: ["admin"] } },
      { path: "/system/quota-logs", name: "QuotaLogs", component: () => import("@/views/system/quota-logs.vue"), meta: { title: "配额日志", roles: ["admin"] } },
      { path: "/training/assignments", name: "TrainingAssignments", component: () => import("@/views/training/assignments.vue"), meta: { title: "培训任务", roles: ["admin", "boss", "shop_admin"] } },
      { path: "/training/my-tasks", name: "TrainingMyTasks", component: () => import("@/views/training/my-tasks.vue"), meta: { title: "我的任务", roles: ["admin", "boss", "shop_admin", "employee"] } }
    ]
  },
  {
    path: "/system",
    component: Layout,
    redirect: "/system/training",
    meta: { title: "系统管理", icon: "ri/settings-3-line", rank: 5 },
    children: [
      { path: "/system/training", name: "EmployeeTraining", component: () => import("@/views/system/training.vue"), meta: { title: "员工培训", roles: ["admin", "boss", "shop_admin", "employee"] } },
      { path: "/system/knowledge-base", name: "KnowledgeBase", component: () => import("@/views/system/knowledge-base.vue"), meta: { title: "知识库管理", roles: ["admin", "boss", "shop_admin", "employee"] } },
      { path: "/system/course-learn", name: "CourseLearn", component: () => import("@/views/system/course-learn.vue"), meta: { title: "课程学习", roles: ["admin", "boss", "shop_admin", "employee"] } },
      { path: "/system/knowledge-graph", name: "KnowledgeGraph", component: () => import("@/views/system/knowledge-graph.vue"), meta: { title: "知识图谱", roles: ["admin", "boss", "shop_admin", "employee"] } },
      { path: "/system/smart-learning-path", name: "SmartLearningPath", component: () => import("@/views/system/smart-learning-path.vue"), meta: { title: "智能学习路径", roles: ["admin", "boss", "shop_admin", "employee"] } },
      { path: "/system/ai-practice", name: "AIPractice", component: () => import("@/views/system/ai-practice.vue"), meta: { title: "AI陪练", roles: ["admin", "boss", "shop_admin", "employee"] } },
      { path: "/system/report-center", name: "ReportCenter", component: () => import("@/views/system/report-center.vue"), meta: { title: "报表中心", roles: ["admin", "boss", "shop_admin", "employee"] } },
      { path: "/system/theme-settings", name: "ThemeSettings", component: () => import("@/views/system/theme-settings.vue"), meta: { title: "主题设置", roles: ["admin", "boss", "shop_admin", "employee"] } },
      { path: "/system/my-training", name: "MyTraining", component: () => import("@/views/system/my-training.vue"), meta: { title: "我的学习", roles: ["admin", "boss", "shop_admin", "employee"] } },
      { path: "/system/my-records", name: "MyRecords", component: () => import("@/views/system/my-records.vue"), meta: { title: "学习记录", roles: ["admin", "boss", "shop_admin", "employee"] } },
      { path: "/system/course-design", name: "CourseDesign", component: () => import("@/views/system/course-design.vue"), meta: { title: "微课程设计", roles: ["admin", "boss", "shop_admin", "employee"] } },
      { path: "/system/certification", name: "Certification", component: () => import("@/views/system/certification.vue"), meta: { title: "认证中心", roles: ["admin", "boss", "shop_admin", "employee"] } },
      { path: "/system/quota-allocation", name: "QuotaAllocation", component: () => import("@/views/system/quota-allocation.vue"), meta: { title: "配额分配", roles: ["admin"] } },
      { path: "/system/audit-logs", name: "AuditLogs", component: () => import("@/views/system/audit-logs.vue"), meta: { title: "审计日志", roles: ["admin"] } },
      { path: "/system/announcements", name: "Announcements", component: () => import("@/views/system/announcements.vue"), meta: { title: "公告管理", roles: ["admin"] } },
      { path: "/system/package-plan", name: "PackagePlan", component: () => import("@/views/system/package-plan.vue"), meta: { title: "套餐计划", roles: ["admin"] } },
      { path: "/system/plan-manage", name: "PlanManage", component: () => import("@/views/system/plan-manage.vue"), meta: { title: "计划管理", roles: ["admin"] } },
      { path: "/system/industry-prompts", name: "IndustryPrompts", component: () => import("@/views/system/industry-prompts.vue"), meta: { title: "行业提示词管理", roles: ["admin"] } },
      { path: "/system/audit-manage", name: "AuditManage", component: () => import("@/views/system/audit-manage.vue"), meta: { title: "审核管理", roles: ["admin"] } },
      { path: "/system/compliance-check", name: "ComplianceCheck", component: () => import("@/views/system/compliance-check.vue"), meta: { title: "AI合规检查", roles: ["admin", "boss", "shop_admin"] } },
      { path: "/system/data-analysis", name: "DataAnalysis", component: () => import("@/views/system/data-analysis.vue"), meta: { title: "数据分析", roles: ["admin", "boss", "shop_admin"] } },
      { path: "/system/ab-testing", name: "ABTesting", component: () => import("@/views/system/ab-testing.vue"), meta: { title: "A/B测试", roles: ["admin", "boss", "shop_admin"] } },
      { path: "/system/behavior-analytics", name: "BehaviorAnalytics", component: () => import("@/views/system/behavior-analytics.vue"), meta: { title: "行为分析", roles: ["admin", "boss", "shop_admin"] } },
      { path: "/system/attribution-analysis", name: "AttributionAnalysis", component: () => import("@/views/system/attribution-analysis.vue"), meta: { title: "效果归因", roles: ["admin", "boss", "shop_admin"] } },
      { path: "/system/role", name: "RoleManage", component: () => import("@/views/system/role/index.vue"), meta: { title: "角色管理", roles: ["admin"] } },
      { path: "/system/permission-manage", name: "PermissionManage", component: () => import("@/views/system/permission-manage.vue"), meta: { title: "权限管理", roles: ["admin"] } },
      { path: "/system/permission", name: "Permission", component: () => import("@/views/system/permission.vue"), meta: { title: "权限配置", roles: ["admin"] } }
    ]
  },
  {
    path: "/chatai",
    component: Layout,
    redirect: "/chatai/index",
    meta: { title: "AI助手", icon: "ep/chat-dot-round", rank: 4 },
    children: [
      { path: "/chatai/index", name: "ChatAI", component: () => import("@/views/chatai/index.vue"), meta: { title: "AI助手", roles: ["admin", "boss", "shop_admin"] } }
    ]
  },
  {
    path: "/ai-manage",
    component: Layout,
    redirect: "/ai-manage/model",
    meta: { title: "AI配置", icon: "ep/magic-stick", rank: 15 },
    children: [
      { path: "/ai-manage/model", name: "AiManageModel", component: () => import("@/views/ai-manage/model.vue"), meta: { title: "模型配置", roles: ["admin", "boss", "shop_admin"] } }
    ]
  },
  {
    path: "/ai-usage",
    component: Layout,
    redirect: "/ai-usage/index",
    meta: { title: "模块调用统计", icon: "ri:bar-chart-grouped-line", rank: 3 },
    children: [
      { path: "/ai-usage/index", name: "AiUsageStats", component: () => import("@/views/usage/index.vue"), meta: { title: "模块调用统计", roles: ["admin", "boss", "shop_admin"] } }
    ]
  },
  {
    path: "/user-manage",
    component: Layout,
    redirect: "/user-manage/index",
    meta: { title: "用户管理", icon: "ep/avatar", rank: 10 },
    children: [
      { path: "/user-manage/index", name: "UserManage", component: () => import("@/views/user-manage/index.vue"), meta: { title: "用户管理", roles: ["admin", "boss", "shop_admin"] } }
    ]
  }
];

const router = createRouter({
  history: createWebHashHistory(),
  routes: [...constantRoutes, ...defaultRoutes]
});

// Route guard
router.beforeEach((to, _from, next) => {
  if (to.name === "Login" || to.name === "NotFound" || to.name === "Forbidden" || to.name === "Error" || to.name === "Redirect") {
    next();
    return;
  }

  const userInfoStr = localStorage.getItem("user-info");
  let userInfo = {};
  try { userInfo = userInfoStr ? JSON.parse(userInfoStr) : {}; } catch { userInfo = {}; }
  const userRoles: string[] = userInfo.roles || (userInfo.role ? [userInfo.role] : []);
  
  if (userRoles.length === 0) {
    next({ path: "/login", query: { redirect: to.fullPath } });
    return;
  }

  if (userRoles.includes("admin") || userRoles.includes("super_admin")) {
    next();
    return;
  }

  const roles = to.meta.roles as string[] | undefined;
  if (roles && roles.length > 0) {
    const hasAccess = roles.some(r => userRoles.includes(r));
    if (!hasAccess) {
      next("/403");
      return;
    }
  } else if (!['/login', '/403', '/404', '/500', '/redirect'].includes(to.path)) {
    next("/403");
    return;
  }

  next();
});

export { router, constantRoutes };
export default router;
export const constantMenus = defaultRoutes;
export const remainingPaths = ["/login", "/403", "/404", "/500"];
export const resetRouter = () => {
  defaultRoutes.forEach((route) => {
    if (route.name) router.removeRoute(route.name as string);
  });
};