<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from "vue"
import { useRouter } from "vue-router"
import { ElMessageBox } from "element-plus"
import { useNotificationStore } from "@/stores/notification"
import type { NotificationItem, TodoItem } from "@/stores/notification"
import { formatTimeAgo } from "./utils"

defineOptions({ name: "Notifications" })

const router = useRouter()
const notificationStore = useNotificationStore()

const activeTab = ref("all")
const selectedIds = ref<string[]>([])
const loading = ref(false)

const tabs = [
  { key: "all", label: "全部" },
  { key: "todo", label: "待办" },
  { key: "notification", label: "通知" }
]

const typeLabels: Record<string, string> = {
  system: "系统",
  audit: "审核",
  share: "共享",
  ai_task: "AI任务",
  quota: "配额",
  training: "培训"
}

const typeTagType: Record<string, string> = {
  system: "",
  audit: "warning",
  share: "success",
  ai_task: "primary",
  quota: "info",
  training: "danger"
}

const urgencyLabels: Record<string, string> = {
  high: "紧急",
  medium: "一般",
  low: "低"
}

const urgencyTagType: Record<string, string> = {
  high: "danger",
  medium: "warning",
  low: "info"
}

// Filtered notifications (exclude todo-type from notification tab)
const filteredNotifications = computed(() => {
  if (activeTab.value === "todo") return []
  return notificationStore.notifications
})

const todoItems = computed(() => notificationStore.todoItems)

const currentList = computed(() => {
  if (activeTab.value === "todo") return todoItems.value
  return filteredNotifications.value
})

const isEmpty = computed(() => {
  if (activeTab.value === "todo") return todoItems.value.length === 0
  if (activeTab.value === "notification") return filteredNotifications.value.length === 0
  return filteredNotifications.value.length === 0 && todoItems.value.length === 0
})

function handleTabChange(tab: string) {
  activeTab.value = tab
  selectedIds.value = []
  if (tab === "notification" || tab === "all") {
    notificationStore.fetchNotifications({ page: 1 })
  }
}

function handleNotificationClick(item: NotificationItem) {
  if (!item.is_read) {
    notificationStore.markAsRead(item._id)
  }
  if (item.link) {
    router.push(item.link)
  }
}

function handleTodoClick(item: TodoItem) {
  if (item.link) {
    router.push(item.link)
  }
}

function toggleSelect(id: string) {
  const idx = selectedIds.value.indexOf(id)
  if (idx === -1) {
    selectedIds.value.push(id)
  } else {
    selectedIds.value.splice(idx, 1)
  }
}

function isSelected(id: string) {
  return selectedIds.value.includes(id)
}

async function handleMarkAllRead() {
  await notificationStore.markAllAsRead()
}

async function handleBatchDelete() {
  try {
    await ElMessageBox.confirm(`确定删除选中的 ${selectedIds.value.length} 条消息？`, "确认删除", { type: "warning" })
    for (const id of selectedIds.value) {
      await notificationStore.removeNotification(id)
    }
    selectedIds.value = []
  } catch { /* cancelled */ }
}

async function handleDeleteSingle(id: string) {
  try {
    await ElMessageBox.confirm("确定删除该消息？", "确认删除", { type: "warning" })
    await notificationStore.removeNotification(id)
  } catch { /* cancelled */ }
}

function handleRefresh() {
  notificationStore.refreshAll()
}

onMounted(() => {
  notificationStore.refreshAll()
})

onUnmounted(() => {
  // polling continues in store (managed by app lifecycle)
})
</script>

<template>
  <div class="notifications-page p-4">
    <div class="flex items-center justify-between mb-4">
      <h2 class="text-lg font-bold">消息 & 待办中心</h2>
      <div class="flex gap-2">
        <el-button size="small" @click="handleRefresh">
          刷新
        </el-button>
        <el-button
          v-if="activeTab !== 'todo'"
          size="small"
          type="primary"
          :disabled="notificationStore.unreadCount === 0"
          @click="handleMarkAllRead"
        >
          全部已读
        </el-button>
        <el-button
          v-if="selectedIds.length > 0"
          size="small"
          type="danger"
          @click="handleBatchDelete"
        >
          删除选中 ({{ selectedIds.length }})
        </el-button>
      </div>
    </div>

    <!-- Tabs -->
    <el-tabs v-model="activeTab" @tab-change="handleTabChange">
      <el-tab-pane
        v-for="tab in tabs"
        :key="tab.key"
        :label="tab.label"
        :name="tab.key"
      >
        <template #label>
          <span class="flex items-center gap-1">
            {{ tab.label }}
            <el-badge
              v-if="tab.key === 'todo' && notificationStore.todoTotal > 0"
              :value="notificationStore.todoTotal"
              :max="99"
              size="small"
            />
            <el-badge
              v-if="tab.key === 'notification' && notificationStore.unreadCount > 0"
              :value="notificationStore.unreadCount"
              :max="99"
              size="small"
            />
          </span>
        </template>
      </el-tab-pane>
    </el-tabs>

    <!-- Loading -->
    <div v-if="notificationStore.loading" class="flex justify-center py-8">
      <el-icon class="is-loading" :size="24"><i class="ep:loading" /></el-icon>
    </div>

    <!-- Todo List -->
    <div v-else-if="activeTab === 'todo'">
      <div v-if="todoItems.length === 0" class="py-8">
        <el-empty description="暂无待办事项" />
      </div>
      <div v-else class="todo-list">
        <div
          v-for="item in todoItems"
          :key="item.id"
          class="todo-item flex items-center justify-between p-3 mb-2 rounded-lg border border-[var(--el-border-color-light)] cursor-pointer hover:bg-[var(--el-fill-color-light)] transition-colors"
          @click="handleTodoClick(item)"
        >
          <div class="flex items-center gap-3">
            <el-icon :size="20">
              <i :class="item.icon" />
            </el-icon>
            <div>
              <div class="font-medium text-sm">{{ item.title }}</div>
              <div class="text-xs text-[var(--el-text-color-secondary)]">
                {{ item.count }} 项待处理
              </div>
            </div>
          </div>
          <div class="flex items-center gap-2">
            <el-tag :type="urgencyTagType[item.urgency] as any" size="small">
              {{ urgencyLabels[item.urgency] }}
            </el-tag>
            <el-tag type="info" size="small">{{ item.count }}</el-tag>
            <el-icon><i class="ep:arrow-right" /></el-icon>
          </div>
        </div>
      </div>
    </div>

    <!-- Notification List (for 'all' and 'notification' tabs) -->
    <div v-else>
      <!-- Show todos section in 'all' tab -->
      <div v-if="activeTab === 'all' && todoItems.length > 0" class="mb-4">
        <h3 class="text-sm font-medium mb-2 text-[var(--el-text-color-secondary)]">待办事项</h3>
        <div
          v-for="item in todoItems"
          :key="item.id"
          class="todo-item flex items-center justify-between p-3 mb-2 rounded-lg border border-[var(--el-border-color-light)] cursor-pointer hover:bg-[var(--el-fill-color-light)] transition-colors"
          @click="handleTodoClick(item)"
        >
          <div class="flex items-center gap-3">
            <el-icon :size="20">
              <i :class="item.icon" />
            </el-icon>
            <div>
              <div class="font-medium text-sm">{{ item.title }}</div>
              <div class="text-xs text-[var(--el-text-color-secondary)]">
                {{ item.count }} 项待处理
              </div>
            </div>
          </div>
          <el-tag :type="urgencyTagType[item.urgency] as any" size="small">
            {{ urgencyLabels[item.urgency] }}
          </el-tag>
        </div>
        <el-divider />
      </div>

      <!-- Notifications -->
      <div v-if="filteredNotifications.length === 0" class="py-8">
        <el-empty description="暂无消息通知" />
      </div>
      <div v-else class="notification-list">
        <div
          v-for="item in filteredNotifications"
          :key="item._id"
          class="notification-item flex items-start gap-3 p-3 mb-2 rounded-lg border border-[var(--el-border-color-light)] transition-colors"
          :class="{
            'bg-[var(--el-fill-color-lighter)]': !item.is_read,
            'cursor-pointer': item.link
          }"
          @click="handleNotificationClick(item)"
        >
          <!-- Checkbox for batch select -->
          <el-checkbox
            :model-value="isSelected(item._id)"
            @click.stop
            @change="toggleSelect(item._id)"
          />

          <div class="flex-1 min-w-0">
            <div class="flex items-center gap-2 mb-1">
              <el-tag :type="(typeTagType[item.type] as any)" size="small">
                {{ typeLabels[item.type] || item.type }}
              </el-tag>
              <span
                class="font-medium text-sm truncate"
                :class="{ 'font-bold': !item.is_read }"
              >
                {{ item.title }}
              </span>
              <span
                v-if="!item.is_read"
                class="w-2 h-2 rounded-full bg-[var(--el-color-primary)] inline-block flex-shrink-0"
              />
            </div>
            <div v-if="item.content" class="text-xs text-[var(--el-text-color-secondary)] mb-1 truncate">
              {{ item.content }}
            </div>
            <div class="text-xs text-[var(--el-text-color-placeholder)]">
              {{ formatTimeAgo(item.created_at) }}
            </div>
          </div>

          <div class="flex items-center gap-1 flex-shrink-0">
            <el-button
              v-if="!item.is_read"
              type="primary"
              text
              size="small"
              @click.stop="notificationStore.markAsRead(item._id)"
            >
              已读
            </el-button>
            <el-button
              type="danger"
              text
              size="small"
              @click.stop="handleDeleteSingle(item._id)"
            >
              删除
            </el-button>
            <el-icon v-if="item.link"><i class="ep:arrow-right" /></el-icon>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.notifications-page {
  max-width: 900px;
  margin: 0 auto;
}

.todo-item,
.notification-item {
  &:hover {
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.08);
  }
}
</style>
