<template>
  <div class="redirect-container">
    <div class="loading-spinner">加载中...</div>
  </div>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const route = useRoute()
const router = useRouter()

onMounted(() => {
  const { path, query } = route
  if (path && query.redirect) {
    router.replace({ path: query.redirect as string })
  } else {
    router.replace('/')
  }
})
</script>

<style scoped>
.redirect-container {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100vh;
  background: #f5f7fa;
}
.loading-spinner {
  font-size: 16px;
  color: #606266;
}
</style>
