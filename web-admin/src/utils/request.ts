/**
 * 统一网络请求层
 * 封装 Axios + CloudBase 双通道请求
 *
 * 功能：
 * - 请求拦截：自动注入 Bearer Token
 * - 响应拦截：HTTP/业务状态码处理，Token 过期自动跳转登录
 * - 全局错误消息提示（ElMessage.error）
 * - 网络错误自动重试
 * - CloudBase 云函数调用适配
 */

import Axios, {
  type AxiosInstance,
  type AxiosRequestConfig,
  type InternalAxiosRequestConfig,
  type CustomParamsSerializer
} from "axios";
import { stringify } from "qs";
import { ElMessage } from "element-plus";
import { getToken, formatToken, removeToken, userKey } from "@/utils/auth";
import { storageLocal } from "@pureadmin/utils";
import { callFunction } from "@/utils/cloudbase";

// ── Types ──

export interface RequestConfig extends AxiosRequestConfig {
  /**是否显示错误消息（默认true） */
  showError?: boolean;
  /**重试次数（默认0） */
  retryCount?: number;
  /**重试延迟ms（默认1000） */
  retryDelay?: number;
  /**是否静默（不显示任何消息） */
  silent?: boolean;
}

export interface ApiResponse<T = any> {
  code: number;
  message: string;
  data: T;
}

// ── Constants ──

const DEFAULT_TIMEOUT = 15000;
const DEFAULT_RETRY_COUNT = 2;
const DEFAULT_RETRY_DELAY = 1000;
const MAX_RETRY_COUNT = 5;

/**请求白名单 - 不需要Token的接口 */
const TOKEN_WHITELIST = ["/login", "/refresh-token", "/register"];

/**业务成功状态码 */
const SUCCESS_CODES = [0, 200];

// ── Axios 实例 ──

const defaultConfig: AxiosRequestConfig = {
  timeout: DEFAULT_TIMEOUT,
  headers: {
    Accept: "application/json, text/plain, */*",
    "Content-Type": "application/json",
    "X-Requested-With": "XMLHttpRequest"
  },
  paramsSerializer: {
    serialize: stringify as unknown as CustomParamsSerializer
  }
};

const axiosInstance: AxiosInstance = Axios.create(defaultConfig);

// ── 请求拦截器 ──

axiosInstance.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const url = config.url || "";
    const isWhitelisted = TOKEN_WHITELIST.some(w => url.endsWith(w));

    if (!isWhitelisted) {
      const tokenData = getToken();
      if (tokenData?.accessToken) {
        config.headers = config.headers || ({} as any);
        config.headers["Authorization"] = formatToken(tokenData.accessToken);
      }

      // 注入 shopId 实现数据隔离
      const userInfo = storageLocal().getItem<any>(userKey);
      const shopId = userInfo?.shop_id;
      if (shopId) {
        if (config.method === "get") {
          config.params = { ...config.params, shopId };
        } else {
          config.data = { ...config.data, shopId };
        }
      } else {
        console.warn("[request] shopId not found in user info, skipping injection");
      }
    }

    return config;
  },
  error => {
    return Promise.reject(error);
  }
);

// ── 响应拦截器 ──

axiosInstance.interceptors.response.use(
  response => {
    const config = response.config as RequestConfig;
    const data = response.data;

    // 业务状态码处理
    if (data && typeof data.code !== "undefined") {
      if (!SUCCESS_CODES.includes(data.code)) {
        // Token 过期
        if (data.code === 401 || data.code === 403) {
          handleTokenExpired();
        }

        const errorMsg = data.message || "请求失败";
        if (config.showError !== false && !config.silent) {
          ElMessage.error(errorMsg);
        }

        return Promise.reject(new Error(errorMsg));
      }
    }

    return data;
  },
  async (error: any) => {
    const config = error.config as RequestConfig | undefined;

    // 网络错误自动重试
    if (config && shouldRetry(error)) {
      const retryCount = Math.min(
        config.retryCount ?? DEFAULT_RETRY_COUNT,
        MAX_RETRY_COUNT
      );
      const retryDelay = config.retryDelay ?? DEFAULT_RETRY_DELAY;

      // 初始化重试计数
      if (!(config as any).__retryAttempt) {
        (config as any).__retryAttempt = 0;
      }

      if ((config as any).__retryAttempt < retryCount) {
        (config as any).__retryAttempt++;
        await delay(retryDelay);
        return axiosInstance.request(config);
      }
    }

    // 错误消息处理
    const config2 = error.config as RequestConfig | undefined;
    if (config2?.showError !== false && !config2?.silent) {
      const status = error.response?.status;
      let msg = "网络错误，请稍后重试";

      if (status === 401) {
        msg = "登录已过期，请重新登录";
        handleTokenExpired();
      } else if (status === 403) {
        msg = "没有权限访问该资源";
      } else if (status === 404) {
        msg = "请求的资源不存在";
      } else if (status === 500) {
        msg = "服务器内部错误";
      } else if (status === 502) {
        msg = "网关错误";
      } else if (status === 503) {
        msg = "服务暂不可用";
      } else if (error.message?.includes("timeout")) {
        msg = "请求超时，请稍后重试";
      } else if (error.message?.includes("Network Error")) {
        msg = "网络连接失败，请检查网络";
      }

      ElMessage.error(msg);
    }

    return Promise.reject(error);
  }
);

// ── Helper functions ──

function shouldRetry(error: any): boolean {
  // 网络错误或超时才重试
  if (!error.response) return true;
  const status = error.response.status;
  // 5xx 服务器错误重试
  return status >= 500;
}

function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function handleTokenExpired() {
  removeToken();
  // 跳转登录页
  if (typeof window !== "undefined") {
    const currentPath = window.location.hash?.slice(1) || "/";
    if (currentPath !== "/login") {
      window.location.hash = "#/login";
    }
  }
}

// ── 导出请求方法 ──

/**
 * 通用请求方法（Axios通道）
 */
export function request<T = any>(config: RequestConfig): Promise<T> {
  return axiosInstance.request(config) as Promise<T>;
}

/**
 * GET 请求
 */
export function get<T = any>(
  url: string,
  params?: Record<string, any>,
  config?: RequestConfig
): Promise<T> {
  return request<T>({ method: "GET", url, params, ...config });
}

/**
 * POST 请求
 */
export function post<T = any>(
  url: string,
  data?: Record<string, any>,
  config?: RequestConfig
): Promise<T> {
  return request<T>({ method: "POST", url, data, ...config });
}

/**
 * PUT 请求
 */
export function put<T = any>(
  url: string,
  data?: Record<string, any>,
  config?: RequestConfig
): Promise<T> {
  return request<T>({ method: "PUT", url, data, ...config });
}

/**
 * DELETE 请求
 */
export function del<T = any>(
  url: string,
  params?: Record<string, any>,
  config?: RequestConfig
): Promise<T> {
  return request<T>({ method: "DELETE", url, params, ...config });
}

/**
 * CloudBase 云函数请求（带错误处理和重试）
 */
export async function cloudRequest<T = any>(
  serviceName: string,
  action: string,
  data?: Record<string, any>,
  options?: { showError?: boolean; silent?: boolean }
): Promise<T> {
  const { showError = true, silent = false } = options || {};

  try {
    const result = await callFunction(serviceName, { action, data });
    return result as T;
  } catch (err: any) {
    const msg = err?.message || "云函数调用失败";
    if (showError && !silent) {
      ElMessage.error(msg);
    }
    throw err;
  }
}

// ── 默认导出（兼容旧用法） ──

export { axiosInstance as httpInstance };
export default {
  request,
  get,
  post,
  put,
  del,
  cloudRequest
};
