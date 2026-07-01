import { test, expect, Page } from '@playwright/test'

// ═══════════════════════════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════════════════════════
async function bypassGate(page: Page) {
  await page.waitForTimeout(2000)
  const btn = page.locator('button:has-text("确定访问")').first()
  const visible = await btn.isVisible({ timeout: 1000 }).catch(() => false)
  if (visible) {
    await btn.click({ timeout: 5000 }).catch(() => {})
    await page.waitForLoadState('load')
    await page.waitForTimeout(500)
  }
}

async function nav(page: Page, path: string) {
  const hashPath = path.startsWith('/#') ? path : `/#${path}`
  await page.goto(hashPath, { waitUntil: 'load' })
  await bypassGate(page)
}

async function quickLogin(page: Page, role: string) {
  await nav(page, '/')
  const username = role === 'admin' ? 'admin' : 'staff1'
  await page.evaluate(({ role, username }) => {
    localStorage.setItem('user-info', JSON.stringify({
      refreshToken: 'mock-token', expires: Date.now() + 86400000,
      avatar: '', username, nickname: username,
      roles: [role], permissions: role === 'admin' ? ['*:*:*'] : [], shop_id: ''
    }))
    document.cookie = 'authorized-token=mock-token; path=/; max-age=86400'
    document.cookie = 'multiple-tabs=true; path=/; max-age=86400'
  }, { role, username })
  await nav(page, '/')
}

async function isForbidden(page: Page): Promise<boolean> {
  return page.url().includes('/403')
}

async function isLogin(page: Page): Promise<boolean> {
  return page.url().includes('/login')
}

// ═══════════════════════════════════════════════════════════
// ROUTE LIST (based on ACTUAL route definitions in router/index.ts)
// Roles: super_admin, admin, boss, shop_admin, employee, staff
// Test: admin = represents admin/boss/shop_admin
//       employee = represents employee/staff
// ═══════════════════════════════════════════════════════════
const ALL_ROUTES = [
  // Dashboard & Welcome - all roles
  { path: '/dashboard', title: '经营看板', allowEmployee: true },
  { path: '/welcome', title: '欢迎页', allowEmployee: true },
  
  // Material routes - basic features employee can access
  { path: '/material/index', title: '素材管理', allowEmployee: true },
  { path: '/material/upload', title: '素材上传', allowEmployee: true },
  { path: '/material/poster', title: '海报生成', allowEmployee: true },
  { path: '/material/templates', title: '模板市场', allowEmployee: true },
  { path: '/material/market', title: '素材市场', allowEmployee: true },
  { path: '/material/share-market', title: '共享市场', allowEmployee: true },
  
  // Material routes - advanced features admin only
  { path: '/material/review-workflow', title: '审核工作流', allowEmployee: false },
  { path: '/material/ai-copywriting', title: 'AI文案', allowEmployee: false },
  { path: '/material/photo-recognition', title: '拍照识图', allowEmployee: false },
  { path: '/material/batch-campaign', title: '批量营销', allowEmployee: false },
  { path: '/material/cross-store-share', title: '跨店共享', allowEmployee: false },
  { path: '/material/tag-manage', title: '标签管理', allowEmployee: false },
  { path: '/material/category', title: '分类管理', allowEmployee: false },
  
  // System routes - employee can access
  { path: '/system/training', title: '员工培训', allowEmployee: true },
  { path: '/system/knowledge-base', title: '知识库管理', allowEmployee: true },
  { path: '/system/course-learn', title: '课程学习', allowEmployee: true },
  { path: '/system/knowledge-graph', title: '知识图谱', allowEmployee: true },
  { path: '/system/smart-learning-path', title: '智能学习路径', allowEmployee: true },
  { path: '/system/ai-practice', title: 'AI陪练', allowEmployee: true },
  { path: '/system/report-center', title: '报表中心', allowEmployee: true },
  { path: '/system/theme-settings', title: '主题设置', allowEmployee: true },
  { path: '/system/my-training', title: '我的学习', allowEmployee: true },
  { path: '/system/my-records', title: '学习记录', allowEmployee: true },
  { path: '/system/course-design', title: '微课程设计', allowEmployee: true },
  { path: '/system/certification', title: '认证中心', allowEmployee: true },
  
  // System routes - admin only
  { path: '/system/quota-allocation', title: '配额分配', allowEmployee: false },
  { path: '/system/audit-logs', title: '审计日志', allowEmployee: false },
  { path: '/system/announcements', title: '公告管理', allowEmployee: false },
  { path: '/system/package-plan', title: '套餐计划', allowEmployee: false },
  { path: '/system/plan-manage', title: '计划管理', allowEmployee: false },
  { path: '/system/industry-prompts', title: '行业提示词管理', allowEmployee: false },
  { path: '/system/audit-manage', title: '审核管理', allowEmployee: false },
  { path: '/system/role', title: '角色管理', allowEmployee: false },
  
  // System routes - admin/shop_admin/boss
  { path: '/system/compliance-check', title: 'AI合规检测', allowEmployee: false },
  { path: '/system/data-analysis', title: '数据分析', allowEmployee: false },
  { path: '/system/ab-testing', title: 'A/B测试', allowEmployee: false },
  { path: '/system/behavior-analytics', title: '行为分析', allowEmployee: false },
  { path: '/system/attribution-analysis', title: '效果归因', allowEmployee: false },
]

// ═══════════════════════════════════════════════════════════
// TESTS
// ═══════════════════════════════════════════════════════════
test.describe('1. 登录与认证', () => {
  test('登录页面正常渲染', async ({ page }) => {
    await nav(page, '/login')
    const title = await page.title()
    expect(title).toContain('AI')
  })

  test('Admin 登录成功', async ({ page }) => {
    await quickLogin(page, 'admin')
    expect(await isLogin(page)).toBeFalsy()
    expect(await isForbidden(page)).toBeFalsy()
  })

  test('Employee 登录成功', async ({ page }) => {
    await quickLogin(page, 'employee')
    expect(await isLogin(page)).toBeFalsy()
    expect(await isForbidden(page)).toBeFalsy()
  })
})

test.describe('2. Admin 全页面访问', () => {
  test.beforeEach(async ({ page }) => { await quickLogin(page, 'admin') })

  for (const route of ALL_ROUTES) {
    test(`Admin 可访问 ${route.path} (${route.title})`, async ({ page }) => {
      await nav(page, route.path)
      expect(await isForbidden(page)).toBeFalsy()
      expect(await isLogin(page)).toBeFalsy()
    })
  }
})

test.describe('3. Employee 权限验证', () => {
  test.beforeEach(async ({ page }) => { await quickLogin(page, 'employee') })

  // Employee 可访问的页面
  for (const route of ALL_ROUTES.filter(r => r.allowEmployee)) {
    test(`Employee 可访问 ${route.path} (${route.title})`, async ({ page }) => {
      await nav(page, route.path)
      expect(await isForbidden(page), `Employee 不应被拦截 ${route.path}`).toBeFalsy()
      expect(await isLogin(page)).toBeFalsy()
    })
  }

  // Employee 不应访问的页面（应被拦截到 403）
  for (const route of ALL_ROUTES.filter(r => !r.allowEmployee)) {
    test(`Employee 应被拦截 ${route.path} (${route.title})`, async ({ page }) => {
      await nav(page, route.path)
      expect(await isForbidden(page), `Employee 未被拦截 ${route.path}`).toBeTruthy()
    })
  }
})

test.describe('4. 核心业务功能', () => {
  test('Dashboard 加载', async ({ page }) => {
    await quickLogin(page, 'admin')
    await nav(page, '/dashboard/index')
    // 等待 Dashboard 关键元素加载（统计卡片或图表）
    await Promise.race([
      page.waitForSelector('.el-card, .el-statistic, [class*="dashboard"]', { timeout: 10000 }).catch(() => {}),
      page.waitForLoadState('networkidle').catch(() => {}),
    ])
    await page.waitForTimeout(2000) // 等待异步数据渲染
    const content = await page.locator('body').textContent()
    expect(content.length).toBeGreaterThan(50)
  })

  test('素材列表加载', async ({ page }) => {
    await quickLogin(page, 'admin')
    await nav(page, '/material/index')
    const content = await page.locator('body').textContent()
    expect(content.length).toBeGreaterThan(50)
  })
})
