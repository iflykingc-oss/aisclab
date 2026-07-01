<template>
  <div class="login-page">
    <el-card class="login-card">
      <h2>AI 素材管家</h2>
      <el-form :model="form">
        <el-form-item><el-input v-model="form.username" placeholder="账号" prefix-icon="User" /></el-form-item>
        <el-form-item><el-input v-model="form.password" type="password" placeholder="密码" prefix-icon="Lock" show-password /></el-form-item>
        <el-button type="primary" style="width: 100%" @click="handleLogin" :loading="loading">登录</el-button>
      </el-form>
      <div v-if="errorMsg" class="error-msg">{{ errorMsg }}</div>
    </el-card>
  </div>
</template>
<script setup lang="ts">
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { User, Lock } from '@element-plus/icons-vue'
import { login } from '@/api/cloud'

const router = useRouter()
const loading = ref(false)
const errorMsg = ref('')
const form = reactive({ username: '', password: '' })

async function handleLogin() {
  loading.value = true
  errorMsg.value = ''
  try {
    const result = await login(form.username, form.password)
    if (result.success) {
      router.push('/')
    } else {
      errorMsg.value = result.message || '登录失败'
    }
  } catch (e: any) {
    errorMsg.value = e.message || '登录异常'
  } finally {
    loading.value = false
  }
}
</script>
<style scoped>
.login-page { min-height: 100vh; display: flex; align-items: center; justify-content: center; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); }
.login-card { width: 400px; padding: 20px; }
.login-card h2 { text-align: center; margin-bottom: 30px; color: #333; }
.error-msg { color: #f56c6c; text-align: center; margin-top: 10px; font-size: 14px; }
</style>
