<template>
  <view class="eq-page">
    <!-- 搜索栏 -->
    <view class="eq-search-bar">
      <u-search
        v-model="searchKeyword"
        placeholder="搜索员工用户名"
        :show-action="false"
        bg-color="#f5f6fa"
        @change="onSearchChange"
      />
    </view>

    <!-- 员工列表 -->
    <scroll-view scroll-y class="eq-scroll">
      <view v-if="loading" class="eq-loading">
        <u-loading-icon />
        <text class="eq-loading-text">加载中...</text>
      </view>

      <view v-else-if="filteredList.length === 0" class="eq-empty">
        <u-empty mode="data" text="暂无员工数据" />
      </view>

      <view v-else>
        <view
          v-for="emp in filteredList"
          :key="emp._id"
          class="eq-card"
        >
          <!-- 员工信息头部 -->
          <view class="eq-card-header">
            <view class="eq-avatar">
              <text class="eq-avatar-text">{{ (emp.username || '?')[0].toUpperCase() }}</text>
            </view>
            <view class="eq-info">
              <text class="eq-username">{{ emp.username || '未知用户' }}</text>
              <view class="eq-role-tag">
                <text class="eq-role-text">{{ roleLabel(emp.role) }}</text>
              </view>
            </view>
            <u-button
              type="primary"
              size="mini"
              class="eq-adjust-btn"
              @click="openAdjustDialog(emp)"
            >
              调整配额
            </u-button>
          </view>

          <!-- 配额详情 -->
          <view class="eq-quota-grid">
            <view class="eq-quota-cell">
              <text class="eq-quota-label">📷 OCR</text>
              <text class="eq-quota-val">{{ getQuota(emp, 'ocr') }}</text>
            </view>
            <view class="eq-quota-cell">
              <text class="eq-quota-label">🔊 语音</text>
              <text class="eq-quota-val">{{ getQuota(emp, 'voice') }}</text>
            </view>
            <view class="eq-quota-cell">
              <text class="eq-quota-label">✍️ 文案</text>
              <text class="eq-quota-val">{{ getQuota(emp, 'copy') }}</text>
            </view>
            <view class="eq-quota-cell">
              <text class="eq-quota-label">🖼️ 海报</text>
              <text class="eq-quota-val">{{ getQuota(emp, 'poster') }}</text>
            </view>
            <view class="eq-quota-cell">
              <text class="eq-quota-label">📊 分析</text>
              <text class="eq-quota-val">{{ getQuota(emp, 'insight') }}</text>
            </view>
          </view>
        </view>
      </view>

      <view style="height: 40rpx;" />
    </scroll-view>

    <!-- 调整配额弹窗 -->
    <u-popup
      :show="showAdjust"
      mode="bottom"
      :round="20"
      @close="closeAdjustDialog"
    >
      <view class="eq-popup">
        <view class="eq-popup-header">
          <text class="eq-popup-title">调整配额</text>
          <text class="eq-popup-subtitle">{{ currentEmp ? currentEmp.username : '' }}</text>
        </view>

        <view class="eq-popup-form">
          <view class="eq-form-row">
            <text class="eq-form-label">📷 OCR 增加</text>
            <u-number-box
              v-model="adjustForm.ocr"
              :min="0"
              :max="999"
              integer
            />
          </view>
          <view class="eq-form-row">
            <text class="eq-form-label">🔊 语音 增加</text>
            <u-number-box
              v-model="adjustForm.voice"
              :min="0"
              :max="999"
              integer
            />
          </view>
          <view class="eq-form-row">
            <text class="eq-form-label">✍️ 文案 增加</text>
            <u-number-box
              v-model="adjustForm.copy"
              :min="0"
              :max="999"
              integer
            />
          </view>
          <view class="eq-form-row">
            <text class="eq-form-label">🖼️ 海报 增加</text>
            <u-number-box
              v-model="adjustForm.poster"
              :min="0"
              :max="999"
              integer
            />
          </view>
          <view class="eq-form-row">
            <text class="eq-form-label">📊 分析 增加</text>
            <u-number-box
              v-model="adjustForm.insight"
              :min="0"
              :max="999"
              integer
            />
          </view>
        </view>

        <view class="eq-popup-actions">
          <u-button class="eq-cancel-btn" @click="closeAdjustDialog">取消</u-button>
          <u-button
            type="primary"
            class="eq-confirm-btn"
            :loading="adjusting"
            @click="submitAdjust"
          >
            确认调整
          </u-button>
        </view>
        <view style="height: 20rpx;" />
      </view>
    </u-popup>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'

// ─── State ───────────────────────────────────────────────────────────────
const loading = ref(false)
const adjusting = ref(false)
const searchKeyword = ref('')
const employeeList = ref([])
const showAdjust = ref(false)
const currentEmp = ref(null)

const adjustForm = ref({
  ocr: 0,
  voice: 0,
  copy: 0,
  poster: 0,
  insight: 0,
})

// ─── Computed ────────────────────────────────────────────────────────────
const filteredList = computed(() => {
  const kw = searchKeyword.value.trim().toLowerCase()
  if (!kw) return employeeList.value
  return employeeList.value.filter(emp =>
    (emp.username || '').toLowerCase().includes(kw)
  )
})

// ─── Utils ───────────────────────────────────────────────────────────────
function roleLabel(role) {
  const map = { boss: '店长', staff: '店员', admin: '管理员' }
  return map[role] || role || '店员'
}

function getQuota(emp, key) {
  const remaining = emp.quota_remaining || {}
  const defaults = { ocr: 5, voice: 3, copy: 2, poster: 10, insight: 10 }
  const val = remaining[key]
  return val !== undefined ? val : defaults[key]
}

function getShopId() {
  return getApp().globalData.shopId || ''
}

// ─── Load employees ──────────────────────────────────────────────────────
async function loadEmployees() {
  loading.value = true
  try {
    const res = await uni.cloud.callFunction({
      name: 'auth-service',
      data: {
        action: 'listUsers',
        shop_id: getShopId(),
      },
    })
    const result = res.result || {}
    employeeList.value = result.users || result.data || []
  } catch (e) {
    console.warn('[EmployeeQuota] loadEmployees error:', e)
    uni.showToast({ title: '加载失败，请重试', icon: 'none' })
  } finally {
    loading.value = false
  }
}

// ─── Adjust dialog ───────────────────────────────────────────────────────
function openAdjustDialog(emp) {
  currentEmp.value = emp
  adjustForm.value = { ocr: 0, voice: 0, copy: 0, poster: 0, insight: 0 }
  showAdjust.value = true
}

function closeAdjustDialog() {
  showAdjust.value = false
  currentEmp.value = null
}

async function submitAdjust() {
  if (!currentEmp.value) return

  const quotaAdd = {
    ocr: Number(adjustForm.value.ocr) || 0,
    voice: Number(adjustForm.value.voice) || 0,
    copy: Number(adjustForm.value.copy) || 0,
    poster: Number(adjustForm.value.poster) || 0,
    insight: Number(adjustForm.value.insight) || 0,
  }

  const total = Object.values(quotaAdd).reduce((s, v) => s + v, 0)
  if (total === 0) {
    uni.showToast({ title: '请至少调整一项配额', icon: 'none' })
    return
  }

  adjusting.value = true
  try {
    const res = await uni.cloud.callFunction({
      name: 'product-service',
      data: {
        action: 'adjustUserQuota',
        shop_id: getShopId(),
        data: {
          userId: currentEmp.value._id,
          quotaAdd,
        },
      },
    })
    const result = res.result || {}
    if (result.success || result.code === 0) {
      // Update local quota_remaining optimistically
      const emp = employeeList.value.find(e => e._id === currentEmp.value._id)
      if (emp) {
        if (!emp.quota_remaining) {
          emp.quota_remaining = { ocr: 5, voice: 3, copy: 2, poster: 10, insight: 10 }
        }
        for (const key of Object.keys(quotaAdd)) {
          emp.quota_remaining[key] = (emp.quota_remaining[key] || 0) + quotaAdd[key]
        }
      }
      uni.showToast({ title: '配额调整成功', icon: 'success' })
      closeAdjustDialog()
    } else {
      uni.showToast({ title: result.message || '调整失败', icon: 'none' })
    }
  } catch (e) {
    console.warn('[EmployeeQuota] submitAdjust error:', e)
    uni.showToast({ title: '操作失败，请重试', icon: 'none' })
  } finally {
    adjusting.value = false
  }
}

function onSearchChange(val) {
  searchKeyword.value = val
}

// ─── Lifecycle ───────────────────────────────────────────────────────────
onMounted(() => {
  loadEmployees()
})
</script>

<style lang="scss" scoped>
.eq-page {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  background: #f5f6fa;
}

// 搜索栏
.eq-search-bar {
  background: #ffffff;
  padding: 20rpx 24rpx;
  border-bottom: 1rpx solid #f0f0f0;
}

// 滚动区域
.eq-scroll {
  flex: 1;
  padding-top: 16rpx;
}

// 加载状态
.eq-loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 80rpx 0;
  gap: 20rpx;
}

.eq-loading-text {
  font-size: 26rpx;
  color: #999;
}

// 空状态
.eq-empty {
  padding: 80rpx 0;
}

// 员工卡片
.eq-card {
  background: #ffffff;
  border-radius: 16rpx;
  margin: 0 24rpx 20rpx;
  padding: 24rpx;
  box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.04);
}

.eq-card-header {
  display: flex;
  flex-direction: row;
  align-items: center;
  margin-bottom: 24rpx;
}

// 头像
.eq-avatar {
  width: 72rpx;
  height: 72rpx;
  border-radius: 50%;
  background: #1677ff;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.eq-avatar-text {
  font-size: 30rpx;
  color: #ffffff;
  font-weight: 700;
}

// 员工信息
.eq-info {
  flex: 1;
  margin-left: 20rpx;
  display: flex;
  flex-direction: column;
  gap: 8rpx;
}

.eq-username {
  font-size: 30rpx;
  font-weight: 600;
  color: #1a1a1a;
}

.eq-role-tag {
  display: inline-flex;
  background: #e6f4ff;
  border-radius: 8rpx;
  padding: 4rpx 12rpx;
  align-self: flex-start;
}

.eq-role-text {
  font-size: 22rpx;
  color: #1677ff;
}

// 调整按钮
.eq-adjust-btn {
  flex-shrink: 0;
}

// 配额网格
.eq-quota-grid {
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  gap: 16rpx;
  background: #f5f6fa;
  border-radius: 12rpx;
  padding: 20rpx;
}

.eq-quota-cell {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6rpx;
  min-width: 100rpx;
  flex: 1;
}

.eq-quota-label {
  font-size: 22rpx;
  color: #888;
}

.eq-quota-val {
  font-size: 32rpx;
  font-weight: 700;
  color: #1677ff;
  font-family: monospace;
}

// 弹窗
.eq-popup {
  padding: 32rpx 32rpx 0;
  padding-bottom: calc(20rpx + env(safe-area-inset-bottom));
  display: flex;
  flex-direction: column;
}

.eq-popup-header {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8rpx;
  margin-bottom: 32rpx;
}

.eq-popup-title {
  font-size: 32rpx;
  font-weight: 700;
  color: #1a1a1a;
}

.eq-popup-subtitle {
  font-size: 26rpx;
  color: #888;
}

// 表单
.eq-popup-form {
  display: flex;
  flex-direction: column;
  gap: 24rpx;
  margin-bottom: 32rpx;
}

.eq-form-row {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  background: #f5f6fa;
  border-radius: 12rpx;
  padding: 16rpx 20rpx;
}

.eq-form-label {
  font-size: 26rpx;
  color: #333;
  flex: 1;
}

// 弹窗按钮
.eq-popup-actions {
  display: flex;
  flex-direction: row;
  gap: 20rpx;
}

.eq-cancel-btn {
  flex: 1;
}

.eq-confirm-btn {
  flex: 2;
}
</style>
