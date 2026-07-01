<template>
  <view class="login-page">
    <!-- Logo 区域 -->
    <view class="logo-section">
      <view class="logo-icon">📦</view>
      <text class="app-name">AI 素材管家</text>
      <text class="app-desc">拍照记账 · 自动做图 · 智能找货</text>
    </view>

    <!-- 登录表单 -->
    <view class="form-section">
      <!-- 账号输入 -->
      <view class="input-wrapper" :class="{ focused: focusedField === 'username' }">
        <text class="input-icon">👤</text>
        <input
          class="input-field"
          v-model="username"
          placeholder="请输入账号"
          placeholder-class="input-placeholder"
          maxlength="32"
          @focus="focusedField = 'username'"
          @blur="focusedField = ''"
        />
      </view>

      <!-- 密码输入 -->
      <view class="input-wrapper" :class="{ focused: focusedField === 'password' }">
        <text class="input-icon">🔒</text>
        <input
          class="input-field"
          v-model="password"
          placeholder="请输入密码"
          placeholder-class="input-placeholder"
          :password="true"
          maxlength="64"
          @focus="focusedField = 'password'"
          @blur="focusedField = ''"
          @confirm="handleLogin"
        />
      </view>

      <!-- 记住密码 -->
      <view class="remember-row">
        <view class="remember-check" @click="rememberPassword = !rememberPassword">
          <text class="check-icon">{{ rememberPassword ? '☑' : '☐' }}</text>
          <text class="remember-label">记住密码</text>
        </view>
      </view>

      <!-- 错误提示 -->
      <view v-if="errorMsg" class="error-tip">
        <text class="error-icon">⚠️</text>
        <text class="error-text">{{ errorMsg }}</text>
      </view>

      <!-- 登录按钮 -->
      <button
        class="login-btn"
        :class="{ loading: isLoading }"
        :disabled="isLoading"
        @click="handleLogin"
      >
        <text v-if="isLoading">登录中...</text>
        <text v-else>登 录</text>
      </button>
    </view>

    <!-- 页脚 -->
    <view class="footer">
      <text class="version">v2.2 · 账号密码登录</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { login } from '@/utils/cloud.js'
import { saveCredentials, getSavedCredentials, clearSavedCredentials } from '@/utils/auth.js'

const username    = ref('')
const password    = ref('')
const isLoading   = ref(false)
const errorMsg    = ref('')
const focusedField = ref('')
const rememberPassword = ref(false)

// 是否使用了自动填充的凭证（用于登录失败时清除）
let usedSavedCredentials = false

// 页面加载时检查保存的凭证
onMounted(() => {
  const saved = getSavedCredentials()
  if (saved) {
    username.value = saved.username
    password.value = saved.password
    rememberPassword.value = true
    usedSavedCredentials = true
  }
})

// 错误码 -> 友好提示
const ERROR_MSG_MAP = {
  401: '账号不存在或密码错误',
  403: '账号已过期，请联系管理员续费',
  400: '账号或密码不能为空',
  500: '服务器繁忙，请稍后重试',
}

const handleLogin = async () => {
  errorMsg.value = ''

  const u = username.value.trim()
  const p = password.value

  if (!u || !p) {
    errorMsg.value = '账号和密码不能为空'
    return
  }

  isLoading.value = true
  try {
    uni.showLoading({ title: '登录中...', mask: true })

    const res = await login(u, p)

    // 持久化 Token 和用户信息（绝不存密码）
    uni.setStorageSync('auth_token', res.token)
    uni.setStorageSync('user_info', {
      username: res.username,
      role:     res.role,
      is_pro:   res.is_pro,
      shop_id:  res.shop_id,
    })
    // 向后兼容：is_pro_member key -> cloud.js 限制检查使用
    uni.setStorageSync('is_pro_member', res.is_pro || false)

    // 记住密码：登录成功后根据勾选状态保存或清除
    if (rememberPassword.value) {
      saveCredentials(u, p)
    } else {
      clearSavedCredentials()
    }

    uni.hideLoading()
    uni.showToast({ title: '登录成功', icon: 'success', duration: 800 })

    setTimeout(() => {
      uni.switchTab({ url: '/pages/index/index' })
    }, 800)
  } catch (e) {
    uni.hideLoading()
    const code = e.code || e.statusCode || 500
    errorMsg.value = ERROR_MSG_MAP[code] || (e.message || '登录失败，请重试')
    // 使用保存的凭证登录失败时，清除凭证强制重新输入
    if (usedSavedCredentials) {
      clearSavedCredentials()
      usedSavedCredentials = false
      rememberPassword.value = false
    }
  } finally {
    isLoading.value = false
  }
}
</script>

<style lang="scss" scoped>
.login-page {
  min-height: 100vh;
  background: linear-gradient(160deg, #f0f4ff 0%, #f8f9fa 60%);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 0 64rpx;
}

/* ── Logo ── */
.logo-section {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 80rpx;
}
.logo-icon {
  font-size: 128rpx;
  margin-bottom: 24rpx;
}
.app-name {
  font-size: 48rpx;
  font-weight: 700;
  color: #1a1a1a;
  margin-bottom: 12rpx;
}
.app-desc {
  font-size: 26rpx;
  color: #888;
}

/* ── Form ── */
.form-section {
  width: 100%;
  max-width: 680rpx;
  display: flex;
  flex-direction: column;
  gap: 24rpx;
}

.input-wrapper {
  display: flex;
  align-items: center;
  background: #fff;
  border: 2rpx solid #e8ecf0;
  border-radius: 16rpx;
  padding: 0 32rpx;
  height: 96rpx;
  transition: border-color 0.2s;
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.04);

  &.focused {
    border-color: #1677ff;
    box-shadow: 0 0 0 4rpx rgba(22, 119, 255, 0.12);
  }
}
.input-icon {
  font-size: 36rpx;
  margin-right: 20rpx;
  flex-shrink: 0;
}
.input-field {
  flex: 1;
  font-size: 30rpx;
  color: #1a1a1a;
  height: 100%;
}
.input-placeholder {
  color: #bbb;
  font-size: 28rpx;
}

/* ── Remember password ── */
.remember-row {
  display: flex;
  justify-content: flex-start;
  padding: 4rpx 8rpx;
}
.remember-check {
  display: flex;
  align-items: center;
  gap: 8rpx;
}
.check-icon {
  font-size: 32rpx;
  color: #1677ff;
}
.remember-label {
  font-size: 26rpx;
  color: #666;
}

/* ── Error tip ── */
.error-tip {
  display: flex;
  align-items: center;
  gap: 12rpx;
  background: #fff2f0;
  border: 1rpx solid #ffccc7;
  border-radius: 12rpx;
  padding: 16rpx 24rpx;
}
.error-icon {
  font-size: 28rpx;
  flex-shrink: 0;
}
.error-text {
  font-size: 26rpx;
  color: #ff4d4f;
  line-height: 1.5;
}

/* ── Login button ── */
.login-btn {
  width: 100%;
  height: 96rpx;
  background: #1677ff;
  border-radius: 48rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 32rpx;
  color: #fff;
  font-weight: 600;
  border: none;
  margin-top: 8rpx;
  box-shadow: 0 8rpx 24rpx rgba(22, 119, 255, 0.35);
  transition: opacity 0.2s;

  &.loading,
  &[disabled] {
    opacity: 0.6;
    box-shadow: none;
  }

  &::after {
    border: none;
  }
}

/* ── Footer ── */
.footer {
  position: fixed;
  bottom: 60rpx;
  text-align: center;
}
.version {
  font-size: 22rpx;
  color: #ccc;
}
</style>
