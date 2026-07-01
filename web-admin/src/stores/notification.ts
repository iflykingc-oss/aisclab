import { defineStore } from "pinia"
import { store } from "@/store"
import { getUserInfo } from "@/utils/auth"
import {
  getNotifications,
  markRead,
  markAllRead,
  deleteNotification,
  getUnreadCount,
  getTodoAggregation
} from "@/api/notification"

export interface NotificationItem {
  _id: string
  user_id: string
  type: "system" | "audit" | "share" | "ai_task" | "quota" | "training"
  title: string
  content: string
  link: string
  is_read: boolean
  created_at: number
}

export interface TodoItem {
  id: string
  type: string
  title: string
  count: number
  link: string
  urgency: "high" | "medium" | "low"
  icon: string
}

interface NotificationState {
  notifications: NotificationItem[]
  total: number
  page: number
  pageSize: number
  unreadCount: number
  todoItems: TodoItem[]
  todoTotal: number
  loading: boolean
  pollTimer: ReturnType<typeof setInterval> | null
}

export const useNotificationStore = defineStore("notification", {
  state: (): NotificationState => ({
    notifications: [],
    total: 0,
    page: 1,
    pageSize: 20,
    unreadCount: 0,
    todoItems: [],
    todoTotal: 0,
    loading: false,
    pollTimer: null
  }),

  getters: {
    hasUnread: (state) => state.unreadCount > 0,
    hasTodos: (state) => state.todoTotal > 0,
    badgeCount: (state) => state.unreadCount + state.todoTotal,
    recentNotifications: (state) => state.notifications.slice(0, 5)
  },

  actions: {
    async fetchNotifications(params?: { page?: number; type?: string }) {
      const userInfo = getUserInfo()
      const userId = userInfo.id || userInfo.username || ""
      if (!userId) return

      this.loading = true
      try {
        const res = await getNotifications({
          userId,
          page: params?.page || this.page,
          pageSize: this.pageSize,
          type: params?.type
        })
        if (res?.code === 0 && res.data) {
          this.notifications = res.data.items || []
          this.total = res.data.total || 0
          this.page = res.data.page || 1
        }
      } catch (e) {
        console.error("[NotificationStore] fetchNotifications failed:", e)
      } finally {
        this.loading = false
      }
    },

    async fetchUnreadCount() {
      const userInfo = getUserInfo()
      const userId = userInfo.id || userInfo.username || ""
      if (!userId) return

      try {
        const res = await getUnreadCount(userId)
        if (res?.code === 0 && res.data) {
          this.unreadCount = res.data.count || 0
        }
      } catch (e) {
        console.error("[NotificationStore] fetchUnreadCount failed:", e)
      }
    },

    async fetchTodoAggregation() {
      const userInfo = getUserInfo()
      const userId = userInfo.id || userInfo.username || ""
      const shopId = userInfo.shop_id || ""
      if (!userId) return

      try {
        const res = await getTodoAggregation({ userId, shopId })
        if (res?.code === 0 && res.data) {
          this.todoItems = res.data.items || []
          this.todoTotal = res.data.total || 0
        }
      } catch (e) {
        console.error("[NotificationStore] fetchTodoAggregation failed:", e)
      }
    },

    async markAsRead(notificationId: string) {
      try {
        await markRead(notificationId)
        const item = this.notifications.find(n => n._id === notificationId)
        if (item) {
          item.is_read = true
        }
        if (this.unreadCount > 0) this.unreadCount--
      } catch (e) {
        console.error("[NotificationStore] markAsRead failed:", e)
      }
    },

    async markAllAsRead() {
      const userInfo = getUserInfo()
      const userId = userInfo.id || userInfo.username || ""
      if (!userId) return

      try {
        await markAllRead(userId)
        this.notifications.forEach(n => (n.is_read = true))
        this.unreadCount = 0
      } catch (e) {
        console.error("[NotificationStore] markAllAsRead failed:", e)
      }
    },

    async removeNotification(notificationId: string) {
      try {
        await deleteNotification(notificationId)
        const idx = this.notifications.findIndex(n => n._id === notificationId)
        if (idx !== -1) {
          if (!this.notifications[idx].is_read && this.unreadCount > 0) {
            this.unreadCount--
          }
          this.notifications.splice(idx, 1)
          this.total--
        }
      } catch (e) {
        console.error("[NotificationStore] removeNotification failed:", e)
      }
    },

    // Polling: fetch unread count + todo aggregation every 30s
    startPolling() {
      if (this.pollTimer) return
      // Immediate fetch
      this.fetchUnreadCount()
      this.fetchTodoAggregation()
      this.pollTimer = setInterval(() => {
        this.fetchUnreadCount()
        this.fetchTodoAggregation()
      }, 30000)
    },

    stopPolling() {
      if (this.pollTimer) {
        clearInterval(this.pollTimer)
        this.pollTimer = null
      }
    },

    // Full refresh: notifications list + counts + todos
    async refreshAll() {
      await Promise.all([
        this.fetchNotifications(),
        this.fetchUnreadCount(),
        this.fetchTodoAggregation()
      ])
    }
  }
})

export function useNotificationStoreHook() {
  return useNotificationStore(store)
}
