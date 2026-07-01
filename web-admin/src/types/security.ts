// Security types for P0-1 Account Security System

/** Login log entry */
export interface LoginLog {
  _id?: string;
  user_id: string;
  ip: string;
  user_agent: string;
  device: string;
  location: string;
  login_time: number;
  status: 'success' | 'failed' | 'locked';
  fail_reason?: string;
}

/** Account lock info */
export interface AccountLock {
  _id?: string;
  user_id: string;
  fail_count: number;
  locked_at: number | null;
  locked_until: number | null;
  last_fail_ip: string;
}

/** Phone binding record */
export interface PhoneBinding {
  _id?: string;
  user_id: string;
  phone: string;
  verified: boolean;
  code: string;
  code_expires: number;
  bound_at: number;
}

/** Security settings for a user */
export interface SecuritySettings {
  phone_bound: boolean;
  phone: string;
  last_login_ip: string;
  last_login_time: number;
  login_logs: LoginLog[];
  account_locked: boolean;
  locked_until: number | null;
}

/** Password change request */
export interface ChangePasswordRequest {
  old_password: string;
  new_password: string;
}

/** Phone verify request */
export interface PhoneVerifyRequest {
  phone: string;
  code: string;
}

/** Send verification code request */
export interface SendCodeRequest {
  phone: string;
}

/** Password strength result */
export interface PasswordStrengthResult {
  valid: boolean;
  score: number; // 0-4
  message: string;
  checks: {
    length: boolean;
    uppercase: boolean;
    lowercase: boolean;
    digit: boolean;
    special: boolean;
  };
}

/** Abnormal login detection result */
export interface AbnormalLoginResult {
  is_abnormal: boolean;
  reason: string;
  new_device: boolean;
  new_location: boolean;
  ip_changed: boolean;
}
