<template>
  <div class="error-page">
    <el-result icon="warning" title="403" sub-title="抱歉，您没有权限访问此页面">
      <template #extra><el-button type="primary" @click="$router.back()">返回</el-button></template>
    </el-result>
  </div>
</template>
<style scoped>.error-page { min-height: 100vh; display: flex; align-items: center; justify-content: center; }</style>
