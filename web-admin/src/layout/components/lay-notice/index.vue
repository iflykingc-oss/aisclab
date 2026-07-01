<script setup lang="ts">
import { useI18n } from "vue-i18n"
import { ref, computed, onMounted, onUnmounted } from "vue"
import { useRouter } from "vue-router"
import { useNotificationStore } from "@/stores/notification"
import { formatTimeAgo } from "@/views/notifications/utils"
import NoticeList from "./components/NoticeList.vue"
import type { ListItem } from "./data"
import { safeTagType } from "@/utils/tag"

import BellIcon from "~icons/lucide/bell"
import ArrowRightIcon from "~icons/ri/arrow-right-s-line"

const { t } = useI18n()
const router = useRouter()
const notificationStore = useNotificationStore()
const dropdownRef = ref()
const activeKey = ref("1")

// Build tab data from store
const notices = computed(() => {
  const notificationItems: ListItem[] = notificationStore.notifications.slice(0, 5).map(n => ({
    _id: n._id,
    avatar: "",
    title: n.title,
    description: n.content || "",
    datetime: formatTimeAgo(n.created_at),
    type: "notification",
    is_read: n.is_read,
    link: n.link,
    extra: typeLabels[n.type] || n.type,
    status: safeTagType(typeTagType[n.type] || "info")
  }))

  const todoItems: ListItem[] = notificationStore.todoItems.map(t => ({
    _id: t.id,
    avatar: "",
    title: t.title,
    description: `${t.count} 项待处理`,
    datetime: "",
    type: "todo",
    link: t.link,
    extra: urgencyLabels[t.urgency] || t.urgency,
    status: safeTagType(urgencyTagType[t.urgency] || "info")
  }))

  return [
    {
      key: "1",
      name: "通知",
      list: notificationItems,
      emptyText: "暂无通知"
    },
    {
      key: "2",
      name: "待办",
      list: todoItems,
      emptyText: "暂无待办"
    }
  ]
})

const typeLabels: Record<string, string> = {
  system: "系统",
  audit: "审核",
  share: "共享",
  ai_task: "AI任务",
  quota: "配额",
  training: "培训"
}

const typeTagType: Record<string, string> = {
  system: "info",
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

const getLabel = computed(
  () => (item: { name: string; list: ListItem[] }) =>
    item.name + (item.list.length > 0 ? `(${item.list.length})` : "")
)

const currentNoticeHasData = computed(() => {
  const current = notices.value.find(item => item.key === activeKey.value)
  return current && current.list.length > 0
})

const hasAnyNoticeData = computed(() => {
  return notificationStore.badgeCount > 0
})

const badgeCount = computed(() => notificationStore.badgeCount)

const onWatchMore = () => {
  dropdownRef.value.handleClose()
  router.push("/notifications")
}

const onMarkAsRead = async () => {
  if (activeKey.value === "1") {
    await notificationStore.markAllAsRead()
  }
}

// Start polling on mount
onMounted(() => {
  notificationStore.startPolling()
})

onUnmounted(() => {
  notificationStore.stopPolling()
})
</script>

<template>
  <el-dropdown ref="dropdownRef" trigger="click" placement="bottom-end">
    <span
      :class="['dropdown-badge', 'navbar-bg-hover', 'select-none', 'mr-1.75']"
    >
      <el-badge
        :hidden="badgeCount === 0"
        :value="badgeCount"
        :max="99"
        :offset="[-6, 2]"
      >
        <span class="header-notice-icon">
          <IconifyIconOffline :icon="BellIcon" />
        </span>
      </el-badge>
    </span>
    <template #dropdown>
      <el-dropdown-menu>
        <el-tabs
          v-model="activeKey"
          :stretch="true"
          class="dropdown-tabs"
          :style="{ width: notices.length === 0 ? '200px' : '330px' }"
        >
          <el-empty
            v-if="notices.length === 0"
            description="暂无消息"
            :image-size="60"
          />
          <span v-else>
            <template v-for="item in notices" :key="item.key">
              <el-tab-pane :label="getLabel(item)" :name="`${item.key}`">
                <el-scrollbar max-height="345px">
                  <div class="noticeList-container">
                    <NoticeList :list="item.list" :emptyText="item.emptyText" />
                  </div>
                </el-scrollbar>
              </el-tab-pane>
            </template>
          </span>
        </el-tabs>
        <div
          class="border-t border-t-(--el-border-color-light) text-sm"
        >
          <div class="flex-bc m-1">
            <el-button type="primary" size="small" text @click="onWatchMore">
              {{ t("buttons.pureWatchMore") }}
              <IconifyIconOffline :icon="ArrowRightIcon" />
            </el-button>
            <el-button
              v-if="activeKey === '1' && notificationStore.unreadCount > 0"
              type="primary"
              size="small"
              text
              @click="onMarkAsRead"
            >
              {{ t("buttons.pureMarkAsRead") }}
            </el-button>
          </div>
        </div>
      </el-dropdown-menu>
    </template>
  </el-dropdown>
</template>

<style lang="scss" scoped>
@keyframes pure-bell-ring {
  0%,
  100% {
    transform-origin: top;
  }

  15% {
    transform: rotateZ(10deg);
  }

  30% {
    transform: rotateZ(-10deg);
  }

  45% {
    transform: rotateZ(5deg);
  }

  60% {
    transform: rotateZ(-5deg);
  }

  75% {
    transform: rotateZ(2deg);
  }
}

.dropdown-badge {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 48px;
  cursor: pointer;

  .header-notice-icon {
    font-size: 16px;
  }

  &:hover {
    .header-notice-icon svg {
      animation: pure-bell-ring 1s both;
    }
  }
}

.dropdown-tabs {
  .noticeList-container {
    padding: 15px 24px 0;
  }

  :deep(.el-tabs__header) {
    margin: 0;
  }

  :deep(.el-tabs__nav-wrap)::after {
    height: 1px;
  }

  :deep(.el-tabs__nav-wrap) {
    padding: 0 36px;
  }
}
</style>
