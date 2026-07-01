import { callFunction, getDb, roleToPermissions, setJwtToken } from "@/utils/cloudbase";

export type LoginResult = {
  code: number;
  message: string;
  data: {
    avatar: string;
    username: string;
    nickname: string;
    roles: Array<string>;
    permissions: Array<string>;
    accessToken: string;
    refreshToken: string;
    expires: Date;
  };
};

/**
 * Login: Call auth-service to verify password -> Save JWT token
 */
export async function login(
  username: string,
  password: string
): Promise<LoginResult> {
  // Call auth-service directly to verify password (no anonymous login needed)
  const res = await callFunction("auth-service", {
    action: "login",
    data: { username: username.trim(), password }
  });

  if (res.code !== 0) {
    throw new Error(res.message || "Login failed");
  }

  const { token, username: uname, role, is_pro, shop_id, permissions: rolePermissions } = res.data;

  // Save JWT token for future authenticated requests
  setJwtToken(token);

  return buildLoginResult(uname, role, token, rolePermissions);
}

/**
 * Build unified login result
 */
function buildLoginResult(
  username: string,
  role: string,
  token: string,
  rolePermissions?: any
): LoginResult {
  const roles = [role];
  const permissions = rolePermissions
    ? flattenPermissions(rolePermissions)
    : roleToPermissions(role);
  const expires = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

  return {
    code: 0,
    message: "Login successful",
    data: {
      avatar: "",
      username,
      nickname: username,
      roles,
      permissions,
      accessToken: token,
      refreshToken: token,
      expires
    }
  };
}

/**
 * Flatten role permissions from nested object to array
 */
function flattenPermissions(permissions: any): string[] {
  const result: string[] = [];
  if (permissions.modules) {
    for (const [mod, details] of Object.entries(permissions.modules)) {
      const actions = (details as any).actions || [];
      for (const action of actions) {
        result.push(`${mod}:${action}`);
      }
    }
  }
  return result;
}

/**
 * Get current user info (from CloudBase users collection)
 */
export async function getUserInfo(username: string) {
  const db = await getDb();
  const res = await db
    .collection("users")
    .where({ username })
    .limit(1)
    .get();

  if (res.data && res.data.length > 0) {
    const user = res.data[0];
    return {
      username: user.username,
      role: user.role,
      is_pro: user.is_pro || false,
      shop_id: user.shop_id
    };
  }
  return null;
}
