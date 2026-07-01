/**
 * Shared module - Common utilities, components, and types
 * Used across all feature modules
 */

// HTTP client
export { http } from "@/utils/http";
export { callFunction, initCloudBase, getApp, getAuth, getDb } from "@/utils/cloudbase";

// Message utilities
export { message } from "@/utils/message";

// Tree utilities
export { buildHierarchyTree } from "@/utils/tree";

// Common types
export type { RequestMethods, PureHttpRequestConfig, PureHttpResponse, PureHttpError } from "@/utils/http/types.d";
