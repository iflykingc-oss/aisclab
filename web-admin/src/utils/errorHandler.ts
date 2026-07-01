/**
 * Global Error Handler
 * - Vue app-level error handler (app.config.errorHandler)
 * - Unhandled promise rejection handler
 * - Component-level error boundary helper
 * - Error logging (console in dev, extensible for prod)
 */

import { ElMessage, ElNotification } from "element-plus";

export interface ErrorInfo {
  message: string;
  stack?: string;
  component?: string;
  source: "vue" | "promise" | "network" | "unknown";
  timestamp: number;
}

type ErrorCallback = (error: ErrorInfo) => void;

const errorCallbacks: ErrorCallback[] = [];

export function onError(cb: ErrorCallback) {
  errorCallbacks.push(cb);
}

function reportError(info: ErrorInfo) {
  // Console in all environments
  const prefix = `[ErrorHandler][${info.source}]`;
  console.error(`${prefix} ${info.message}`, info.stack || "");

  // Notify registered callbacks (e.g., remote logging in prod)
  errorCallbacks.forEach(cb => {
    try {
      cb(info);
    } catch {
      // swallow callback errors
    }
  });
}

/**
 * Install Vue global error handler.
 * Call this before app.mount().
 */
export function setupVueErrorHandler(app: any) {
  app.config.errorHandler = (err: any, instance: any, info: string) => {
    const message = err?.message || String(err);
    const stack = err?.stack;
    const component = instance?.$options?.name || instance?.$?.type?.name || "unknown";

    reportError({
      message,
      stack,
      component,
      source: "vue",
      timestamp: Date.now()
    });

    // Show user-friendly toast for non-trivial errors
    if (!message.includes("ResizeObserver")) {
      ElMessage.error(`组件渲染异常: ${message}`);
    }
  };
}

/**
 * Install global unhandled promise rejection handler.
 */
export function setupPromiseErrorHandler() {
  window.addEventListener("unhandledrejection", (event: PromiseRejectionEvent) => {
    const reason = event.reason;
    const message = reason?.message || String(reason || "未知错误");

    // Ignore network errors already handled by request.ts
    if (
      message.includes("Network Error") ||
      message.includes("timeout") ||
      message.includes("Request failed")
    ) {
      return;
    }

    reportError({
      message,
      stack: reason?.stack,
      source: "promise",
      timestamp: Date.now()
    });

    // Prevent console noise for handled errors
    event.preventDefault();
  });
}

/**
 * Setup network error interceptor (supplements request.ts).
 * Handles errors not caught by Axios interceptors (e.g., fetch-based calls).
 */
export function setupNetworkErrorHandler() {
  window.addEventListener("online", () => {
    ElNotification({
      title: "网络恢复",
      message: "网络连接已恢复",
      type: "success",
      duration: 3000
    });
  });

  window.addEventListener("offline", () => {
    ElNotification({
      title: "网络断开",
      message: "网络连接已断开，请检查网络设置",
      type: "warning",
      duration: 0
    });
  });
}

/**
 * Initialize all error handlers.
 * Call once in main.ts before app.mount().
 */
export function initErrorHandlers(app: any) {
  setupVueErrorHandler(app);
  setupPromiseErrorHandler();
  setupNetworkErrorHandler();
}
