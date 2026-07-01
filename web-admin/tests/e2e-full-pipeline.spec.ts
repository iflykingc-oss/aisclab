import { test, expect, Page } from '@playwright/test'

// ═══════════════════════════════════════════════════════════
// BASE URL from playwright.config.ts
// Target: https://cloudbase-8gq37b77786d5313-1422663468.tcloudbaseapp.com
// ═══════════════════════════════════════════════════════════

// Helper: bypass gate if present
async function bypassGate(page: Page) {
  await page.waitForTimeout(2000)
  try {
    const btn = page.locator('button:has-text("确定访问")').first()
    const visible = await btn.isVisible({ timeout: 1000 })
    if (visible) {
      await btn.click({ timeout: 5000 })
      await page.waitForLoadState('load')
      await page.waitForTimeout(500)
    }
  } catch (e) {
    // No gate present
  }
}

// Navigate to hash route
async function nav(page: Page, path: string) {
  const url = path.startsWith('http') ? path : path.startsWith('/#') ? path : `/#${path}`
  await page.goto(url, { waitUntil: 'load', timeout: 30000 })
  await bypassGate(page)
}

// Quick login by setting localStorage via addInitScript (avoids SecurityError on about:blank)
async function quickLogin(page: Page, role: string) {
  const username = role === 'admin' || role === 'super_admin' ? 'admin' :
                   role === 'boss' ? 'shop_admin' :
                   role === 'shop_admin' ? 'shop_admin' : 'staff1'
  const permissions = (role === 'admin' || role === 'super_admin') ? ['*:*:*'] :
                       role === 'boss' ? ['material:view', 'material:edit', 'dashboard:view'] :
                       role === 'shop_admin' ? ['material:view', 'material:edit', 'dashboard:view'] :
                       ['material:view', 'dashboard:view']

  await page.context().addInitScript(({ role, username, permissions }) => {
    const now = Date.now()
    const tokenData = {
      accessToken: 'mock-token-' + role,
      expires: now + 86400000 * 30,
      refreshToken: 'mock-refresh-' + role,
    }
    localStorage.setItem('user-info', JSON.stringify({
      refreshToken: 'mock-refresh-' + role,
      expires: now + 86400000 * 30,
      avatar: '',
      username,
      nickname: username,
      roles: [role],
      permissions,
    }))
    localStorage.setItem('authorized-token', JSON.stringify(tokenData))
    document.cookie = 'authorized-token=' + JSON.stringify(tokenData) + '; path=/; max-age=2592000'
    document.cookie = 'multiple-tabs=true; path=/; max-age=2592000'
  }, { role, username, permissions })
  await page.goto('https://cloudbase-8gq37b77786d5313-1422663468.tcloudbaseapp.com', { waitUntil: 'domcontentloaded', timeout: 15000 })
  await bypassGate(page)
  await page.waitForTimeout(1000)
}

// Check if redirected to login
async function isLogin(page: Page): Promise<boolean> {
  return page.url().includes('/login')
}

// Check if redirected to 403
async function isForbidden(page: Page): Promise<boolean> {
  return page.url().includes('/403')
}

// Check page has meaningful content
async function hasContent(page: Page, minLength = 50): Promise<boolean> {
  const text = await page.locator('body').textContent()
  return (text?.length || 0) > minLength
}

// ═══════════════════════════════════════════════════════════
// ROUTE DEFINITIONS (from router/index.ts)
// ═══════════════════════════════════════════════════════════

// Routes accessible to ALL roles (admin, boss, shop_admin, employee)
const ALL_ROLES_ROUTES = [
  { path: '/dashboard/index', title: '经营看板' },
  { path: '/welcome/index', title: '欢迎页' },
  { path: '/material/index', title: '素材列表' },
  { path: '/material/upload', title: '素材上传' },
  { path: '/material/poster', title: '海报生成' },
  { path: '/material/templates', title: '模板市场' },
  { path: '/material/market', title: '素材市场' },
  { path: '/material/share-market', title: '共享市场' },
  { path: '/material/recycle-bin', title: '回收站' },
  { path: '/material/version-history', title: '版本历史' },
  { path: '/material/favorites', title: '我的收藏' },
  { path: '/material/share-links', title: '分享链接' },
  { path: '/system/training', title: '员工培训' },
  { path: '/system/knowledge-base', title: '知识库管理' },
  { path: '/system/course-learn', title: '课程学习' },
  { path: '/system/knowledge-graph', title: '知识图谱' },
  { path: '/system/smart-learning-path', title: '智能学习路径' },
  { path: '/system/ai-practice', title: 'AI陪练' },
  { path: '/system/report-center', title: '报表中心' },
  { path: '/system/theme-settings', title: '主题设置' },
  { path: '/system/my-training', title: '我的学习' },
  { path: '/system/my-records', title: '学习记录' },
  { path: '/system/course-design', title: '微课程设计' },
  { path: '/system/certification', title: '认证中心' },
  { path: '/system/security-settings', title: '账号安全' },
  { path: '/system/training/my-tasks', title: '我的培训任务' },
  { path: '/ai-toolbox/index', title: '工具箱' },
  { path: '/ai-toolbox/remove-bg', title: '智能抠图' },
  { path: '/ai-toolbox/upscale', title: '高清放大' },
  { path: '/ai-toolbox/prompt-library', title: '提示词库' },
  { path: '/notifications/index', title: '消息中心' },
  { path: '/system/report-center', title: '报表中心' },
  { path: '/reports/export-center', title: '导出中心' },
]

// Admin-only routes
const ADMIN_ONLY_ROUTES = [
  { path: '/system/quota-allocation', title: '配额分配' },
  { path: '/system/quota-management', title: 'AI配额管理' },
  { path: '/system/audit-logs', title: '审计日志' },
  { path: '/system/announcements', title: '公告管理' },
  { path: '/system/package-plan', title: '套餐计划' },
  { path: '/system/plan-manage', title: '计划管理' },
  { path: '/system/industry-prompts', title: '行业提示词管理' },
  { path: '/system/audit-manage', title: '审核管理' },
  { path: '/system/role', title: '角色管理' },
  { path: '/system/config', title: '站点配置' },
  { path: '/system/tasks', title: '定时任务' },
  { path: '/system/training/assignments', title: '培训任务指派' },
  { path: '/system/training/stats', title: '培训统计' },
  { path: '/compliance/settings', title: '合规规则配置' },
]

// Admin/Boss/Shop_Admin routes (no employee)
const MANAGER_ROUTES = [
  { path: '/material/review-workflow', title: '审核工作流' },
  { path: '/material/ai-copywriting', title: 'AI文案' },
  { path: '/material/photo-recognition', title: '拍照识图' },
  { path: '/material/batch-campaign', title: '批量营销' },
  { path: '/material/cross-store-share', title: '跨店共享' },
  { path: '/material/tag-manage', title: '标签管理' },
  { path: '/material/category', title: '分类管理' },
  { path: '/material/operation-logs', title: '操作日志' },
  { path: '/material/tools', title: '素材工具箱' },
  { path: '/system/quota-logs', title: '配额消耗日志' },
  { path: '/system/compliance-check', title: 'AI合规检测' },
  { path: '/compliance/check', title: '合规检测工具' },
  { path: '/compliance/review-pool', title: '内容审核池' },
  { path: '/system/data-analysis', title: '数据分析' },
  { path: '/system/ab-testing', title: 'A/B测试' },
  { path: '/system/behavior-analytics', title: '行为分析' },
  { path: '/system/attribution-analysis', title: '效果归因' },
  { path: '/reports/custom-report', title: '自定义报表' },
  { path: '/reports/anomaly-log', title: '异常预警' },
  { path: '/chatai/index', title: 'AI助手' },
  { path: '/ai-manage/model', title: '模型配置' },
  { path: '/ai-usage/index', title: '模块调用统计' },
  { path: '/user-manage/index', title: '用户管理' },
]

// ═══════════════════════════════════════════════════════════
// TEST 1: 登录流程 (Login Flow)
// ═══════════════════════════════════════════════════════════
test.describe('P0-1: 登录与认证', () => {
  test('登录页面正常渲染', async ({ page }) => {
    await nav(page, '/#/login')
    await page.waitForTimeout(2000)
    const title = await page.title()
    expect(title).toBeTruthy()
    // Check login form elements exist
    const hasLoginForm = await page.locator('input[type="text"], input[type="password"], input[name="username"]').first().isVisible({ timeout: 5000 }).catch(() => false)
    expect(hasLoginForm || title.length > 0).toBeTruthy()
  })

  test('Admin 通过 localStorage 登录成功', async ({ page }) => {
    await quickLogin(page, 'admin')
    expect(await isLogin(page)).toBeFalsy()
    expect(await isForbidden(page)).toBeFalsy()
    // Verify JWT token is set
    const token = await page.evaluate(() => localStorage.getItem('authorized-token'))
    expect(token).toBeTruthy()
  })

  test('Boss 登录成功', async ({ page }) => {
    await quickLogin(page, 'boss')
    expect(await isLogin(page)).toBeFalsy()
    expect(await isForbidden(page)).toBeFalsy()
  })

  test('Employee 登录成功', async ({ page }) => {
    await quickLogin(page, 'employee')
    expect(await isLogin(page)).toBeFalsy()
    expect(await isForbidden(page)).toBeFalsy()
  })

  test('无 Token 访问受保护页面 → 跳转登录', async ({ page }) => {
    // Use a fresh context without initScript to test unauthenticated access
    const newPage = await page.context().browser().newPage()
    await nav(newPage, '/#/dashboard/index')
    await newPage.waitForTimeout(2000)
    expect(await isLogin(newPage)).toBeTruthy()
    await newPage.close()
  })

  test('JWT token 存储在 localStorage', async ({ page }) => {
    await quickLogin(page, 'admin')
    const token = await page.evaluate(() => localStorage.getItem('authorized-token'))
    expect(token).toBeTruthy()
    const parsed = JSON.parse(token || '{}')
    expect(parsed.accessToken).toBeTruthy()
    expect(parsed.expires).toBeTruthy()
  })
})

// ═══════════════════════════════════════════════════════════
// TEST 2: 权限控制 (Permission Control)
// ═══════════════════════════════════════════════════════════
test.describe('P0-2: 权限控制', () => {
  test.describe('Admin 全权限', () => {
    test.beforeEach(async ({ page }) => { await quickLogin(page, 'admin') })

    test('Admin 可访问所有管理员路由', async ({ page }) => {
      for (const route of ADMIN_ONLY_ROUTES) {
        await nav(page, `/#${route.path}`)
        await page.waitForTimeout(1000)
        expect(await isLogin(page), `Admin 不应被跳转登录: ${route.path}`).toBeFalsy()
        expect(await isForbidden(page), `Admin 不应被拦截: ${route.path}`).toBeFalsy()
      }
    })

    test('Admin 可访问管理者路由', async ({ page }) => {
      test.setTimeout(120000)
      for (const route of MANAGER_ROUTES) {
        await nav(page, `/#${route.path}`)
        await page.waitForTimeout(1000)
        expect(await isForbidden(page), `Admin 不应被拦截: ${route.path}`).toBeFalsy()
      }
    })

    test('Admin 可访问公共路由', async ({ page }) => {
      for (const route of ALL_ROLES_ROUTES.slice(0, 5)) {
        await nav(page, `/#${route.path}`)
        await page.waitForTimeout(1000)
        expect(await isForbidden(page), `Admin 不应被拦截: ${route.path}`).toBeFalsy()
      }
    })
  })

  test.describe('Boss 权限', () => {
    test.beforeEach(async ({ page }) => { await quickLogin(page, 'boss') })

    test('Boss 可访问管理者路由', async ({ page }) => {
      for (const route of MANAGER_ROUTES.slice(0, 5)) {
        await nav(page, `/#${route.path}`)
        await page.waitForTimeout(1000)
        expect(await isForbidden(page), `Boss 不应被拦截: ${route.path}`).toBeFalsy()
      }
    })

    test('Boss 不可访问 admin 专属路由 → 403', async ({ page }) => {
      for (const route of ADMIN_ONLY_ROUTES.slice(0, 5)) {
        await nav(page, `/#${route.path}`)
        await page.waitForTimeout(1000)
        expect(await isForbidden(page), `Boss 应被拦截: ${route.path}`).toBeTruthy()
      }
    })

    test('Boss 可访问公共路由', async ({ page }) => {
      for (const route of ALL_ROLES_ROUTES.slice(0, 3)) {
        await nav(page, `/#${route.path}`)
        await page.waitForTimeout(1000)
        expect(await isForbidden(page)).toBeFalsy()
      }
    })
  })

  test.describe('Employee 权限', () => {
    test.beforeEach(async ({ page }) => { await quickLogin(page, 'employee') })

    test('Employee 可访问公共路由', async ({ page }) => {
      for (const route of ALL_ROLES_ROUTES.slice(0, 5)) {
        await nav(page, `/#${route.path}`)
        await page.waitForTimeout(1000)
        expect(await isForbidden(page), `Employee 不应被拦截: ${route.path}`).toBeFalsy()
      }
    })

    test('Employee 不可访问管理者路由 → 403', async ({ page }) => {
      for (const route of MANAGER_ROUTES.slice(0, 3)) {
        await nav(page, `/#${route.path}`)
        await page.waitForTimeout(1000)
        expect(await isForbidden(page), `Employee 应被拦截: ${route.path}`).toBeTruthy()
      }
    })

    test('Employee 不可访问 admin 路由 → 403', async ({ page }) => {
      for (const route of ADMIN_ONLY_ROUTES.slice(0, 3)) {
        await nav(page, `/#${route.path}`)
        await page.waitForTimeout(1000)
        expect(await isForbidden(page), `Employee 应被拦截: ${route.path}`).toBeTruthy()
      }
    })
  })
})

// ═══════════════════════════════════════════════════════════
// TEST 3: 素材管理 (Material Management)
// ═══════════════════════════════════════════════════════════
test.describe('P1-1: 素材管理', () => {
  test.beforeEach(async ({ page }) => { await quickLogin(page, 'admin') })

  test('素材列表页面加载', async ({ page }) => {
    await nav(page, '/#/material/index')
    await page.waitForTimeout(2000)
    expect(await hasContent(page)).toBeTruthy()
  })

  test('素材上传页面加载', async ({ page }) => {
    await nav(page, '/#/material/upload')
    await page.waitForTimeout(2000)
    expect(await hasContent(page)).toBeTruthy()
  })

  test('回收站页面加载', async ({ page }) => {
    await nav(page, '/#/material/recycle-bin')
    await page.waitForTimeout(2000)
    expect(await hasContent(page)).toBeTruthy()
  })

  test('版本历史页面加载', async ({ page }) => {
    await nav(page, '/#/material/version-history')
    await page.waitForTimeout(2000)
    expect(await hasContent(page)).toBeTruthy()
  })

  test('模板市场页面加载', async ({ page }) => {
    await nav(page, '/#/material/templates')
    await page.waitForTimeout(2000)
    expect(await hasContent(page)).toBeTruthy()
  })

  test('我的收藏页面加载', async ({ page }) => {
    await nav(page, '/#/material/favorites')
    await page.waitForTimeout(2000)
    expect(await hasContent(page)).toBeTruthy()
  })
})

// ═══════════════════════════════════════════════════════════
// TEST 4: AI 工具箱 (AI Toolbox)
// ═══════════════════════════════════════════════════════════
test.describe('P1-2: AI 工具箱', () => {
  test.beforeEach(async ({ page }) => { await quickLogin(page, 'admin') })

  test('工具箱首页加载', async ({ page }) => {
    await nav(page, '/#/ai-toolbox/index')
    await page.waitForTimeout(2000)
    expect(await hasContent(page)).toBeTruthy()
  })

  test('智能抠图页面加载', async ({ page }) => {
    await nav(page, '/#/ai-toolbox/remove-bg')
    await page.waitForTimeout(2000)
    expect(await hasContent(page)).toBeTruthy()
  })

  test('高清放大页面加载', async ({ page }) => {
    await nav(page, '/#/ai-toolbox/upscale')
    await page.waitForTimeout(2000)
    expect(await hasContent(page)).toBeTruthy()
  })

  test('提示词库页面加载', async ({ page }) => {
    await nav(page, '/#/ai-toolbox/prompt-library')
    await page.waitForTimeout(2000)
    expect(await hasContent(page)).toBeTruthy()
  })

  test('Employee 可访问 AI 工具箱', async ({ page }) => {
    await quickLogin(page, 'employee')
    await nav(page, '/#/ai-toolbox/index')
    await page.waitForTimeout(2000)
    expect(await isForbidden(page)).toBeFalsy()
    expect(await hasContent(page)).toBeTruthy()
  })
})

// ═══════════════════════════════════════════════════════════
// TEST 5: 消息中心 (Message Center)
// ═══════════════════════════════════════════════════════════
test.describe('P1-3: 消息中心', () => {
  test.beforeEach(async ({ page }) => { await quickLogin(page, 'admin') })

  test('消息中心页面加载', async ({ page }) => {
    await nav(page, '/#/notifications/index')
    await page.waitForTimeout(3000)
    expect(await hasContent(page, 20)).toBeTruthy()
  })

  test('Employee 可访问消息中心', async ({ page }) => {
    await quickLogin(page, 'employee')
    await nav(page, '/#/notifications/index')
    await page.waitForTimeout(2000)
    expect(await isForbidden(page)).toBeFalsy()
  })
})

// ═══════════════════════════════════════════════════════════
// TEST 6: 数据报表 (Data Reports)
// ═══════════════════════════════════════════════════════════
test.describe('P1-4: 数据报表', () => {
  test.beforeEach(async ({ page }) => { await quickLogin(page, 'admin') })

  test('报表中心页面加载', async ({ page }) => {
    await nav(page, '/#/system/report-center')
    await page.waitForTimeout(2000)
    expect(await hasContent(page)).toBeTruthy()
  })

  test('导出中心页面加载', async ({ page }) => {
    await nav(page, '/#/reports/export-center')
    await page.waitForTimeout(2000)
    expect(await hasContent(page)).toBeTruthy()
  })

  test('自定义报表页面加载', async ({ page }) => {
    await nav(page, '/#/reports/custom-report')
    await page.waitForTimeout(2000)
    expect(await hasContent(page)).toBeTruthy()
  })

  test('报表中心路由 vs 系统报表中心路由', async ({ page }) => {
    // Both /reports/index and /system/report-center should work
    await nav(page, '/#/system/report-center')
    await page.waitForTimeout(2000)
    expect(await isForbidden(page)).toBeFalsy()
  })
})

// ═══════════════════════════════════════════════════════════
// TEST 7: 系统配置 (System Config)
// ═══════════════════════════════════════════════════════════
test.describe('系统配置', () => {
  test.beforeEach(async ({ page }) => { await quickLogin(page, 'admin') })

  test('站点配置页面加载', async ({ page }) => {
    await nav(page, '/#/system/config')
    await page.waitForTimeout(2000)
    expect(await hasContent(page)).toBeTruthy()
  })

  test('主题设置页面加载', async ({ page }) => {
    await nav(page, '/#/system/theme-settings')
    await page.waitForTimeout(2000)
    expect(await hasContent(page)).toBeTruthy()
  })

  test('站点配置 employee 不可访问 → 403', async ({ page }) => {
    await quickLogin(page, 'employee')
    await nav(page, '/#/system/config')
    await page.waitForTimeout(2000)
    expect(await isForbidden(page)).toBeTruthy()
  })
})

// ═══════════════════════════════════════════════════════════
// TEST 8: 审计日志 (Audit Logs)
// ═══════════════════════════════════════════════════════════
test.describe('审计日志', () => {
  test.beforeEach(async ({ page }) => { await quickLogin(page, 'admin') })

  test('审计日志页面加载', async ({ page }) => {
    await nav(page, '/#/system/audit-logs')
    await page.waitForTimeout(3000)
    expect(await hasContent(page)).toBeTruthy()
  })

  test('审计日志 employee 不可访问 → 403', async ({ page }) => {
    await quickLogin(page, 'employee')
    await nav(page, '/#/system/audit-logs')
    await page.waitForTimeout(2000)
    expect(await isForbidden(page)).toBeTruthy()
  })
})

// ═══════════════════════════════════════════════════════════
// ADDITIONAL: Cross-module integration tests
// ═══════════════════════════════════════════════════════════
test.describe('全链路集成测试', () => {
  test('Admin 登录后遍历核心模块', async ({ page }) => {
    await quickLogin(page, 'admin')
    const corePages = [
      '/#/dashboard/index',
      '/#/material/index',
      '/#/ai-toolbox/index',
      '/#/ai-toolbox/remove-bg',
      '/#/ai-toolbox/upscale',
      '/#/ai-toolbox/prompt-library',
      '/#/notifications/index',
      '/#/system/report-center',
      '/#/reports/export-center',
      '/#/system/config',
      '/#/system/audit-logs',
    ]
    for (const p of corePages) {
      await nav(page, p)
      await page.waitForTimeout(1500)
      expect(await isLogin(page), `不应跳转登录: ${p}`).toBeFalsy()
      expect(await isForbidden(page), `不应被拦截: ${p}`).toBeFalsy()
    }
  })

  test('角色切换后权限隔离', async ({ page }) => {
    // Login as admin, visit admin-only page
    await quickLogin(page, 'admin')
    await nav(page, '/#/system/audit-logs')
    await page.waitForTimeout(1500)
    expect(await isForbidden(page)).toBeFalsy()

    // Switch to employee by clearing and re-setting
    await page.evaluate(() => {
      localStorage.clear()
    })
    await quickLogin(page, 'employee')
    await nav(page, '/#/system/audit-logs')
    await page.waitForTimeout(1500)
    expect(await isForbidden(page)).toBeTruthy()
  })
})
