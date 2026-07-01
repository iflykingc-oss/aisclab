import os

content = r"""import { test, expect } from '@playwright/test';

const BASE_URL = 'http://localhost:8848';

const USERS = {
  admin: { username: 'admin', password: 'admin123', role: 'admin' },
  boss: { username: 'shop_admin', password: 'Store@123', role: 'boss' },
  employee: { username: 'staff1', password: 'Staff@123', role: 'employee' }
};

const EXPECTED_MENUS = {
  admin: ['经营看板', '素材管理', '系统设置', 'AI助手', 'AI配置', '用户管理'],
  boss: ['经营看板', '素材管理', 'AI助手', 'AI配置', '用户管理'],
  employee: ['经营看板', '素材管理', 'AI助手']
};

const FORBIDDEN_ROUTES = {
  admin: [],
  boss: ['/system/quota-allocation', '/system/plan-manage', '/system/role', '/system/menu', '/system/audit-logs'],
  employee: ['/system/quota-allocation', '/system/plan-manage', '/system/role', '/system/menu', '/system/audit-logs', '/ai-manage/model', '/user-manage/index', '/ai-usage/index']
};

async function login(page, user) {
  await page.goto(`${BASE_URL}/#/login`);
  await page.waitForLoadState('networkidle');

  const usernameInput = page.locator('input[placeholder="请输入账号"]');
  const passwordInput = page.locator('input[placeholder="请输入密码"]');
  await expect(usernameInput).toBeVisible({ timeout: 10000 });
  await usernameInput.fill(user.username);
  await passwordInput.fill(user.password);

  const loginBtn = page.locator('button:has-text("登 录")');
  await loginBtn.click();

  await page.waitForTimeout(3000);
  await page.waitForLoadState('networkidle');
}

test.describe('AI Material Manager - Role Permission Tests', () => {
  for (const [roleKey, user] of Object.entries(USERS)) {
    test.describe(`${roleKey.toUpperCase()} Role`, () => {
      test(`Login and verify menu items`, async ({ page }) => {
        await login(page, user);
        await page.waitForTimeout(2000);

        const menuItems = page.locator('.el-menu .el-menu-item, .el-menu .el-sub-menu__title');
        const menuTexts = await menuItems.allTextContents();
        const visibleMenus = menuTexts.map(t => t.trim()).filter(Boolean);

        console.log(`[${roleKey}] Visible menus: ${visibleMenus.join(', ')}`);

        const expectedMenus = EXPECTED_MENUS[roleKey];
        for (const menu of expectedMenus) {
          expect(visibleMenus.some(t => t.includes(menu))).toBeTruthy();
        }

        await page.screenshot({ path: `tests/screenshots/${roleKey}_menu.png` });
      });

      test(`Access forbidden routes should redirect to 403`, async ({ page }) => {
        await login(page, user);
        await page.waitForTimeout(2000);

        const forbiddenRoutes = FORBIDDEN_ROUTES[roleKey];

        for (const route of forbiddenRoutes) {
          await page.goto(`${BASE_URL}/#${route}`);
          await page.waitForTimeout(1000);

          const currentUrl = page.url();
          expect(currentUrl).toContain('403');

          if (route === forbiddenRoutes[0]) {
            await page.screenshot({ path: `tests/screenshots/${roleKey}_403.png` });
          }
        }
      });

      test(`Access allowed routes should work`, async ({ page }) => {
        await login(page, user);
        await page.waitForTimeout(2000);

        const allowedRoutes = ['/dashboard/index', '/material/index'];
        for (const route of allowedRoutes) {
          await page.goto(`${BASE_URL}/#${route}`);
          await page.waitForTimeout(1000);

          const currentUrl = page.url();
          expect(currentUrl).toContain(route.replace('/', '#/'));
        }
      });
    });
  }
});

test.describe('AI Material Manager - Functional Tests', () => {
  test('Admin: Material list page loads', async ({ page }) => {
    await login(page, USERS.admin);
    await page.waitForTimeout(2000);

    await page.goto(`${BASE_URL}/#/material/index`);
    await page.waitForTimeout(1000);

    const title = await page.locator('h2:has-text("素材"), h3:has-text("素材")').first().textContent();
    expect(title).toBeTruthy();

    await page.screenshot({ path: 'tests/screenshots/admin_material_list.png' });
  });

  test('Admin: Dashboard loads', async ({ page }) => {
    await login(page, USERS.admin);
    await page.waitForTimeout(2000);

    await page.goto(`${BASE_URL}/#/dashboard/index`);
    await page.waitForTimeout(1000);

    const body = await page.locator('body').textContent();
    expect(body).toBeTruthy();

    await page.screenshot({ path: 'tests/screenshots/admin_dashboard.png' });
  });

  test('Admin: AI Chat page loads', async ({ page }) => {
    await login(page, USERS.admin);
    await page.waitForTimeout(2000);

    await page.goto(`${BASE_URL}/#/chatai/index`);
    await page.waitForTimeout(1000);

    const chatInput = page.locator('input[placeholder*="输入"], textarea');
    await expect(chatInput.first()).toBeVisible({ timeout: 5000 });

    await page.screenshot({ path: 'tests/screenshots/admin_chatai.png' });
  });

  test('Employee: Limited menu verification', async ({ page }) => {
    await login(page, USERS.employee);
    await page.waitForTimeout(2000);

    const menuItems = page.locator('.el-menu .el-sub-menu__title, .el-menu .el-menu-item');
    const menuTexts = await menuItems.allTextContents();
    const visibleMenus = menuTexts.map(t => t.trim()).filter(Boolean);

    expect(visibleMenus.some(t => t.includes('系统设置'))).toBeFalsy();
    expect(visibleMenus.some(t => t.includes('AI配置'))).toBeFalsy();
    expect(visibleMenus.some(t => t.includes('用户管理'))).toBeFalsy();

    await page.screenshot({ path: 'tests/screenshots/employee_limited_menu.png' });
  });
});
"""

os.makedirs(r"C:\ai-material-manager-web\web-admin\tests", exist_ok=True)
os.makedirs(r"C:\ai-material-manager-web\web-admin\tests\screenshots", exist_ok=True)

with open(r"C:\ai-material-manager-web\web-admin\tests\role-permissions.spec.ts", "w", encoding="utf-8") as f:
    f.write(content)

print("Test file created successfully")
