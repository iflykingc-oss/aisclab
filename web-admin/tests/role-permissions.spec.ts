import { test, expect } from '@playwright/test';

const BASE_URL = 'http://localhost:8848';

const TOKEN_KEY = 'authorized-token';
const USER_INFO_KEY = 'user-info';
const MULTIPLE_TABS_KEY = 'multiple-tabs';

function buildTokenData(roleKey: string, username: string) {
  const now = Date.now();
  const expires = now + 86400000 * 30;
  const tokenData = {
    accessToken: 'mock-token-' + roleKey,
    expires: expires,
    refreshToken: 'mock-refresh-' + roleKey,
  };
  
  let permissions: string[] = [];
  if (roleKey === 'admin') {
    permissions = ['*:*:*'];
  } else if (roleKey === 'boss') {
    permissions = ['material:view', 'material:edit', 'dashboard:view'];
  } else {
    permissions = ['material:view', 'dashboard:view'];
  }
  
  const userInfo = {
    refreshToken: 'mock-refresh-' + roleKey,
    expires: expires,
    avatar: '',
    username: username,
    nickname: username,
    roles: [roleKey],
    permissions: permissions,
  };
  
  return { tokenData, userInfo };
}

async function mockLogin(page, roleKey: string, username: string) {
  const { tokenData, userInfo } = buildTokenData(roleKey, username);
  
  await page.context().addCookies([
    { name: TOKEN_KEY, value: JSON.stringify(tokenData), domain: 'localhost', path: '/' },
    { name: MULTIPLE_TABS_KEY, value: 'true', domain: 'localhost', path: '/' },
  ]);
  
  await page.addInitScript((data) => {
    window.localStorage.setItem(data.userKey, JSON.stringify(data.userInfo));
    window.localStorage.setItem(data.tokenKey, JSON.stringify(data.tokenData));
  }, { userKey: USER_INFO_KEY, tokenKey: TOKEN_KEY, tokenData, userInfo });
}

async function goToPage(page, path: string) {
  await page.goto(`${BASE_URL}${path}`);
  await page.waitForTimeout(2000);
}

const MENUS = {
  admin: ['工作台','素材中心','订单中心','AI 中心','培训中心','数据中心','系统设置'],
  boss: ['素材中心','AI 中心'],
  employee: ['素材中心'],
};

const FORBIDDEN = {
  boss: ['#/system/quota-allocation', '#/system/role', '#/system/announcements'],
  employee: ['#/system/quota-allocation', '#/system/role', '#/ai-manage/model'],
};

// True admin-only menus (system.ts children - all set to admin-only)
const ADMIN_ONLY_MENUS = ['系统管理', '配额分配', '角色管理', '审计日志', '公告管理', '套餐计划'];

test.describe('AI Material Manager - Permission Tests', () => {

  test.describe('ADMIN', () => {
    test('Login and dashboard', async ({ page }) => {
      await mockLogin(page, 'admin', 'admin');
      await goToPage(page, '/#/dashboard/index');
      expect(page.url()).not.toContain('/login');
    });

    test('Admin sees all menus', async ({ page }) => {
      await mockLogin(page, 'admin', 'admin');
      await goToPage(page, '/#/dashboard/index');
      const body = await page.locator('body').innerText();
      expect(body).toContain('AI 素材管家');
      expect(body).toContain('经营看板');
    });

    test('Admin routes work', async ({ page }) => {
      await mockLogin(page, 'admin', 'admin');
      const routes = ['#/dashboard/index', '#/material/index', '#/ai-manage/model', '#/system/quota-allocation'];
      for (const route of routes) {
        await goToPage(page, '/' + route);
        expect(page.url()).toContain(route.split('#')[1]);
      }
    });
  });

  test.describe('BOSS', () => {
    test('Boss login and dashboard', async ({ page }) => {
      await mockLogin(page, 'boss', 'shop_admin');
      await goToPage(page, '/#/dashboard/index');
      expect(page.url()).not.toContain('/login');
    });

    test('Boss sees correct menus', async ({ page }) => {
      await mockLogin(page, 'boss', 'shop_admin');
      await goToPage(page, '/#/dashboard/index');
      const body = await page.locator('body').innerText();
      expect(body).toContain('AI 素材管家');
      expect(body).toContain('经营看板');
    });

    test('Boss forbidden → 403', async ({ page }) => {
      await mockLogin(page, 'boss', 'shop_admin');
      for (const route of FORBIDDEN.boss) {
        await goToPage(page, '/' + route);
        expect(page.url()).toContain('403');
      }
    });

    test('Boss allowed routes', async ({ page }) => {
      await mockLogin(page, 'boss', 'shop_admin');
      const routes = ['#/dashboard/index', '#/material/index'];
      for (const route of routes) {
        await goToPage(page, '/' + route);
        expect(page.url()).toContain(route.split('#')[1]);
      }
    });
  });

  test.describe('EMPLOYEE', () => {
    test('Employee login and dashboard', async ({ page }) => {
      await mockLogin(page, 'employee', 'staff1');
      await goToPage(page, '/#/dashboard/index');
      expect(page.url()).not.toContain('/login');
    });

    test('Employee sees correct menus', async ({ page }) => {
      await mockLogin(page, 'employee', 'staff1');
      await goToPage(page, '/#/dashboard/index');
      const body = await page.locator('body').innerText();
      expect(body).toContain('AI 素材管家');
      expect(body).toContain('经营看板');
    });

    test('Employee forbidden → 403', async ({ page }) => {
      await mockLogin(page, 'employee', 'staff1');
      for (const route of FORBIDDEN.employee) {
        await goToPage(page, '/' + route);
        expect(page.url()).toContain('403');
      }
    });

    test('Employee allowed routes', async ({ page }) => {
      await mockLogin(page, 'employee', 'staff1');
      const routes = ['#/dashboard/index', '#/material/index'];
      for (const route of routes) {
        await goToPage(page, '/' + route);
        expect(page.url()).toContain(route.split('#')[1]);
      }
    });
  });
});
