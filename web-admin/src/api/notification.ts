import { callFunction } from "@/utils/cloudbase"

// ==================== Message Service (message-service) ====================

export function sendNotification(data: {
  userId: string
  type?: string
  title: string
  content?: string
  link?: string
}) {
  return callFunction("message-service", { action: "sendNotification", data })
}

export function getNotifications(params: {
  userId: string
  page?: number
  pageSize?: number
  type?: string
}) {
  return callFunction("message-service", { action: "getNotifications", data: params })
}

export function markRead(notificationId: string) {
  return callFunction("message-service", { action: "markRead", data: { notificationId } })
}

export function markAllRead(userId: string) {
  return callFunction("message-service", { action: "markAllRead", data: { userId } })
}

export function deleteNotification(notificationId: string) {
  return callFunction("message-service", { action: "deleteNotification", data: { notificationId } })
}

export function getUnreadCount(userId: string) {
  return callFunction("message-service", { action: "getUnreadCount", data: { userId } })
}

export function getTodoAggregation(params: { userId: string; shopId?: string }) {
  return callFunction("message-service", { action: "getTodoAggregation", data: params })
}

// ==================== Legacy notification-service (templates) ====================

export function getNotificationStats(params: any) {
  return callFunction("notification-service", { action: "getNotificationStats", data: params })
}

export function createTemplate(data: any) {
  return callFunction("notification-service", { action: "createTemplate", data })
}

export function getTemplates(params: any) {
  return callFunction("notification-service", { action: "getTemplates", data: params })
}
