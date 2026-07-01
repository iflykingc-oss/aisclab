<script setup lang="ts">
import { computed, onMounted } from "vue"
import { useRouter } from "vue-router"
import { useNotificationStore } from "@/stores/notification"
import type { TodoItem } from "@/stores/notification"

defineOptions({ name: "TodoWidget" })

const router = useRouter()
const notificationStore = useNotificationStore()

const todoItems = computed(() => notificationStore.todoItems)
const todoTotal = computed(() => notificationStore.todoTotal)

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

function handleClick(item: TodoItem) {
  if (item.link) {
    router.push(item.link)
  }
}

onMounted(() => {
  if (todoItems.value.length === 0) {
    notificationStore.fetchTodoAggregation()
  }
})
</script>

<template>
  <div class="todo-widget">
    <div class="flex items-center justify-between mb-3">
      <span class="text-sm font-medium">待办事项</span>
      <el-badge v-if="todoTotal > 0" :value="todoTotal" :max="99" />
    </div>

    <div v-if="todoItems.length === 0" class="py-4">
      <el-empty description="暂无待办" :image-size="48" />
    </div>

    <div v-else class="todo-list">
      <div
        v-for="item in todoItems"
        :key="item.id"
        class="todo-item flex items-center justify-between p-2 mb-1.5 rounded cursor-pointer hover:bg-[var(--el-fill-color-light)] transition-colors"
        @click="handleClick(item)"
      >
        <div class="flex items-center gap-2">
          <el-icon :size="16">
            <i :class="item.icon" />
          </el-icon>
          <span class="text-sm">{{ item.title }}</span>
        </div>
        <div class="flex items-center gap-1.5">
          <el-tag :type="urgencyTagType[item.urgency] as any" size="small">
            {{ urgencyLabels[item.urgency] }}
          </el-tag>
          <el-tag type="info" size="small">{{ item.count }}</el-tag>
        </div>
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.todo-widget {
  .todo-item {
    &:hover {
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
    }
  }
}
</style>
