import { login as cloudLogin } from "@/api/auth";
import { roleToPermissions, callFunction } from "@/utils/cloudbase";

export type UserResult = {
  code: number;
  message: string;
  data: {
    /** 头像 */
    avatar: string;
    /** 用户名 */
    username: string;
    /** 昵称 */
    nickname: string;
    /** 当前登录用户的角色 */
    roles: Array<string>;
    /** 按钮级别权限 */
    permissions: Array<string>;
    /** `token` */
    accessToken: string;
    /** 用于调用刷新`accessToken`的接口时所需的`token` */
    refreshToken: string;
    /** `accessToken`的过期时间 */
    expires: Date;
  };
};

export type RefreshTokenResult = {
  code: number;
  message: string;
  data: {
    /** `token` */
    accessToken: string;
    /** 用于调用刷新`accessToken`的接口时所需的`token` */
    refreshToken: string;
    /** `accessToken`的过期时间 */
    expires: Date;
  };
};

export type UserInfo = {
  /** 头像 */
  avatar: string;
  /** 用户名 */
  username: string;
  /** 昵称 */
  nickname: string;
  /** 邮箱 */
  email: string;
  /** 联系电话 */
  phone: string;
  /** 简介 */
  description: string;
};

export type SecurityLogItem = {
  id: number;
  summary: string;
  ip: string;
  address: string;
  system: string;
  browser: string;
  operatingTime: string;
};

export type MineLogsResult = {
  code: number;
  message: string;
  data: {
    list: SecurityLogItem[];
    total: number;
    pageSize: number;
    currentPage: number;
  };
};

export type UserInfoResult = {
  code: number;
  message: string;
  data: UserInfo;
};

type ResultTable = {
  code: number;
  message: string;
  data?: {
    /** 列表数据 */
    list: Array<any>;
    /** 总条目数 */
    total?: number;
    /** 每页显示条目个数 */
    pageSize?: number;
    /** 当前页数 */
    currentPage?: number;
  };
};

/**
 * 登录 — 调用 src/api/auth.ts 的 login 函数
 * 优先云函数，回退直接数据库查询
 */
export const getLogin = async (data: {
  username: string;
  password: string;
}): Promise<UserResult> => {
  return cloudLogin(data.username, data.password);
};

/** 刷新 `token` — CloudBase Token 30天有效期，暂不需要刷新 */
export const refreshTokenApi = async (_data?: object): Promise<RefreshTokenResult> => {
  return {
    code: 401,
    message: "Token 已过期，请重新登录",
    data: { accessToken: "", refreshToken: "", expires: new Date() }
  };
};

/** 账户设置-个人信息 */
export const getMine = (data?: object) => {
  // TODO: 从 CloudBase users 表获取
  return Promise.resolve({
    code: 0,
    message: "",
    data: { avatar: "", username: "", nickname: "", email: "", phone: "", description: "" }
  });
};

/** 账户设置-个人安全日志 */
export const getMineLogs = (): Promise<MineLogsResult> => {
  return Promise.resolve({ code: 0, message: "", data: { list: [], total: 0, pageSize: 10, currentPage: 1 } });
};

// ── User management cloud function wrappers ──

export interface UserListParams {
  username?: string;
  phone?: string;
  status?: string | number;
  currentPage?: number;
  pageSize?: number;
}

export async function listUsers(params: UserListParams) {
  return callFunction("auth-service", { action: "listUsers", data: params });
}

export async function createUser(data: Record<string, any>) {
  return callFunction("auth-service", { action: "createUser", data });
}

export async function updateUser(data: Record<string, any>) {
  return callFunction("auth-service", { action: "updateUser", data });
}

export async function deleteUser(data: { _id: string }) {
  return callFunction("auth-service", { action: "deleteUser", data });
}

export async function resetPassword(data: { _id: string; password: string }) {
  return callFunction("auth-service", { action: "resetPassword", data });
}

export async function updateUserRole(data: { _id: string; role: string }) {
  return callFunction("auth-service", { action: "updateUserRole", data });
}

export async function toggleUserStatus(data: { _id: string }) {
  return callFunction("auth-service", { action: "toggleUserStatus", data });
}
