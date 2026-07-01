import os

content = r'''import { createRouter, createWebHashHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'

const Layout = () => import("@/layout/index.vue");

// 静态路由（不需要权限验证）
export const constantRoutes: RouteRecordRaw[] = [
  {
    path: "/login",
    name: "Login",
    component: () => import("@/views/login/index.vue"),
    meta: { title: "登录", requiresAuth: false }
  },
  { path: "/403", name: "Forbidden", component: () => import("@/views/error/403.vue"), meta: { title: "无权限" } },
  { path: "/404", name: "NotFound", component: () => import("@/views/error/404.vue"), meta: { title: "页面不存在" } },
  { path: "/:pathMatch(.*)*", redirect: "/404" }
];

// 动态路由（需要权限验证）
export const asyncRoutes: RouteRecordRaw[] = [
  {
    path: "/",
    component: Layout,
    redirect: "/dashboard",
    meta: { title: "首页", requiresAuth: true },
    children: [
      {
        path: "dashboard",
        name: "Dashboard",
        component: () => import("@/views/dashboard/index.vue"),
        meta: { title: "经营看板", roles: ["super_admin", "admin", "boss", "shop_admin", "employee", "staff"] }
      },
      {
        path: "welcome",
        name: "Welcome",
        component: () => import("@/views/welcome/index.vue"),
        meta: { title: "欢迎页", roles: ["super_admin", "admin", "boss", "shop_admin", "employee", "staff"] }
      }
    ]
  },
  // System routes
  {
    path: "/system",
    component: Layout,
    redirect: "/system/training",
    meta: { title: "系统管理", icon: "ri/settings-3-line", rank: 5, roles: ["admin", "shop_admin", "boss", "employee"] },
    children: [
      { path: "quota-allocation", name: "QuotaAllocation", component: () => import("@/views/system/quota-allocation.vue"), meta: { title: "配额分配", roles: ["admin"] } },
      { path: "audit-logs", name: "AuditLogs", component: () => import("@/views/system/audit-logs.vue"), meta: { title: "审计日志", roles: ["admin"] } },
      { path: "announcements", name: "Announcements", component: () => import("@/views/system/announcements.vue"), meta: { title: "公告管理", roles: ["admin"] } },
      { path: "package-plan", name: "PackagePlan", component: () => import("@/views/system/package-plan.vue"), meta: { title: "套餐计划", roles: ["admin"] } },
      { path: "plan-manage", name: "PlanManage", component: () => import("@/views/system/plan-manage.vue"), meta: { title: "计划管理", roles: ["admin"] } },
      { path: "industry-prompts", name: "IndustryPrompts", component: () => import("@/views/system/industry-prompts.vue"), meta: { title: "行业提示词管理", roles: ["admin"] } },
      { path: "audit-manage", name: "AuditManage", component: () => import("@/views/system/audit-manage.vue"), meta: { title: "审核管理", roles: ["admin"] } },
      { path: "compliance-check", name: "ComplianceCheck", component: () => import("@/views/system/compliance-check.vue"), meta: { title: "AI合规检测", roles: ["admin", "shop_admin", "boss"] } },
      { path: "training", name: "EmployeeTraining", component: () => import("@/views/system/training.vue"), meta: { title: "员工培训", roles: ["admin", "shop_admin", "boss", "employee"] } },
      { path: "knowledge-base", name: "KnowledgeBase", component: () => import("@/views/system/knowledge-base.vue"), meta: { title: "知识库管理", roles: ["admin", "shop_admin", "boss", "employee"] } },
      { path: "course-learn", name: "CourseLearn", component: () => import("@/views/system/course-learn.vue"), meta: { title: "课程学习", roles: ["admin", "shop_admin", "boss", "employee"] } },
      { path: "knowledge-graph", name: "KnowledgeGraph", component: () => import("@/views/system/knowledge-graph.vue"), meta: { title: "知识图谱", roles: ["admin", "shop_admin", "boss", "employee"] } },
      { path: "smart-learning-path", name: "SmartLearningPath", component: () => import("@/views/system/smart-learning-path.vue"), meta: { title: "智能学习路径", roles: ["admin", "shop_admin", "boss", "employee"] } },
      { path: "ai-practice", name: "AIPractice", component: () => import("@/views/system/ai-practice.vue"), meta: { title: "AI陪练", roles: ["admin", "shop_admin", "boss", "employee"] } },
      { path: "report-center", name: "ReportCenter", component: () => import("@/views/system/report-center.vue"), meta: { title: "报表中心", roles: ["admin", "shop_admin", "boss", "employee"] } },
      { path: "data-analysis", name: "DataAnalysis", component: () => import("@/views/system/data-analysis.vue"), meta: { title: "数据分析", roles: ["admin", "shop_admin", "boss"] } },
      { path: "ab-testing", name: "ABTesting", component: () => import("@/views/system/ab-testing.vue"), meta: { title: "A/B测试", roles: ["admin", "shop_admin", "boss"] } },
      { path: "behavior-analytics", name: "BehaviorAnalytics", component: () => import("@/views/system/behavior-analytics.vue"), meta: { title: "行为分析", roles: ["admin", "shop_admin", "boss"] } },
      { path: "attribution-analysis", name: "AttributionAnalysis", component: () => import("@/views/system/attribution-analysis.vue"), meta: { title: "效果归因", roles: ["admin", "shop_admin", "boss"] } },
      { path: "theme-settings", name: "ThemeSettings", component: () => import("@/views/system/theme-settings.vue"), meta: { title: "主题设置", roles: ["admin", "shop_admin", "boss", "employee"] } },
      { path: "role", name: "RoleManage", component: () => import("@/views/system/role/index.vue"), meta: { title: "角色管理", roles: ["admin"] } },
      { path: "my-training", name: "MyTraining", component: () => import("@/views/system/my-training.vue"), meta: { title: "我的学习", roles: ["admin", "shop_admin", "boss", "employee"] } },
      { path: "my-records", name: "MyRecords", component: () => import("@/views/system/my-records.vue"), meta: { title: "学习记录", roles: ["admin", "shop_admin", "boss", "employee"] } },
      { path: "course-design", name: "CourseDesign", component: () => import("@/views/system/course-design.vue"), meta: { title: "微课程设计", roles: ["admin", "shop_admin", "boss", "employee"] } },
      { path: "certification", name: "Certification", component: () => import("@/views/system/certification.vue"), meta: { title: "认证中心", roles: ["admin", "shop_admin", "boss", "employee"] } }
    ]
  },
  // Material routes
  {
    path: "/material",
    component: Layout,
    redirect: "/material/index",
    meta: { title: "素材管理", icon: "ri/image-line", rank: 2, roles: ["admin", "shop_admin", "boss", "employee"] },
    children: [
      { path: "index", name: "MaterialIndex", component: () => import("@/views/material/index.vue"), meta: { title: "素材管理", roles: ["admin", "shop_admin", "boss", "employee"] } },
      { path: "upload", name: "MaterialUpload", component: () => import("@/views/material/upload.vue"), meta: { title: "素材上传", roles: ["admin", "shop_admin", "boss", "employee"] } },
      { path: "poster", name: "PosterGenerate", component: () => import("@/views/material/poster.vue"), meta: { title: "海报生成", roles: ["admin", "shop_admin", "boss", "employee"] } },
      { path: "templates", name: "MaterialTemplates", component: () => import("@/views/material/templates.vue"), meta: { title: "模板市场", roles: ["admin", "shop_admin", "boss", "employee"] } },
      { path: "review-workflow", name: "ReviewWorkflow", component: () => import("@/views/material/review-workflow.vue"), meta: { title: "审核工作流", roles: ["admin", "shop_admin", "boss"] } },
      { path: "ai-copywriting", name: "AICopywriting", component: () => import("@/views/material/ai-copywriting.vue"), meta: { title: "AI文案", roles: ["admin", "shop_admin", "boss"] } },
      { path: "photo-recognition", name: "PhotoRecognition", component: () => import("@/views/material/photo-recognition.vue"), meta: { title: "拍照识图", roles: ["admin", "shop_admin", "boss"] } },
      { path: "batch-campaign", name: "BatchCampaign", component: () => import("@/views/material/batch-campaign.vue"), meta: { title: "批量营销", roles: ["admin", "shop_admin", "boss"] } },
      { path: "market", name: "MaterialMarket", component: () => import("@/views/material/market.vue"), meta: { title: "素材市场", roles: ["admin", "shop_admin", "boss", "employee"] } },
      { path: "cross-store-share", name: "CrossStoreShare", component: () => import("@/views/material/cross-store-share.vue"), meta: { title: "跨店共享", roles: ["admin", "shop_admin", "boss"] } },
      { path: "share-market", name: "ShareMarket", component: () => import("@/views/material/share-market.vue"), meta: { title: "共享市场", roles: ["admin", "shop_admin", "boss", "employee"] } },
      { path: "tag-manage", name: "TagManage", component: () => import("@/views/material/tag-manage.vue"), meta: { title: "标签管理", roles: ["admin", "shop_admin", "boss"] } },
      { path: "category", name: "CategoryManage", component: () => import("@/views/material/category.vue"), meta: { title: "分类管理", roles: ["admin", "shop_admin", "boss"] } }
    ]
  }
];

const router = createRouter({
  history: createWebHashHistory(),
  routes: [...constantRoutes, ...asyncRoutes]
})

// 路由守卫 - 角色权限检查
router.beforeEach((to, _from, next) => {
  // 不需要认证的路由直接放行
  if (to.meta.requiresAuth === false) {
    next()
    return
  }

  // 获取用户信息 - 同时支持 roles 数组和 role 字符串
  const userInfo = JSON.parse(localStorage.getItem('user-info') || '{}')
  const userRoles = userInfo.roles || []
  const userRole = userInfo.role || (userRoles.length > 0 ? userRoles[0] : '')
  const isLoggedIn = !!userRole

  // 未登录且访问需要认证的页面
  if (!isLoggedIn) {
    next({ name: 'Login', query: { redirect: to.fullPath } })
    return
  }

  // super_admin 拥有所有权限
  if (userRole === 'super_admin') {
    next()
    return
  }

  // 检查角色权限 - 使用 roles 数组进行匹配
  const roles = to.meta.roles as string[] | undefined
  if (roles && roles.length > 0) {
    const hasAccess = userRoles.some((r: string) => roles.includes(r)) || roles.includes(userRole)
    if (!hasAccess) {
      next('/403')
      return
    }
  }

  next()
})

// pure-admin 需要的导出
export { router }

// 不需要显示在导航中的路径
export const remainingPaths = ["/login", "/403", "/404"]

// 常量菜单（用于侧边栏渲染）
export const constantMenus: RouteRecordRaw[] = constantRoutes.filter(
  (r) => r.path !== "/:pathMatch(.*)*"
)

// 重置路由
export const resetRouter = () => {
  asyncRoutes.forEach((route) => {
    const { name } = route
    if (name && router.hasRoute(name)) {
      router.removeRoute(name)
    }
  })
}

export default router;
'''

file_path = r"C:\ai-material-manager-web\web-admin\src\router\index.ts"
os.makedirs(os.path.dirname(file_path), exist_ok=True)
with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
print(f"Written {len(content)} bytes to {file_path}")
