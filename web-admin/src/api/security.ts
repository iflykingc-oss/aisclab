import { callFunction } from "@/utils/cloudbase";
import type {
  ChangePasswordRequest,
  PhoneVerifyRequest,
  SendCodeRequest,
  PasswordStrengthResult,
  AbnormalLoginResult,
  SecuritySettings,
  LoginLog,
} from "@/types/security";

const SECURITY_FN = "security";

/** Change password (requires old password verification) */
export async function changePassword(data: ChangePasswordRequest) {
  return callFunction(SECURITY_FN, { action: "changePassword", data });
}

/** Check password strength */
export async function checkPasswordStrength(password: string): Promise<PasswordStrengthResult> {
  const res = await callFunction(SECURITY_FN, {
    action: "checkPasswordStrength",
    data: { password },
  });
  if (res.code !== 0) throw new Error(res.message);
  return res.data;
}

/** Send phone verification code */
export async function sendVerifyCode(phone: string) {
  return callFunction(SECURITY_FN, {
    action: "sendVerifyCode",
    data: { phone },
  });
}

/** Bind phone with verification code */
export async function bindPhone(phone: string, code: string) {
  return callFunction(SECURITY_FN, {
    action: "bindPhone",
    data: { phone, code },
  });
}

/** Get security settings for current user */
export async function getSecuritySettings(): Promise<SecuritySettings> {
  const res = await callFunction(SECURITY_FN, { action: "getSecuritySettings", data: {} });
  if (res.code !== 0) throw new Error(res.message);
  return res.data;
}

/** Get login logs for current user */
export async function getLoginLogs(params?: { pageSize?: number; currentPage?: number }) {
  const res = await callFunction(SECURITY_FN, {
    action: "getLoginLogs",
    data: params || {},
  });
  if (res.code !== 0) throw new Error(res.message);
  return res.data as {
    list: LoginLog[];
    total: number;
    pageSize: number;
    currentPage: number;
  };
}

/** Record a login event (called from auth-service) */
export async function recordLogin(data: {
  user_id: string;
  ip: string;
  user_agent: string;
  status: "success" | "failed" | "locked";
  fail_reason?: string;
}) {
  return callFunction(SECURITY_FN, { action: "recordLogin", data });
}

/** Check for abnormal login */
export async function checkAbnormalLogin(data: {
  user_id: string;
  ip: string;
  user_agent: string;
}): Promise<AbnormalLoginResult> {
  const res = await callFunction(SECURITY_FN, { action: "checkAbnormalLogin", data });
  if (res.code !== 0) throw new Error(res.message);
  return res.data;
}

/** Check if account is locked */
export async function checkAccountLock(username: string) {
  const res = await callFunction(SECURITY_FN, {
    action: "checkAccountLock",
    data: { username },
  });
  if (res.code !== 0) throw new Error(res.message);
  return res.data as {
    locked: boolean;
    fail_count: number;
    locked_until: number | null;
    remaining_seconds: number;
  };
}

/** Unlock a locked account (admin only) */
export async function unlockAccount(target_user_id: string) {
  return callFunction(SECURITY_FN, {
    action: "unlockAccount",
    data: { target_user_id },
  });
}
