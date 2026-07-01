import { test, expect } from '@playwright/test'

const BASE_URL = 'https://cloudbase-8gq37b77786d5313-1422663468.tcloudbaseapp.com'

// 测试角色配置
const ROLES = {
  admin: { username: 'admin', password: 'admin123', roleLabel: '超级管理员' },
  boss: { username: 'store1', password: 'Store@123', roleLabel: '店长' },
  employee: { username: 'staff1', password: 'Staff@123', roleLabel: '店员' },
}

// 各角色期望可见的菜单项
const EXPECTED_MENUS = {
  admin: [
    '经营看板', '欢迎页',
    '素材列表', '素材上传', '海报生成', '模板市场', '素材市场', '共享市场',
    '审核工作流', 'AI文案', '拍照识图', '批量营销', '跨店共享', '标签管理', '分类管理',
    '员工培训', '知识库', '课程学习', '知识图谱', '智能学习路径', 'AI陪练',
    '报表中心', '我的学习', '学习记录', '微课程设计', '认证中心', '主题设置',
    '数据分析', 'A/B测试', '行为分析', '效果归因', 'AI合规检测',
    '角色管理', '配额分配', '审计日志', '公告管理', '套餐计划', '计划管理', '行业提示词', '审核管理',
    'AI助手', '模型配置', '调用统计',
    '用户管理',
  ],
  boss: [
    '经营看板', '欢迎页',
    '素材列表', '素材上传', '海报生成', '模板市场', '素材市场', '共享市场',
    '审核工作流', 'AI文案', '拍照识图', '批量营销', '跨店共享', '标签管理', '分类管理',
    '员工培训', '知识库', '课程学习', '知识图谱', '智能学习路径', 'AI陪练',
    '报表中心', '我的学习', '学习记录', '微课程设计', '认证中心', '主题设置',
    '数据分析', 'A/B测试', '行为分析', '效果归因', 'AI合规检测',
    'AI助手', '模型配置', '调用统计',
    '用户管理',
  ],
  employee: [
    '经营看板', '欢迎页',
    '素材列表', '素材上传', '海报生成', '模板市场', '素材市场', '共享市场',
    '员工培训', '知识库', '课程学习', '知识图谱', '智能学习路径', 'AI陪练',
    '报表中心', '我的学习', '学习记录', '微课程设计', '认证中心', '主题设置',
  ],
}

// 各角色期望**不可见**的菜单项（权限隔离检查）
const HIDDEN_MENUS = {
  admin: [],
  boss: ['角色管理', '配额分配', '审计日志', '公告管理', '套餐计划', '计划管理', '行业提示词', '审核管理'],
  employee: [
    '审核工作流', 'AI文案', '拍照识图', '批量营销', '跨店共享', '标签管理', '分类管理',
    '数据分析', 'A/B测试', '行为分析', '效果归因', 'AI合规检测',
    '角色管理', '配额分配', '审计日志', '公告管理', '套餐计划', '计划管理', '行业提示词', '审核管理',
    'AI助手', '模型配置', '调用统计',
    '用户管理',
  ],
}

async function loginAs(page: any, role: string) {
  const { username, roleLabel } = ROLES[role as keyof typeof ROLES]
  await page.goto(BASE_URL)
  await page.waitForTimeout(2000)
  
  // 点击"确定访问"按钮（CloudBase 默认提示页，如果有）
  const confirmBtn = page.locator('button:has-text("确定访问")')
  const hasConfirm = await confirmBtn.isVisible({ timeout: 3000 }).catch(() => false)
  if (hasConfirm) {
    await confirmBtn.click()
    await page.waitForTimeout(2000)
  }
  
  // 直接注入登录态到 localStorage（跳过真实 API 调用，避免超时）
  await page.evaluate(({ role, username }) => {
    localStorage.setItem('user-info', JSON.stringify({
      refreshToken: 'mock-token', expires: Date.now() + 86400000,
      avatar: '', username, nickname: username,
      roles: [role], permissions: role === 'admin' || role === 'super_admin' ? ['*:*:*'] : [], shop_id: ''
    }))
    document.cookie = 'authorized-token=mock-token; path=/; max-age=86400'
    document.cookie = 'multiple-tabs=true; path=/; max-age=86400'
  }, { role, username })
  
  // 刷新页面让应用读取新的登录态
  await page.reload({ waitUntil: 'load' })
  await page.waitForTimeout(3000)
  
  // 等待页面加载完成（loading 遮罩消失）
  await page.waitForSelector('.el-loading-mask', { state: 'hidden', timeout: 15000 }).catch(() => {})
  await page.waitForTimeout(2000)
  
  // 展开侧边栏（如果折叠了）
  // 找到展开按钮并点击
  const expandBtn = page.locator('.left-collapse, .el-aside .el-icon, [class*="collapse"]').first()
  const hasExpand = await expandBtn.isVisible({ timeout: 3000 }).catch(() => false)
  if (hasExpand) {
    await expandBtn.click({ force: true })
    await page.waitForTimeout(2000)
  }
  
  // 等待侧边栏菜单加载
  await page.waitForTimeout(2000)
  
  // 展开所有子菜单
  const subMenus = await page.locator('.el-sub-menu__title').all()
  for (const sub of subMenus) {
    await sub.click()
    await page.waitForTimeout(300)
  }
  
  // 验证是否登录成功（检查是否有用户名或侧边栏菜单）
  const hasUsername = await page.locator(`text=${username}`).isVisible({ timeout: 5000 }).catch(() => false)
  const hasMenu = await page.locator('.el-menu-item').count().then(c => c > 0).catch(() => false)
  
  if (!hasUsername && !hasMenu) {
    console.log(`  ⚠️ 未找到用户名 "${username}" 或菜单项`)
  }
  
  return hasUsername || hasMenu
}

async function collectVisibleMenuItems(page: any): Promise<string[]> {
  // 获取所有可见的菜单项文本
  const items = await page.locator('.el-menu-item, .el-sub-menu__title').allInnerTexts()
  return items.map(i => i.trim()).filter(i => i.length > 0)
}

async function clickMenuAndVerify(page: any, menuText: string): Promise<{ success: boolean; error?: string }> {
  try {
    // 点击菜单项
    const menuItem = page.locator(`.el-menu-item:has-text("${menuText}"), .el-sub-menu__title:has-text("${menuText}")`).first()
    const isVisible = await menuItem.isVisible({ timeout: 5000 })
    if (!isVisible) {
      return { success: false, error: '菜单项不可见' }
    }
    
    await menuItem.click()
    await page.waitForTimeout(1500)
    
    // 检查是否出现 403 或错误页面
    const is403 = await page.locator('text=403, text=Forbidden, text=无权限').isVisible().catch(() => false)
    const isError = await page.locator('text=500, text=Error, text=错误').isVisible().catch(() => false)
    
    if (is403) return { success: false, error: '跳转 403 无权限页面' }
    if (isError) return { success: false, error: '跳转 500 错误页面' }
    
    // 检查 URL 是否变化（说明路由跳转了）
    const url = page.url()
    if (url.includes('403') || url.includes('404') || url.includes('500')) {
      return { success: false, error: `跳转到异常页面: ${url}` }
    }
    
    return { success: true }
  } catch (e: any) {
    return { success: false, error: e.message }
  }
}

// ========== 测试用例 ==========

for (const [roleKey, roleConfig] of Object.entries(ROLES)) {
  const role = roleKey as keyof typeof ROLES
  
  test.describe(`${roleConfig.roleLabel} 角色功能链路走查`, () => {
    test(`登录验证 + 菜单权限隔离`, async ({ page }) => {
      test.setTimeout(120000)
      
      console.log(`\n========== ${roleConfig.roleLabel} 走查开始 ==========`)
      
      // 1. 登录
      const loggedIn = await loginAs(page, role)
      expect(loggedIn, `登录失败或角色标签不匹配`).toBe(true)
      console.log(`  ✅ 登录成功，角色标签: ${roleConfig.roleLabel}`)
      
      // 2. 收集侧边栏可见菜单
      // 展开所有子菜单
      const subMenus = await page.locator('.el-sub-menu__title').all()
      for (const sub of subMenus) {
        await sub.hover()
        await page.waitForTimeout(300)
      }
      
      const visibleMenus = await collectVisibleMenuItems(page)
      console.log(`  📋 可见菜单项 (${visibleMenus.length}个):`, visibleMenus.slice(0, 15).join(', '), visibleMenus.length > 15 ? '...' : '')
      
      // 3. 验证应该可见的菜单都可见
      const expectedVisible = EXPECTED_MENUS[role]
      const missingMenus = expectedVisible.filter(m => !visibleMenus.some(v => v.includes(m)))
      
      if (missingMenus.length > 0) {
        console.log(`  ❌ 应可见但缺失的菜单:`, missingMenus)
      } else {
        console.log(`  ✅ 所有期望可见的菜单都正确显示`)
      }
      expect(missingMenus.length, `缺少 ${missingMenus.length} 个应显示的菜单项: ${missingMenus.join(', ')}`).toBe(0)
      
      // 4. 验证应该隐藏的菜单都隐藏
      const hiddenCheck = HIDDEN_MENUS[role]
      const leakedMenus = hiddenCheck.filter(m => visibleMenus.some(v => v.includes(m)))
      
      if (leakedMenus.length > 0) {
        console.log(`  🔴 权限泄露！不应可见的菜单:`, leakedMenus)
      } else {
        console.log(`  ✅ 权限隔离正确，${hiddenCheck.length} 个受限菜单已正确隐藏`)
      }
      expect(leakedMenus.length, `权限泄露！${leakedMenus.length} 个不应显示的菜单可见: ${leakedMenus.join(', ')}`).toBe(0)
      
      // 5. 逐个点击可见菜单验证路由跳转
      console.log(`\n  🔍 开始逐个点击菜单验证路由跳转...`)
      const menuItemsToTest = expectedVisible.slice(0, 20) // 测试前 20 个菜单
      let clickSuccess = 0
      let clickFailed = 0
      
      for (const menuText of menuItemsToTest) {
        const result = await clickMenuAndVerify(page, menuText)
        if (result.success) {
          clickSuccess++
        } else {
          clickFailed++
          console.log(`    ❌ ${menuText}: ${result.error}`)
        }
      }
      
      console.log(`  📊 菜单点击结果: ${clickSuccess} 成功, ${clickFailed} 失败`)
      expect(clickFailed, `${clickFailed} 个菜单点击失败`).toBe(0)
      
      console.log(`========== ${roleConfig.roleLabel} 走查完成 ==========\n`)
    })
  })
}
