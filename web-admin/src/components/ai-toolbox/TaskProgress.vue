<script setup lang="ts">
import { computed } from "vue"
import { CircleCheckFilled, CircleCloseFilled, Loading } from "@element-plus/icons-vue"

defineOptions({ name: "TaskProgress" })

const props = defineProps<{
  status: "queued" | "processing" | "completed" | "failed" | "retrying"
  progress?: number
  error?: string
  retryCount?: number
  taskType?: string
}>()

const statusConfig = computed(() => {
  switch (props.status) {
    case "queued":
      return { type: "" as const, text: "排队中", icon: null, percentage: 0 }
    case "processing":
      return { type: "" as const, text: "处理中", icon: Loading, percentage: props.progress ?? 60 }
    case "retrying":
      return { type: "warning" as const, text: `重试中 (${props.retryCount || 1}/3)`, icon: Loading, percentage: props.progress ?? 30 }
    case "completed":
      return { type: "success" as const, text: "已完成", icon: CircleCheckFilled, percentage: 100 }
    case "failed":
      return { type: "exception" as const, text: "失败", icon: CircleCloseFilled, percentage: 100 }
    default:
      return { type: "" as const, text: "未知", icon: null, percentage: 0 }
  }
})

const isActive = computed(() => ["processing", "queued", "retrying"].includes(props.status))
</script>

<template>
  <div class="task-progress">
    <div class="progress-header">
      <el-icon v-if="statusConfig.icon" class="status-icon" :class="{ 'is-active': isActive }">
        <component :is="statusConfig.icon" />
      </el-icon>
      <span class="status-text">{{ statusConfig.text }}</span>
      <span v-if="taskType" class="task-type">{{ taskType === "remove_bg" ? "抠图" : "放大" }}</span>
    </div>
    <el-progress
      :percentage="statusConfig.percentage"
      :status="statusConfig.type"
      :indeterminate="isActive"
      :stroke-width="6"
    />
    <p v-if="error && status === 'failed'" class="error-text">{{ error }}</p>
  </div>
</template>

<style scoped>
.task-progress {
  padding: 12px;
  border-radius: 8px;
  background: var(--el-fill-color-lighter);
}

.progress-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.status-icon {
  font-size: 16px;
}

.status-icon.is-active {
  animation: spin 1s linear infinite;
  color: var(--el-color-primary);
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.status-text {
  font-size: 14px;
  font-weight: 500;
  color: var(--el-text-color-primary);
}

.task-type {
  margin-left: auto;
  font-size: 12px;
  padding: 2px 8px;
  border-radius: 4px;
  background: var(--el-color-primary-light-9);
  color: var(--el-color-primary);
}

.error-text {
  margin: 8px 0 0;
  font-size: 12px;
  color: var(--el-color-danger);
}
</style>
