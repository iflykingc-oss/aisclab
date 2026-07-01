<script setup lang="ts">
defineOptions({ name: "PageSkeleton" });

defineProps<{
  /** Number of card rows to show */
  rows?: number;
  /** Whether to show a header skeleton */
  showHeader?: boolean;
}>();
</script>

<template>
  <div class="page-skeleton">
    <el-skeleton :rows="rows || 6" animated>
      <template #template>
        <div v-if="showHeader !== false" class="skeleton-header">
          <el-skeleton-item
            variant="h1"
            style="width: 30%; height: 28px; margin-bottom: 16px"
          />
          <el-skeleton-item
            variant="text"
            style="width: 50%; height: 16px; margin-bottom: 24px"
          />
        </div>
        <div class="skeleton-cards">
          <div v-for="i in 3" :key="i" class="skeleton-card">
            <el-skeleton-item
              variant="image"
              style="width: 100%; height: 120px; border-radius: 8px"
            />
            <el-skeleton-item
              variant="h3"
              style="width: 60%; height: 18px; margin: 12px 0 8px"
            />
            <el-skeleton-item
              variant="text"
              style="width: 100%; height: 14px"
            />
            <el-skeleton-item
              variant="text"
              style="width: 80%; height: 14px"
            />
          </div>
        </div>
      </template>
    </el-skeleton>
  </div>
</template>

<style scoped>
.page-skeleton {
  padding: 20px;
}

.skeleton-header {
  margin-bottom: 24px;
}

.skeleton-cards {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 16px;
}

.skeleton-card {
  padding: 16px;
  background: #fff;
  border-radius: 12px;
  border: 1px solid #ebeef5;
}
</style>
