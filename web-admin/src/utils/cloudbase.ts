import cloudbase from "@cloudbase/js-sdk";

export const ENV_ID = (import.meta as any).env?.VITE_CLOUDBASE_ENV_ID || "cloudbase-8gq37b77786d5313";
const REGION = "ap-shanghai";

let app: any = null;
let initialized = false;
let jwtToken: string | null = null;

export function initCloudBase() {
  if (initialized) return app;

  app = cloudbase.init({
    env: ENV_ID,
    region: REGION
  });

  initialized = true;
  return app;
}

export function getApp() {
  if (!initialized) initCloudBase();
  return app;
}

// 匿名登录：填充 auth 上下文，满足安全规则 auth != null
async function ensureAnonymousLogin() {
  if (!initialized) initCloudBase();
  try {
    const authState = await getApp().auth().getLoginState();
    if (!authState || authState.loginType !== 'ANONYMOUS') {
       await getApp().auth().anonymousAuthProvider().signIn();
       console.log('[CloudBase] Anonymous login success (auth context filled)');
    }
  } catch (e) {
    console.warn('[CloudBase] Anonymous login skipped:', e);
  }
}

export function getAuth() {
  return getApp().auth();
}

export function getDb() {
  return getApp().database();
}

async function devCallFunction(name: string, data: Record<string, any> = {}) {
  const token = getJwtToken();
  const payload = token ? { ...data, token } : data;

  const response = await fetch('/tcb-api/web', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action: 'function.invoke',
      env: ENV_ID,
      params: JSON.stringify({
        name: name,
        data: payload
      })
    })
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
  }

  const result = await response.json();
  return result;
}

export async function callFunction(name: string, data: Record<string, any> = {}) {
  const token = getJwtToken();
  const payload = token ? { ...data, token } : data;

  try {
    // 开发环境：使用 Vite 代理
    if (import.meta.env.DEV) {
      const res = await devCallFunction(name, payload);
      // 解析 CloudBase HTTP API 响应
      if (res.code === 0 && res.data) {
        try {
          const parsed = JSON.parse(res.data);
          return parsed.result || parsed;
        } catch {
          return res.result || res;
        }
      }
      return res.result || res;
    }

    // 生产环境：使用 SDK 原生方法
    await ensureAnonymousLogin();
    const res = await getApp().callFunction({ name, data: payload });
    return res.result;
  } catch (err: any) {
    console.error(`[CloudBase] callFunction ${name} failed:`, err);
    throw err;
  }
}

export function setJwtToken(token: string) {
  jwtToken = token;
  localStorage.setItem('jwt_token', token);
}

export function getJwtToken(): string | null {
  if (!jwtToken) {
    jwtToken = localStorage.getItem('jwt_token');
  }
  return jwtToken;
}

export async function signOut() {
  if (!initialized) return;
  jwtToken = null;
  localStorage.removeItem('jwt_token');
  try { await getApp().auth().signOut(); } catch (err) { console.warn("[CloudBase] Sign out:", err); }
}

export async function isLoggedIn(): Promise<boolean> {
  return getJwtToken() !== null;
}

export function roleToPermissions(role: string): string[] {
  const m: Record<string, string[]> = {
    admin: ["*:*:*"],
    boss: ["material:view","material:add","material:create","material:edit","material:delete","material:batch","material:export","material:review","user:view","user:create","user:edit","ai:view","ai:use","ai:generate","order:view","order:edit","system:view"],
    shop_admin: ["material:view","material:add","material:create","material:edit","material:delete","material:batch","material:export","material:review","user:view","user:create","user:edit","ai:view","ai:use","ai:generate","order:view","order:edit","system:view"],
    employee: ["material:view","material:add","material:create","material:edit","ai:view","ai:use","ai:generate","order:view"]
  };
  return m[role] || ["material:view"];
}
