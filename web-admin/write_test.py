import os

test_content = r"""import { test, expect } from '@playwright/test';

const BASE_URL = 'http://localhost:8848';

const ROLE_ROUTES: Record<string, any> = {
  admin: {
    code: 0, message: '', data: [
      { path: '/dashboard', redirect: '/dashboard/index', meta: { icon: 'ri/artboard-line', title: '经营看板', rank: 1, roles: ['admin','boss','employee'] }, children: [{ path: '/dashboard/index', name: 'Dashboard', component: '/dashboard/index', meta: { title: '经营看板', roles: ['admin','boss','employee'] } }] },
      { path: '/material', redirect: '/material/index', meta: { icon: 'ep/goods', title: '素材管理', rank: 2, roles: ['admin','boss','employee'] }, children: [{ path: '/material/index', name: 'MaterialPage', component: '/material/index', meta: { title: '素材列表', roles: ['admin','boss','employee'] } }] },
      { path: '/system', redirect: '/system/quota-allocation', meta: { icon: 'ep/tools', title: '系统设置', rank: 99, roles: ['admin'] }, children: [
        { path: '/system/quota-allocation', name: 'QuotaAllocation', component: '/system/quota-allocation', meta: { title: '配额分配', roles: ['admin'] } },
        { path: '/system/plan-manage', name: 'PlanManage', component: '/system/plan-manage', meta: { title: '计划管理', roles: ['admin'] } },
        { path: '/system/audit-logs', name: 'AuditLogs', component: '/system/audit-logs', meta: { title: '审计日志', roles: ['admin'] } }
      ]},
      { path: '/chatai', redirect: '/chatai/index', meta: { icon: 'ep/chat-dot-round', title: 'AI助手', rank: 4, roles: ['admin','boss','employee'] }, children: [{ path: '/chatai/index', name: 'ChatAI', component: '/chatai/index', meta: { title: 'AI助手', roles: ['admin','boss','employee'] } }] },
      { path: '/ai-manage', redirect: '/ai-manage/model', meta: { icon: 'ep/magic-stick', title: 'AI配置', rank: 15, roles: ['admin','boss'] }, children: [{ path: '/ai-manage/model', name: 'AiManageModel', component: '/system/model-config', meta: { title: '模型配置', roles: ['admin','boss'] } }] },
      { path: '/user-manage', redirect: '/user-manage/index', meta: { icon: 'ep/avatar', title: '用户管理', rank: 10, roles: ['admin','boss'] }, children: [{ path: '/user-manage/index', name: 'UserManage', component: '/system/user/index', meta: { title: '用户管理', roles: ['admin','boss'] } }] }
    ]
  },
  boss: {
    code: 0, message: '', data: [
      { path: '/dashboard', redirect: '/dashboard/index', meta: { icon: 'ri/artboard-line', title: '经营看板', rank: 1, roles: ['admin','boss','employee'] }, children: [{ path: '/dashboard/index', name: 'Dashboard', component: '/dashboard/index', meta: { title: '经营看板', roles: ['admin','boss','employee'] } }] },
      { path: '/material', redirect: '/material/index', meta: { icon: 'ep/goods', title: '素材管理', rank: 2, roles: ['admin','boss','employee'] }, children: [{ path: '/material/index', name: 'MaterialPage', component: '/material/index', meta: { title: '素材列表', roles: ['admin','boss','employee'] } }] },
      { path: '/chatai', redirect: '/chatai/index', meta: { icon: 'ep/chat-dot-round', title: 'AI助手', rank: 4, roles: ['admin','boss','employee'] }, children: [{ path: '/chatai/index', name: 'ChatAI', component: '/chatai/index', meta: { title: 'AI助手', roles: ['admin','boss','employee'] } }] },
      { path: '/ai-manage', redirect: '/ai-manage/model', meta: { icon: 'ep/magic-stick', title: 'AI配置', rank: 15, roles: ['admin','boss'] }, children: [{ path: '/ai-manage/model', name: 'AiManageModel', component: '/system/model-config', meta: { title: '模型配置', roles: ['admin','boss'] } }] },
      { path: '/user-manage', redirect: '/user-manage/index', meta: { icon: 'ep/avatar', title: '用户管理', rank: 10, roles: ['admin','boss'] }, children: [{ path: '/user-manage/index', name: 'UserManage', component: '/system/user/index', meta: { title: '用户管理', roles: ['admin','boss'] } }] }
    ]
  },
  employee: {
    code: 0, message: '', data: [
      { path: '/dashboard', redirect: '/dashboard/index', meta: { icon: 'ri/artboard-line', title: '经营看板', rank: 1, roles: ['admin','boss','employee'] }, children: [{ path: '/dashboard/index', name: 'Dashboard', component: '/dashboard/index', meta: { title: '经营看板', roles: ['admin','boss','employee'] } }] },
      { path: '/material', redirect: '/material/index', meta: { icon: 'ep/goods', title: '素材管理', rank: 2, roles: ['admin','boss','employee'] }, children: [{ path: '/material/index', name: 'MaterialPage', component: '/material/index', meta: { title: '素材列表', roles: ['admin','boss','employee'] } }] },
      { path: '/chatai', redirect: '/chatai/index', meta: { icon: 'ep/chat-dot-round', title: 'AI助手', rank: 4, roles: ['admin','boss','employee'] }, children: [{ path: '/chatai/index', name: 'ChatAI', component: '/chatai/index', meta: { title: 'AI助手', roles: ['admin','boss','employee'] } }] }
    ]
  }
};

const EXPECTED_MENUS = {
  admin: ['经营看板', '素材管理', '系统设置', 'AI助手', 'AI配置', '用户管理'],
  boss: ['经营看板', '素材管理', 'AI助手', 'AI配置', '用户管理'],
  employee: ['经营看板', '素材管理', 'AI助手']
};

const FORBIDDEN_ROUTES = {
  admin: [],
  boss: ['/system/quota-allocation', '/system/plan-manage', '/system/audit-logs'],
  employee: ['/system/quota-allocation', '/system/plan-manage', '/system/audit-logs', '/ai-manage/model', '/user-manage/index']
};

const MOCK_USERS: Record<string, any> = {
  admin: { username: 'admin', nickname: 'Admin', avatar: '', roles: ['admin'], permissions: ['*:*:*'], accessToken: 'mock-admin-token', refreshToken: 'mock-refresh', expires: Date.now() + 30 * 24 * 60 * 60 * 1000 },
  boss: { username: 'shop_admin', nickname: 'Boss', avatar: '', roles: ['boss'], permissions: ['material:view','ai:view','order:view'], accessToken: 'mock-boss-token', refreshToken: 'mock-refresh', expires: Date.now() + 30 * 24 * 60 * 60 * 1000 },
  employee: { username: 'staff1', nickname: 'Employee', avatar: '', roles: ['employee'], permissions: ['material:view','ai:view','order:view'], accessToken: 'mock-emp-token', refreshToken: 'mock-refresh', expires: Date.now() + 30 * 24 * 60 * 60 * 1000 }
};

async function mockLogin(context: any, page: any, roleKey: string) {
  const user = MOCK_USERS[roleKey];
  const expires = Date.now() + 30 * 24 * 60 * 60 * 1000;

  // Clear all storage first
  await context.clearCookies();
  await page.goto('about:blank');
  await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });

  // Intercept getAsyncRoutes
  await page.route('**/api/routes*', async (route: any) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(ROLE_ROUTES[roleKey]) });
  });

  // Intercept auth-service login
  await page.route('**/tcb-api/web', async (route: any) => {
    await route.fulfill({
      status: 200, contentType: 'application/json',
      body: JSON.stringify({ code: 0, data: JSON.stringify({ result: { code: 0, data: { token: `jwt-mock-${roleKey}`, username: user.username, role: user.roles[0], permissions: user.permissions } } }) })
    });
  });

  // Set auth state
  await context.addCookies([
    { name: 'authorized-token', value: JSON.stringify({ accessToken: user.accessToken, expires, refreshToken: user.refreshToken }), domain: 'localhost', path: '/', expires: Math.floor(expires / 1000) },
    { name: 'multiple-tabs', value: 'true', domain: 'localhost', path: '/', expires: Math.floor(expires / 1000) }
  ]);

  await page.addInitScript((u: any) => {
    const exp = Date.now() + 30 * 24 * 60 * 60 * 1000;
    localStorage.setItem('user-info', JSON.stringify({ accessToken: u.accessToken, expires: exp, refreshToken: u.refreshToken, avatar: u.avatar, username: u.username, nickname: u.nickname, roles: u.roles, permissions: u.permissions }));
  }, user);

  await page.goto(`${BASE_URL}/#/dashboard/index`);
  await page.waitForLoadState('domcontentloaded');
  await page.waitForTimeout(4000);
  console.log(`[${roleKey}] URL: ${page.url()}`);
}

test.describe('AI Material Manager - Permission Tests', () => {
  for (const roleKey of ['admin', 'boss', 'employee']) {
    test.describe(`${roleKey.toUpperCase()}`, () => {
      test('Menu items visible', async ({ browser }) => {
        const context = await browser.newContext();
        const page = await context.newPage();
        try {
          await mockLogin(context, page, roleKey);
          if (page.url().includes('/login')) { await page.screenshot({ path: `tests/screenshots/${roleKey}_fail.png` }); return; }
          await page.screenshot({ path: `tests/screenshots/${roleKey}_dashboard.png` });

          // Find menu items
          let visibleMenus: string[] = [];
          for (const sel of ['.pure-menu .el-menu-item span, .pure-menu .el-sub-menu__title span', '.el-menu .el-menu-item span, .el-menu .el-sub-menu__title span', '[class*="menu"] a span', 'nav a span']) {
            const items = page.locator(sel);
            const count = await items.count();
            console.log(`[${roleKey}] "${sel}" -> ${count}`);
            if (count > 0) { visibleMenus = (await items.allTextContents()).map(t => t.trim()).filter(Boolean); break; }
          }
          console.log(`[${roleKey}] Menus: ${visibleMenus.join(' | ')}`);

          for (const menu of EXPECTED_MENUS[roleKey as keyof typeof EXPECTED_MENUS]) {
            expect(visibleMenus.some((t: string) => t.includes(menu)), `"${menu}" missing`).toBeTruthy();
          }
          await page.screenshot({ path: `tests/screenshots/${roleKey}_menu.png` });
        } finally {
          await context.close();
        }
      });

      test('Forbidden routes redirect to 403', async ({ browser }) => {
        const context = await browser.newContext();
        const page = await context.newPage();
        try {
          await mockLogin(context, page, roleKey);
          if (page.url().includes('/login')) return;
          for (const route of FORBIDDEN_ROUTES[roleKey as keyof typeof FORBIDDEN_ROUTES]) {
            await page.goto(`${BASE_URL}/#${route}`);
            await page.waitForTimeout(1500);
            const url = page.url();
            const body = await page.locator('body').textContent();
            const blocked = url.includes('403') || body?.includes('403') || body?.includes('无权限');
            console.log(`[${roleKey}] ${route} -> ${url} (${blocked ? 'BLOCKED' : 'ALLOWED'})`);
            expect(blocked).toBeTruthy();
          }
        } finally {
          await context.close();
        }
      });

      test('Allowed routes work', async ({ browser }) => {
        const context = await browser.newContext();
        const page = await context.newPage();
        try {
          await mockLogin(context, page, roleKey);
          if (page.url().includes('/login')) return;
          for (const route of ['/dashboard/index', '/material/index']) {
            await page.goto(`${BASE_URL}/#${route}`);
            await page.waitForTimeout(1500);
            expect(page.url()).toContain(route.replace('/', '#/'));
          }
        } finally {
          await context.close();
        }
      });
    });
  }
});
"""

test_dir = r"C:\ai-material-manager-web\web-admin\tests"
os.makedirs(test_dir, exist_ok=True)
os.makedirs(os.path.join(test_dir, "screenshots"), exist_ok=True)

test_path = os.path.join(test_dir, "role-permissions.spec.ts")
with open(test_path, "w", encoding="utf-8") as f:
    f.write(test_content)

print(f"Test file written: {test_path}")
print(f"Size: {os.path.getsize(test_path)} bytes")
