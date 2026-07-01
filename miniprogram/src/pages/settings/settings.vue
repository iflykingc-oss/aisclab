<template>
  <view class="settings-page">
    <view class="section">
      <text class="title">行业模板</text>
      <view v-if="!showIndustryPicker" class="field">
        <text class="label">当前行业</text>
        <view class="field-right">
          <text class="value">{{ currentIndustryName }}</text>
          <u-button type="primary" size="mini" plain @click="showIndustryPicker = true">切换</u-button>
        </view>
      </view>
      <view v-if="showIndustryPicker" class="industry-picker">
        <view
          v-for="ind in industryList"
          :key="ind.id"
          class="industry-card"
          :class="{ 'industry-card--active': selectedIndustry === ind.id }"
          @click="selectedIndustry = ind.id"
        >
          <text class="ind-icon">{{ ind.icon }}</text>
          <view class="ind-info">
            <text class="ind-name">{{ ind.name }}</text>
            <text class="ind-desc">{{ ind.description }}</text>
          </view>
          <text class="ind-count">{{ ind.count }} 条模板</text>
        </view>
        <view class="industry-actions">
          <u-button type="info" plain size="small" @click="showIndustryPicker = false">取消</u-button>
          <u-button type="primary" size="small" :loading="importingTemplate" @click="applyIndustry">应用行业模板</u-button>
        </view>
      </view>
    </view>

    <view class="section">
      <text class="title">云端配置</text>
      <view class="field">
        <text class="label">EnvID</text>
        <input class="input" v-model="envId" placeholder="cloudbase-xxxxxxxx" />
      </view>
      <view class="field">
        <text class="label">连接状态</text>
        <text class="value" :class="cloudStatus === 'ok' ? 'status-ok' : 'status-err'">{{ cloudStatusText }}</text>
      </view>
      <view class="field switch-row">
        <text class="label">云端优先模式</text>
        <switch :checked="cfModeEnabled" @change="toggleCFMode" color="#1677ff" />
      </view>
      <view class="field-hint" v-if="cfModeEnabled">✨数据将优先同步到云端</view>
      <view class="field-hint" v-else>ℹ️ 当前为本地存储模式，数据保存在设备中</view>
      <view class="test-row">
        <u-button type="primary" size="small" :loading="testingCloud" @click="testCloudEnv">🔍 测试云端连接</u-button>
      </view>
    </view>

    <view class="section">
      <text class="title">AI &amp; OCR 配置</text>
      <view class="field">
        <text class="label">AI 模型</text>
        <text class="value">qwen-turbo</text>
      </view>
      <view class="field">
        <text class="label">API Key</text>
        <input class="input" type="text" v-model="apiKey" placeholder="请输入 DashScope Key" :password="!showKey" />
        <view class="eye-icon" @click="showKey = !showKey">{{ showKey ? '🙈' : '👁️' }}</view>
      </view>
      <view class="field switch-row">
        <text class="label">AI 文案生成</text>
        <switch :checked="aiEnabled" @change="toggleAI" color="#07C160" />
      </view>
      <view class="test-row">
        <u-button type="success" size="small" :loading="testingApi" @click="testApiKey">🔍 验证 API Key</u-button>
        <text v-if="apiTestResult" class="test-result" :class="apiTestResult.type">{{ apiTestResult.text }}</text>
      </view>
    </view>

    <!-- Audit Center: Admin + Boss only -->
    <view v-if="isAdminOrBoss" class="section audit-center-section" @click="goToAuditCenter">
      <view class="audit-center-row">
        <view class="audit-center-left">
          <text class="audit-icon">🔍</text>
          <view class="audit-info">
            <text class="audit-title">内容审核中心</text>
            <text class="audit-sub">管理内容安全审核队列</text>
          </view>
        </view>
        <text class="audit-arrow">></text>
      </view>
    </view>

    <!-- 通知管理 -->
    <view class="section notification-section" @click="goToNotifications">
      <view class="notification-row">
        <view class="notification-left">
          <text class="notification-icon">🔔</text>
          <view class="notification-info">
            <text class="notification-title">通知管理</text>
            <text class="notification-sub">额度提醒、审核通知、系统公告</text>
          </view>
        </view>
        <view class="notification-right">
          <text class="unread-badge" v-if="unreadCount > 0">{{ unreadCount }}</text>
          <text class="notification-arrow">></text>
        </view>
      </view>
    </view>
    <!-- 水印品牌设置 -->
    <view class="section">
      <text class="title">水印品牌</text>
      <view class="field">
        <text class="label">平台水印</text>
        <view class="field-right">
          <text class="value">{{ watermarkConfig.show_platform ? '已开启' : '已关闭' }}</text>
        </view>
      </view>
      <view v-if="hasWatermarkPermission">
        <view class="field">
          <text class="label">自定义文字</text>
          <input
            class="input"
            v-model="watermarkConfig.custom_text"
            placeholder="输入水印文字"
            maxlength="20"
            @blur="saveWatermarkConfig"
          />
        </view>
        <view class="field">
          <text class="label">水印 Logo</text>
          <view class="field-right">
            <image
              v-if="watermarkConfig.custom_logo_url"
              :src="watermarkConfig.custom_logo_url"
              class="wm-logo-preview"
              mode="aspectFit"
            />
            <u-button size="mini" type="primary" plain @click="pickWatermarkLogo">
              {{ watermarkConfig.custom_logo_url ? '更换' : '上传' }}
            </u-button>
            <u-button
              v-if="watermarkConfig.custom_logo_url"
              size="mini"
              type="error"
              plain
              @click="clearWatermarkLogo"
            >清除</u-button>
          </view>
        </view>
        <view class="field switch-row">
          <text class="label">启用平台水印</text>
          <switch
            :checked="watermarkConfig.show_platform"
            @change="togglePlatformWatermark"
            color="#1677ff"
          />
        </view>
      </view>
      <view v-else class="wm-locked-tip">
        <text class="wm-locked-icon">🔒</text>
        <text class="wm-locked-text">升级套餐解锁自定义水印</text>
        <u-button size="mini" type="warning" plain @click="goToPlanInfo">去升级</u-button>
      </view>
    </view>

    <!-- 经营诊断 AI Insight -->
    <view class="section">
      <text class="title">经营诊断</text>
      <view class="insight-desc">
        <text class="insight-text">AI 基于您的店铺数据，生成经营诊断报告，帮助发现潜在机会与问题（每次扣除 10 点额度）。</text>
      </view>
      <u-button
        type="primary"
        :loading="insightLoading"
        :disabled="insightLoading"
        @click="generateInsight"
        custom-style="margin-top: 20rpx; border-radius: 48rpx;"
      >{{ insightLoading ? '诊断生成中...' : '生成经营诊断报告' }}</u-button>
    </view>


    <view class="section">
      <text class="title">店铺信息</text>
      <view class="field">
        <text class="label">店铺名称</text>
        <input class="input" type="text" v-model="shopName" placeholder="请输入您的店铺名称" />
      </view>
      <view class="field">
        <text class="label">联系方式</text>
        <input class="input" type="text" v-model="contactInfo" placeholder="微信号或手机号" />
      </view>
    </view>

    <view class="section">
      <text class="title">数据备份/恢复</text>
      <view class="backup-desc">
        <text class="backup-text">导出数据为 JSON 格式，可用于备份和在其他设备恢复。导入时请将 JSON 文件内容复制到剪贴板。</text>
      </view>
      <view class="backup-actions">
        <view class="backup-btn backup-btn--export" @click="exportData">
          <text class="backup-icon">📤</text>
          <text class="backup-label">导出数据</text>
          <text class="backup-sub">{{ materialCount }} 条素材</text>
        </view>
        <view class="backup-btn backup-btn--import" @click="importData">
          <text class="backup-icon">📥</text>
          <text class="backup-label">导入数据</text>
          <text class="backup-sub">粘贴 JSON 格式</text>
        </view>
        <view class="backup-btn backup-btn--excel" @click="exportExcel">
          <text class="backup-icon">📊</text>
          <text class="backup-label">导出 Excel</text>
          <text class="backup-sub">{{ exportingExcel ? '导出中..' : 'xlsx 格式' }}</text>
        </view>
      </view>
    </view>

    <view class="section">
      <text class="title">使用量统计</text>
      <view class="field">
        <text class="label">OCR 今日用量</text>
        <text class="value">{{ dailyOCR }} / {{ isPro ? '无限次' : '20' }} 次</text>
      </view>
      <view class="field">
        <text class="label">AI 今日用量</text>
        <text class="value">{{ dailyAI }} / {{ isPro ? '无限次' : '20' }} 次</text>
      </view>
      <view class="field">
        <text class="label">素材总数</text>
        <text class="value">{{ materialCount }} / {{ isPro ? '无限次' : '500' }} 个</text>
      </view>
    </view>

    <view class="quota-info-banner">
      <text class="quota-info-icon">📊</text>
      <view class="quota-info-text">
        <text class="quota-info-title">当前配额</text>
        <text class="quota-info-value">已用 {{ quotaUsed }} / 总量 {{ quotaTotal }} 次</text>
      </view>
    </view>

    <button class="save-btn" @click="saveSettings">保存设置</button>

    <view class="version-row">
      <text class="version-text">AI 素材管理助手 v{{ APP_VERSION }}</text>
    </view>

    <u-toast ref="toastRef" />
    <!-- 退出登录 -->
    <view class="logout-section">
      <button class="logout-btn" @click="handleLogout">
        <text class="logout-icon">🚪</text>
        <text class="logout-text">退出登录</text>
      </button>
    </view>
  </view>
</template>

<script setup lang="ts">
import { clearSavedCredentials } from '@/utils/auth.js';
import { ref, onMounted, computed } from 'vue'
import { getIndustryList, importTemplate, getUserIndustry, setUserIndustry } from '@/utils/industry-templates.js'
import { getMaterials, addMaterialBatch, pingCloud, getUserQuota, callAIService, handleQuotaError } from '@/utils/cloud.js'
import { exportReport } from '@/utils/excel.js'
import { checkPermission, getCurrentRole } from '@/utils/permissions.js'
import { fetchAndCacheIndustryPrompts } from '@/utils/hkr-engine.js'
import { getUnreadCount, requestSubscribe } from '@/utils/notification.js'

const toastRef = ref(null)
const envId = ref(uni.getStorageSync('cloudbase_env_id') || '')
const apiKey = ref(uni.getStorageSync('dashscope_key') || '')
const aiEnabled = ref(uni.getStorageSync('ai_enabled') !== false)
const cfModeEnabled = ref(
  uni.getStorageSync('app:cf_mode_enabled') !== false &&
  uni.getStorageSync('app:cf_mode_enabled') !== 'false'
)
const showKey = ref(false)
const shopName = ref(uni.getStorageSync('shop_name') || '')
const contactInfo = ref(uni.getStorageSync('contact_info') || '')
const isPro = ref(uni.getStorageSync('is_pro_member') || false)
const quotaTotal = ref(0)
const quotaUsed = ref(0)
const dailyOCR = ref(0)
const dailyAI = ref(0)
const materialCount = ref(0)
const unreadCount = ref(0)
const insightLoading = ref(false)

// 水印品牌配置
const watermarkConfig = ref({
  show_platform: uni.getStorageSync('watermark_show_platform') !== false,
  custom_text: uni.getStorageSync('watermark_custom_text') || '',
  custom_logo_url: uni.getStorageSync('watermark_custom_logo_url') || '',
})
const hasWatermarkPermission = computed(() => checkPermission(getCurrentRole(), 'watermark_branding'))

function saveWatermarkConfig() {
  uni.setStorageSync('watermark_show_platform', watermarkConfig.value.show_platform)
  uni.setStorageSync('watermark_custom_text', watermarkConfig.value.custom_text)
  uni.setStorageSync('watermark_custom_logo_url', watermarkConfig.value.custom_logo_url)
  uni.showToast({ title: '水印配置已保存', icon: 'success' })
}

function togglePlatformWatermark(e) {
  watermarkConfig.value.show_platform = e.detail.value
  saveWatermarkConfig()
}

function pickWatermarkLogo() {
  uni.chooseImage({
    count: 1,
    sizeType: ['compressed'],
    sourceType: ['album'],
    success: (res) => {
      watermarkConfig.value.custom_logo_url = res.tempFilePaths[0]
      saveWatermarkConfig()
    },
  })
}

function clearWatermarkLogo() {
  watermarkConfig.value.custom_logo_url = ''
  saveWatermarkConfig()
}

function goToPlanInfo() {
  uni.navigateTo({ url: '/pages/plan-info/index' })
}

const APP_VERSION = '2.1.0'
const exportingExcel = ref(false)

const _userInfo = uni.getStorageSync('user_info')
const _userRole = (_userInfo && (_userInfo.role || _userInfo.roles?.[0])) || getCurrentRole()
const isAdminOrBoss = computed(() => ['admin', 'boss', 'shop_admin'].includes(_userRole))

function goToAuditCenter() {
  uni.navigateTo({ url: '/pages/audit/index' })
}

async function goToNotifications() {
  try {
    await requestSubscribe({
      quota: true,
      audit: true,
      announce: true,
    })
  } catch (e) {
    console.warn('消息授权失败:', e)
  }
  uni.navigateTo({ url: '/pages/notifications/index' })
}

async function loadUnreadCount() {
  try {
    const res = await getUnreadCount()
    if (res.code === 0) {
      unreadCount.value = res.data?.count || 0
    }
  } catch (e) {}
}

// 请求通知权限
async function requestNotificationPermission() {
  try {
    const result = await requestSubscribe({
      quota: true,
      audit: true,
      announce: true,
    })
    if (result.accepted && result.accepted.length > 0) {
      uni.showToast({ title: '通知权限已开启', icon: 'success' })
    } else if (result.skipped) {
      uni.showToast({ title: '已跳过通知授权', icon: 'none' })
    }
  } catch (e) {
    console.warn('订阅消息授权失败:', e)
  }
}

const cloudStatus = ref('ok')
const cloudStatusText = ref('已连接正常')
const testingCloud = ref(false)

const testingApi = ref(false)
const apiTestResult = ref(null)

const industryList = ref(getIndustryList())
const showIndustryPicker = ref(false)
const selectedIndustry = ref(getUserIndustry() || 'food')
const importingTemplate = ref(false)

const currentIndustryName = ref(
  industryList.value.find(i => i.id === (getUserIndustry() || 'food'))?.name || '食品'
)

async function loadMaterialCount() {
  try {
    const list = await getMaterials()
    materialCount.value = list.length
  } catch (e) {}
}

async function applyIndustry() {
  if (!selectedIndustry.value) {
    uni.showToast({ title: '请选择行业', icon: 'none' })
    return
  }
  uni.showModal({
    title: '应用行业模板',
      content: '确认切换到' + industryList.value.find(i => i.id === selectedIndustry.value)?.name + ' 行业？切换后相关配置将重置。',
    success: async (res) => {
      if (!res.confirm) return
      importingTemplate.value = true
      try {
        const result = await importTemplate(selectedIndustry.value, (done, total) => {
          uni.showLoading({ title: `导入中 ${done}/${total}...` })
        })
        uni.hideLoading()
        setUserIndustry(selectedIndustry.value)
        fetchAndCacheIndustryPrompts()
        currentIndustryName.value = industryList.value.find(i => i.id === selectedIndustry.value)?.name || ''
        showIndustryPicker.value = false
        uni.$emit('material_updated')
        uni.showToast({ title: '成功导入 ' + result.success + ' 条', icon: 'success' })
      } catch (e) {
        uni.hideLoading()
        uni.showToast({ title: '导入失败，请重试', icon: 'none' })
      } finally {
        importingTemplate.value = false
      }
    }
  })
}

const toggleAI = (e) => {
  aiEnabled.value = e.detail.value
  uni.setStorageSync('ai_enabled', e.detail.value)
}

const toggleCFMode = (e) => {
  const role = getCurrentRole()
  if (!checkPermission(role, 'manage_settings')) {
    uni.showToast({ title: '权限不足，无法切换模式', icon: 'none' })
    cfModeEnabled.value = !e.detail.value
    return
  }
  cfModeEnabled.value = e.detail.value
  uni.setStorageSync('app:cf_mode_enabled', e.detail.value)
}

function showProModal() {
  uni.showModal({
    title: '升级专业版',
    content: '专业版功能：\n✨ 无限素材存储\n✨ 无限 OCR & AI 次数\n✨ 优先客服支持\n✨ 批量导出功能\n\n联系方式：@aimat.app',
    confirmText: '联系升级',
    cancelText: '暂不升级',
    success(r) {
      if (r.confirm) {
        uni.setStorageSync('is_pro_member', true)
        isPro.value = true
        uni.showToast({ title: '专业版已激活', icon: 'success' })
      }
    }
  })
}

async function testApiKey() {
  const role = getCurrentRole()
  if (!checkPermission(role, 'manage_settings')) {
    uni.showToast({ title: '权限不足，无法测试', icon: 'none' })
    return
  }
  if (!apiKey.value || apiKey.value.trim().length < 10) {
    apiTestResult.value = { type: 'err', text: 'Key 长度不足，请检查' }
    return
  }
  testingApi.value = true
  apiTestResult.value = null
  try {
    const res = await new Promise((resolve, reject) => {
      uni.request({
        url: 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions',
        method: 'POST',
        header: {
          'Authorization': `Bearer ${apiKey.value}`,
          'Content-Type': 'application/json',
        },
        data: {
          model: 'qwen-turbo',
          messages: [{ role: 'user', content: 'Say OK in 3 words' }],
          max_tokens: 20,
        },
        timeout: 15000,
        success: (res) => resolve(res),
        fail: (err) => reject(err),
      })
    })
    if (res.statusCode === 200 && res.data?.choices?.length > 0) {
      apiTestResult.value = { type: 'ok', text: '验证成功，API 可用' }
      uni.showToast({ title: 'API Key 验证成功', icon: 'success' })
    } else if (res.statusCode === 401) {
      apiTestResult.value = { type: 'err', text: 'Key 无效或已过期' }
    } else {
      apiTestResult.value = { type: 'err', text: `错误 ${res.statusCode}` }
    }
  } catch (e) {
    apiTestResult.value = { type: 'err', text: '网络错误，请检查连接' }
  } finally {
    testingApi.value = false
  }
}

async function testCloudEnv() {
  testingCloud.value = true
  try {
    const result = await pingCloud()
    if (result.ok) {
      cloudStatus.value = 'ok'
      cloudStatusText.value = '已连接正常'
      uni.showToast({ title: '云端连接正常', icon: 'success' })
    } else {
      cloudStatus.value = 'warn'
      cloudStatusText.value = '⚠️ ' + (result.message || '连接异常')
      uni.showToast({ title: result.message || '云端连接异常', icon: 'none' })
    }
  } catch (e) {
    cloudStatus.value = 'warn'
    cloudStatusText.value = '⚠️ 连接超时'
    uni.showToast({ title: '云端连接超时', icon: 'none' })
  } finally {
    testingCloud.value = false
  }
}

async function exportData() {
  uni.showLoading({ title: '正在导出...' })
  try {
    const list = await getMaterials()
    if (!list.length) {
      uni.hideLoading()
      uni.showToast({ title: '暂无素材可导出', icon: 'none' })
      return
    }
    const json = JSON.stringify({
      version: '2.1.0',
      exportDate: new Date().toISOString(),
      count: list.length,
      materials: list,
    }, null, 2)

    uni.setClipboardData({
      data: json,
      success: () => {
        uni.hideLoading()
        uni.showModal({
          title: '导出成功',
          content: '' + list.length + ' 条数据已复制到剪贴板\n\n请粘贴并保存为 .json 文件',
          showCancel: false,
          confirmText: '知道了',
        })
      },
      fail: () => {
        uni.hideLoading()
        uni.showToast({ title: '导出失败，请重试', icon: 'none' })
      },
    })
  } catch (e) {
    uni.hideLoading()
    uni.showToast({ title: '导出失败，请重试', icon: 'none' })
  }
}

function importData() {
  uni.showModal({
    title: '📥 导入数据',
    content: '请将 JSON 数据复制到剪贴板，然后点击确认。导入不会删除已有数据，仅添加新条目。',
    confirmText: '从剪贴板导入',
    cancelText: '取消',
    success: async (res) => {
      if (!res.confirm) return
      uni.showLoading({ title: '正在导入...' })
      try {
        const text = uni.getClipboardData ? await new Promise((resolve) => {
          uni.getClipboardData({
            success: (r) => resolve(r.data),
            fail: () => resolve(null),
          })
        }) : null

        if (!text) {
          uni.hideLoading()
          uni.showToast({ title: '剪贴板为空', icon: 'none' })
          return
        }

        let parsed
        try {
          parsed = JSON.parse(text)
        } catch (e) {
          uni.hideLoading()
          uni.showToast({ title: '数据格式错误，请检查 JSON', icon: 'none' })
          return
        }

        const materials = Array.isArray(parsed) ? parsed : (parsed.materials || [])
        if (!materials.length) {
          uni.hideLoading()
          uni.showToast({ title: '未找到可导入的素材数据', icon: 'none' })
          return
        }

        let success = 0, fail = 0
        for (const item of materials) {
          try {
            await addMaterialBatch([item])
            success++
          } catch (e) {
            fail++
          }
        }

        uni.hideLoading()
        await loadMaterialCount()
        uni.showModal({
          title: '导入完成',
          content: '成功同步 ' + success + ' 条\n失败 ' + fail + ' 条',
          showCancel: false,
        })
      } catch (e) {
        uni.hideLoading()
        uni.showToast({ title: '导入失败，请重试', icon: 'none' })
      }
    },
  })
}

async function exportExcel() {
  exportingExcel.value = true
  uni.showLoading({ title: '正在导出...' })
  try {
    const list = await getMaterials()
    uni.hideLoading()
    if (!list || list.length === 0) {
      uni.showToast({ title: '暂无素材可导出', icon: 'none' })
      return
    }
    await exportReport(list, { costRatePct: 40 })
  } catch (e) {
    uni.hideLoading()
    console.error('[Settings] exportExcel error:', e)
    uni.showToast({ title: '导出失败，请重试', icon: 'none' })
  } finally {
    exportingExcel.value = false
  }
}

async function generateInsight() {
  const shop_id = uni.getStorageSync('shop_id')
  insightLoading.value = true
  try {
    const res = await uni.cloud.callFunction({
      name: 'ai-service',
      data: { action: 'generateInsight', shop_id }
    })
    const content = res?.result?.data?.content || res?.result?.content || '暂无诊断结果'
    uni.showModal({
      title: '经营诊断报告',
      content,
      showCancel: false,
      confirmText: '知道了'
    })
  } catch (e) {
    if (handleQuotaError(e, '经营诊断')) return
    uni.showToast({ title: e?.message || '诊断生成失败，请重试', icon: 'none', duration: 2500 })
  } finally {
    insightLoading.value = false
  }
}

const saveSettings = () => {
  const role = getCurrentRole()
  const canManage = checkPermission(role, 'manage_settings')
  if (!canManage) {
    uni.showToast({ title: '权限不足，无法保存设置', icon: 'none', duration: 2500 })
    return
  }

  uni.setStorageSync('cloudbase_env_id', envId.value)
  uni.setStorageSync('dashscope_key', apiKey.value)
  uni.setStorageSync('ai_enabled', aiEnabled.value)
  uni.setStorageSync('app:cf_mode_enabled', cfModeEnabled.value)
  uni.setStorageSync('shop_name', shopName.value)
  uni.setStorageSync('contact_info', contactInfo.value)
  uni.showToast({ title: '设置已保存', icon: 'success' })
}

onMounted(() => {
  loadMaterialCount()
  loadUnreadCount()
  getUserQuota().then(q => {
    if (q) {
      quotaTotal.value = q.quota_total ?? q.total ?? 0
      quotaUsed.value  = q.quota_used  ?? (quotaTotal.value - (q.remaining ?? 0))
    }
  }).catch(() => {})
  // 请求通知订阅权限
  requestNotificationPermission()
})

// 退出登录
const handleLogout = () => {
  uni.showModal({
    title: '确认退出',
    content: '退出后需重新登录',
    success: (res) => {
      if (res.confirm) {
        clearSavedCredentials()
        uni.removeStorageSync('auth_token')
        uni.removeStorageSync('user_info')
        uni.removeStorageSync('is_pro_member')
        uni.showToast({ title: '已退出', icon: 'success' })
        setTimeout(() => {
          uni.reLaunch({ url: '/pages/login/login' })
        }, 800)
      }
    }
  })
}
</script>

<style lang="scss" scoped>
.settings-page { min-height: 100vh; background: #f5f6fa; padding: 24rpx 24rpx 60rpx; }
.section { background: #fff; border-radius: 16rpx; padding: 24rpx; margin-bottom: 24rpx; }
.title { font-size: 28rpx; font-weight: 700; color: #1a1a1a; margin-bottom: 20rpx; display: block; }
.field { display: flex; justify-content: space-between; align-items: center; padding: 16rpx 0; border-bottom: 1rpx solid #f0f0f0; }
.field:last-child { border-bottom: none; }
.field-right { display: flex; flex-direction: row; align-items: center; gap: 12rpx; }
.field-hint { font-size: 22rpx; color: #888; margin-top: 8rpx; padding-left: 4rpx; }
.label { font-size: 26rpx; color: #666; }
.value { font-size: 26rpx; color: #1a1a1a; font-family: monospace; }
.status-ok { color: #07C160 !important; }
.status-err { color: #ff4d4f !important; }
.input { width: 320rpx; text-align: right; font-size: 24rpx; color: #333; }
.eye-icon { font-size: 28rpx; margin-left: 12rpx; cursor: pointer; }
.switch-row { justify-content: space-between; }
.test-row { display: flex; flex-direction: row; align-items: center; gap: 16rpx; margin-top: 16rpx; flex-wrap: wrap; }
.test-result { font-size: 22rpx; }
.test-result.ok { color: #07C160; }
.test-result.err { color: #ff4d4f; }
.backup-desc { margin-bottom: 16rpx; }
.backup-text { font-size: 24rpx; color: #888; line-height: 1.5; }
.backup-actions { display: flex; flex-direction: row; gap: 16rpx; }
.backup-btn {
  flex: 1; display: flex; flex-direction: column; align-items: center; gap: 6rpx;
  padding: 24rpx 16rpx; border-radius: 12rpx;
}
.backup-btn--export { background: #f0f5ff; border: 2rpx solid #91caff; }
.backup-btn--import { background: #f6ffed; border: 2rpx solid #b7eb8f; }
.backup-btn--excel  { background: #fff7e6; border: 2rpx solid #ffd591; }
.backup-btn:active { opacity: 0.8; }
.backup-icon { font-size: 40rpx; }
.backup-label { font-size: 26rpx; font-weight: 700; color: #1a1a1a; }
.backup-sub { font-size: 20rpx; color: #888; }
.save-btn { margin-top: 40rpx; background: #07C160; color: #fff; border-radius: 48rpx; height: 88rpx; font-size: 30rpx; }
.version-row { text-align: center; padding: 24rpx 0; }
.version-text { font-size: 24rpx; color: #bbb; }
.industry-picker { display: flex; flex-direction: column; gap: 12rpx; margin-top: 16rpx; }
.industry-card {
  display: flex; flex-direction: row; align-items: center; gap: 16rpx;
  padding: 16rpx; border-radius: 12rpx; border: 2rpx solid #e0e6f0; background: #fafbfd;
}
.industry-card--active { border-color: #1677ff; background: #f0f5ff; }
.ind-icon { font-size: 40rpx; }
.ind-info { flex: 1; display: flex; flex-direction: column; gap: 4rpx; }
.ind-name { font-size: 28rpx; font-weight: 700; color: #1a1a1a; }
.ind-desc { font-size: 22rpx; color: #888; }
.ind-count { font-size: 22rpx; color: #888; }
.industry-actions { display: flex; flex-direction: row; gap: 16rpx; margin-top: 8rpx; }

.quota-info-banner {
  display: flex; flex-direction: row; align-items: center; gap: 20rpx;
  background: linear-gradient(135deg, #1677ff, #40a9ff);
  border-radius: 16rpx; padding: 24rpx 28rpx; margin-bottom: 24rpx;
}
.quota-info-icon { font-size: 44rpx; }
.quota-info-text { display: flex; flex-direction: column; gap: 4rpx; }
.quota-info-title { font-size: 24rpx; color: rgba(255,255,255,0.85); }
.quota-info-value { font-size: 32rpx; font-weight: 700; color: #fff; }

.logout-section { padding: 32rpx 0 60rpx; display: flex; justify-content: center; }
.logout-btn { width: 80%; height: 88rpx; background: #fff; border: 2rpx solid #ff4d4f; border-radius: 48rpx; display: flex; align-items: center; justify-content: center; gap: 12rpx; }
.logout-btn:active { background: #fff2f0; }
.logout-icon { font-size: 36rpx; }
.logout-text { font-size: 30rpx; color: #ff4d4f; font-weight: 600; }

.audit-center-section { cursor: pointer; }
.audit-center-section:active { opacity: 0.75; }
.audit-center-row { display: flex; flex-direction: row; align-items: center; justify-content: space-between; }
.audit-center-left { display: flex; flex-direction: row; align-items: center; gap: 20rpx; }
.audit-icon { font-size: 40rpx; }
.audit-info { display: flex; flex-direction: column; gap: 4rpx; }
.audit-title { font-size: 28rpx; font-weight: 700; color: #1a1a1a; }
.audit-sub { font-size: 22rpx; color: #888; }
.audit-arrow { font-size: 40rpx; color: #bbb; }

.notification-section { cursor: pointer; }
.notification-section:active { opacity: 0.75; }
.notification-row { display: flex; flex-direction: row; align-items: center; justify-content: space-between; }
.notification-left { display: flex; flex-direction: row; align-items: center; gap: 20rpx; }
.notification-icon { font-size: 40rpx; }
.notification-info { display: flex; flex-direction: column; gap: 4rpx; }
.notification-title { font-size: 28rpx; font-weight: 700; color: #1a1a1a; }
.notification-sub { font-size: 22rpx; color: #888; }
.notification-right { display: flex; flex-direction: row; align-items: center; gap: 12rpx; }
.unread-badge {
  min-width: 36rpx; height: 36rpx; line-height: 36rpx;
  text-align: center; font-size: 22rpx; font-weight: 600; color: #fff;
  background: #ff4d4f; border-radius: 18rpx; padding: 0 8rpx;
}
.notification-arrow { font-size: 40rpx; color: #bbb; }

.wm-locked-tip {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 16rpx;
  padding: 20rpx 0;
  flex-wrap: wrap;
}
.wm-locked-icon { font-size: 32rpx; }
.wm-locked-text { flex: 1; font-size: 24rpx; color: #999; }
.wm-logo-preview { width: 60rpx; height: 60rpx; border-radius: 8rpx; margin-right: 8rpx; }
.insight-desc { padding: 8rpx 0 0; }
.insight-text { font-size: 24rpx; color: #888; line-height: 1.6; }
</style>
