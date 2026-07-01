<script setup lang="ts">
defineOptions({ name: "ReStatus" });

defineProps<{
  /** Type of status to display */
  type?: "empty" | "error" | "network" | "permission";
  /** Custom description text */
  description?: string;
  /** Custom image size in px */
  imageSize?: number;
}>();

defineEmits<{
  retry: [];
}>();

const defaultConfig = {
  empty: {
    image: "",
    desc: "暂无数据"
  },
  error: {
    image: "",
    desc: "加载失败，请稍后重试"
  },
  network: {
    image: "",
    desc: "网络连接异常，请检查网络"
  },
  permission: {
    image: "",
    desc: "暂无权限访问"
  }
};
</script>

<template>
  <div class="re-status">
    <el-empty
      :description="description || defaultConfig[type || 'empty'].desc"
      :image-size="imageSize || 120"
    >
      <template #default>
        <slot />
      </template>
      <template #description>
        <slot name="description">
          <span class="re-status__desc">{{ description || defaultConfig[type || 'empty'].desc }}</span>
        </slot>
      </template>
    </el-empty>
    <el-button
      v-if="type === 'error' || type === 'network'"
      type="primary"
      size="small"
      @click="$emit('retry')"
      style="margin-top: 8px"
    >
      重试
    </el-button>
  </div>
</template>

<style scoped>
.re-status {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px 20px;
}

.re-status__desc {
  color: #909399;
  font-size: 14px;
}
</style>
