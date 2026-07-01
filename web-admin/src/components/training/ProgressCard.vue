<script setup lang="ts">
defineOptions({ name: "ProgressCard" });

defineProps<{
  title: string;
  progress: number;
  status?: string;
  deadline?: number;
  priority?: string;
  completedCount?: number;
  targetCount?: number;
}>();

const priorityMap: Record<string, { label: string; type: "danger" | "warning" | "info" }> = {
  urgent: { label: "紧急", type: "danger" },
  normal: { label: "普通", type: "warning" },
  low: { label: "低", type: "info" }
};

function formatDeadline(ts?: number) {
  if (!ts) return "无截止日期";
  const d = new Date(ts);
  const now = new Date();
  const diff = ts - now.getTime();
  const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
  if (days < 0) return "已过期";
  if (days === 0) return "今天截止";
  if (days <= 3) return `${days}天后截止`;
  return d.toLocaleDateString("zh-CN");
}
</script>

<template>
  <el-card shadow="hover" class="progress-card">
    <div class="progress-card__header">
      <h4 class="progress-card__title">{{ title }}</h4>
      <el-tag
        v-if="priority && priorityMap[priority]"
        :type="priorityMap[priority].type"
        size="small"
      >
        {{ priorityMap[priority].label }}
      </el-tag>
    </div>

    <div class="progress-card__stats" v-if="completedCount != null && targetCount != null">
      <span class="stats-text">{{ completedCount }}/{{ targetCount }} 人已完成</span>
    </div>

    <div class="progress-card__bar">
      <el-progress
        :percentage="progress"
        :stroke-width="10"
        :status="progress >= 100 ? 'success' : undefined"
      />
    </div>

    <div class="progress-card__footer">
      <span class="deadline-text" :class="{ overdue: deadline && deadline < Date.now() }">
        {{ formatDeadline(deadline) }}
      </span>
      <el-tag v-if="status" :type="status === 'active' ? 'success' : 'info'" size="small">
        {{ status === "active" ? "进行中" : status === "completed" ? "已完成" : "已过期" }}
      </el-tag>
    </div>
  </el-card>
</template>

<style scoped lang="scss">
.progress-card {
  border-radius: 10px;
  transition: all 0.2s;

  &:hover {
    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.08);
  }

  &__header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    margin-bottom: 12px;
  }

  &__title {
    margin: 0;
    font-size: 15px;
    font-weight: 600;
    color: #303133;
    flex: 1;
    margin-right: 8px;
  }

  &__stats {
    margin-bottom: 8px;

    .stats-text {
      font-size: 13px;
      color: #606266;
    }
  }

  &__bar {
    margin-bottom: 10px;
  }

  &__footer {
    display: flex;
    justify-content: space-between;
    align-items: center;

    .deadline-text {
      font-size: 12px;
      color: #909399;

      &.overdue {
        color: #f56c6c;
        font-weight: 500;
      }
    }
  }
}
</style>
