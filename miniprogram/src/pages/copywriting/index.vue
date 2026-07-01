<template>
  <view class="copy-page">
    <view class="copy-navbar">
      <view class="copy-navbar-back" @click="goBack">
        <text class="copy-navbar-back-icon">‹</text>
      </view>
      <text class="copy-navbar-title">{{ mainTab === 'hkr' ? 'HKR 文案生成' : '短视频脚本' }}</text>
      <view class="copy-navbar-placeholder" />
    </view>

    <!-- 主 Tab 切换 -->
    <view class="copy-main-tabs">
      <view
        class="copy-main-tab"
        :class="{ 'copy-main-tab--active': mainTab === 'hkr' }"
        @click="mainTab = 'hkr'"
      >
        <text class="copy-main-tab-icon">✍️</text>
        <text class="copy-main-tab-label">文案</text>
      </view>
      <view
        class="copy-main-tab"
        :class="{ 'copy-main-tab--active': mainTab === 'video' }"
        @click="mainTab = 'video'"
      >
        <text class="copy-main-tab-icon">🎬</text>
        <text class="copy-main-tab-label">短视频</text>
      </view>
    </view>

    <scroll-view scroll-y class="copy-scroll">

      <!-- ======= HKR 文案 Tab ======= -->
      <template v-if="mainTab === 'hkr'">

        <view class="copy-industry-badge-wrap">
          <view v-if="currentIndustryName" class="copy-industry-badge-inner">
            <text class="copy-industry-badge-label">当前行业: {{ currentIndustryName }}</text>
          </view>
          <view v-else class="copy-industry-badge-inner copy-industry-badge-inner--empty" @click="goToSettings">
            <text class="copy-industry-badge-label">未设置行业 (设置→行业选择)</text>
          </view>
        </view>

        <view class="copy-product-card">
          <view v-if="!manualMode" class="copy-product-info">
            <text class="copy-product-name">{{ product.name || '暂无产品' }}</text>
            <view class="copy-product-meta">
              <text class="copy-product-price">{{ formatPrice(product.price) }}</text>
              <view class="copy-product-tags">
                <text
                  v-for="tag in (product.tags || []).slice(0, 3)"
                  :key="tag"
                  class="copy-tag-pill"
                >{{ tag }}</text>
              </view>
            </view>
            <text class="copy-product-switch" @click="manualMode = true">✏️ 手动输入产品信息</text>
          </view>

          <view v-else class="copy-manual-form">
            <view class="copy-form-row">
              <text class="copy-form-label">产品名称</text>
              <input class="copy-form-input" v-model="manualProduct.name" placeholder="请输入产品名称" />
            </view>
            <view class="copy-form-row">
              <text class="copy-form-label">价格</text>
              <input class="copy-form-input" v-model="manualProduct.price" type="digit" placeholder="0.00" />
            </view>
            <view class="copy-form-row">
              <text class="copy-form-label">标签</text>
              <input class="copy-form-input" v-model="manualProduct.tagsStr" placeholder="多个标签用逗号分隔" />
            </view>
            <view class="copy-form-btns">
              <view class="copy-form-cancel" @click="cancelManual">取消</view>
              <view class="copy-form-apply" @click="applyManual">确认应用</view>
            </view>
          </view>

          <view class="copy-product-badge">
            <text class="copy-product-badge-text">{{ categoryLabel }}</text>
          </view>
        </view>

        <view class="copy-section">
          <text class="copy-section-title">选择文案模板</text>
          <view class="copy-template-row">
            <view
              v-for="opt in templateOptions"
              :key="opt.value"
              class="copy-template-btn"
              :class="{ 'copy-template-btn--active': templateType === opt.value }"
              @click="onTemplateChange(opt.value)"
            >
              <text class="copy-template-icon">{{ opt.icon }}</text>
              <text class="copy-template-label">{{ opt.label }}</text>
            </view>
          </view>
        </view>

        <view class="copy-section">
          <text class="copy-section-title">选择文案语气</text>
          <view class="copy-tone-row">
            <view
              v-for="opt in toneOptions"
              :key="opt.value"
              class="copy-tone-btn"
              :class="{ 'copy-tone-btn--active': tone === opt.value }"
              @click="onToneChange(opt.value)"
            >
              <text class="copy-tone-label">{{ opt.label }}</text>
            </view>
          </view>
        </view>

        <view class="copy-section copy-ai-row">
          <view class="copy-ai-left">
            <text class="copy-ai-title">✨ AI 智能生成</text>
            <text class="copy-ai-desc">{{ useAI ? '已开启 AI 生成，文案更自然流畅' : '当前使用模板生成，开启 AI 可获得更好效果' }}</text>
          </view>
          <u-switch v-model="useAI" @change="onAIToggle" />
        </view>

        <view v-if="generating" class="copy-generating">
          <u-loading-icon text="正在生成文案..." />
        </view>

        <view v-else class="copy-hkr-blocks">

          <view class="copy-block copy-block--h">
            <view class="copy-block-header">
              <view class="copy-block-badge copy-block-badge--h">H</view>
              <text class="copy-block-label">开场钩子 Hook</text>
              <view class="copy-block-edit-btn" @click="onEdit('hook')">
                <text class="copy-edit-icon">✏️</text>
              </view>
            </view>
            <view v-if="editingField === 'hook'" class="copy-block-edit-area">
              <u-textarea
                v-model="editValues.hook"
                placeholder="请输入开场钩子文案"
                auto-height
                :maxlength="200"
              />
              <view class="copy-edit-actions">
                <u-button size="mini" @click="cancelEdit">取消</u-button>
                <u-button size="mini" type="primary" @click="saveEdit('hook')">保存</u-button>
              </view>
            </view>
            <text v-else class="copy-block-text">{{ copy.hook }}</text>
          </view>

          <view class="copy-block copy-block--k">
            <view class="copy-block-header">
              <view class="copy-block-badge copy-block-badge--k">K</view>
              <text class="copy-block-label">产品知识点 Knowledge</text>
              <view class="copy-block-edit-btn" @click="onEdit('knowledge')">
                <text class="copy-edit-icon">✏️</text>
              </view>
            </view>
            <view v-if="editingField === 'knowledge'" class="copy-block-edit-area">
              <u-textarea
                v-model="editValues.knowledge"
                placeholder="请输入产品知识点文案"
                auto-height
                :maxlength="200"
              />
              <view class="copy-edit-actions">
                <u-button size="mini" @click="cancelEdit">取消</u-button>
                <u-button size="mini" type="primary" @click="saveEdit('knowledge')">保存</u-button>
              </view>
            </view>
            <text v-else class="copy-block-text">{{ copy.knowledge }}</text>
          </view>

          <view class="copy-block copy-block--r">
            <view class="copy-block-header">
              <view class="copy-block-badge copy-block-badge--r">R</view>
              <text class="copy-block-label">情感共鸣 Resonance</text>
              <view class="copy-block-edit-btn" @click="onEdit('resonance')">
                <text class="copy-edit-icon">✏️</text>
              </view>
            </view>
            <view v-if="editingField === 'resonance'" class="copy-block-edit-area">
              <u-textarea
                v-model="editValues.resonance"
                placeholder="请输入情感共鸣文案"
                auto-height
                :maxlength="200"
              />
              <view class="copy-edit-actions">
                <u-button size="mini" @click="cancelEdit">取消</u-button>
                <u-button size="mini" type="primary" @click="saveEdit('resonance')">保存</u-button>
              </view>
            </view>
            <text v-else class="copy-block-text">{{ copy.resonance }}</text>
          </view>

        </view>

        <view class="copy-full-section">
          <view class="copy-full-header">
            <text class="copy-section-title">完整文案预览</text>
            <view class="copy-regen-btn" @click="regenerate">
              <text class="copy-regen-icon">🔄</text>
              <text class="copy-regen-label">重新生成</text>
            </view>
          </view>
          <view class="copy-full-preview">
            <text class="copy-full-text" selectable>{{ fullCopy }}</text>
          </view>
          <view class="copy-action-row">
            <u-button
              type="primary"
              size="normal"
              class="copy-action-btn"
              :loading="copying"
              @click="copyToClipboard"
            >📋 复制文案</u-button>
            <u-button
              type="success"
              size="normal"
              class="copy-action-btn"
              @click="shareText"
            >📤 分享文案</u-button>
          </view>
        </view>

      </template>

      <!-- ======= 短视频脚本 Tab ======= -->
      <template v-if="mainTab === 'video'">

        <view class="copy-product-card">
          <view class="copy-product-info">
            <text class="copy-product-name">{{ product.name || '暂无产品' }}</text>
            <view class="copy-product-meta">
              <text class="copy-product-price">{{ formatPrice(product.price) }}</text>
              <view class="copy-product-tags">
                <text
                  v-for="tag in (product.tags || []).slice(0, 3)"
                  :key="tag"
                  class="copy-tag-pill"
                >{{ tag }}</text>
              </view>
            </view>
          </view>
          <view class="copy-product-badge">
            <text class="copy-product-badge-text">短视频</text>
          </view>
        </view>

        <!-- 平台选择 -->
        <view class="copy-section">
          <text class="copy-section-title">选择平台</text>
          <view class="copy-tone-row">
            <view
              v-for="opt in platformOptions"
              :key="opt.value"
              class="copy-tone-btn"
              :class="{ 'copy-tone-btn--active': videoPlatform === opt.value }"
              @click="onVideoPlatformChange(opt.value)"
            >
              <text class="copy-tone-label">{{ opt.label }}</text>
            </view>
          </view>
        </view>

        <!-- 风格选择 -->
        <view class="copy-section">
          <text class="copy-section-title">选择风格</text>
          <view class="copy-template-row">
            <view
              v-for="opt in videoStyleOptions"
              :key="opt.value"
              class="copy-template-btn"
              :class="{ 'copy-template-btn--active': videoStyle === opt.value }"
              @click="onVideoStyleChange(opt.value)"
            >
              <text class="copy-template-icon">{{ opt.icon }}</text>
              <text class="copy-template-label">{{ opt.label }}</text>
            </view>
          </view>
        </view>

        <!-- 脚本展示 -->
        <view class="copy-hkr-blocks">
          <view class="copy-block copy-block--h">
            <view class="copy-block-header">
              <view class="copy-block-badge copy-block-badge--h">开场</view>
              <text class="copy-block-label">开场白（Hook）</text>
            </view>
            <text class="copy-block-text">{{ videoScript.hook }}</text>
          </view>

          <view class="copy-block copy-block--k">
            <view class="copy-block-header">
              <view class="copy-block-badge copy-block-badge--k">主体</view>
              <text class="copy-block-label">主体内容</text>
            </view>
            <text class="copy-block-text">{{ videoScript.body }}</text>
          </view>

          <view class="copy-block copy-block--r">
            <view class="copy-block-header">
              <view class="copy-block-badge copy-block-badge--r">行动</view>
              <text class="copy-block-label">行动号召（CTA）</text>
            </view>
            <text class="copy-block-text">{{ videoScript.cta }}</text>
          </view>
        </view>

        <view class="copy-full-section">
          <view class="copy-full-header">
            <text class="copy-section-title">完整脚本 + 话题标签</text>
          </view>
          <view class="copy-full-preview">
            <text class="copy-full-text" selectable>{{ videoScript.full }}</text>
          </view>
          <view class="copy-action-row">
            <u-button
              type="primary"
              size="normal"
              class="copy-action-btn"
              :loading="videocopying"
              @click="copyVideoScript"
            >📋 复制脚本</u-button>
          </view>
        </view>

      </template>

      <view class="copy-bottom-safe" />

    </scroll-view>

    <custom-tabbar />

    <view class="template-dialog" v-if="showTemplateDialog" @tap="showTemplateDialog = false">
      <view class="template-dialog-content" @tap.stop>
        <text class="template-dialog-title">保存为模板</text>
        <input class="template-input" v-model="templateForm.name" placeholder="输入模板名称" />
        <view class="template-dialog-btns">
          <button class="template-cancel" @tap="showTemplateDialog = false">取消</button>
          <button class="template-save" @tap="doSaveTemplate">保存</button>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { onLoad, onPullDownRefresh, onShareAppMessage, onShareTimeline } from '@dcloudio/uni-app'
import { generateCopywriting, TONE_OPTIONS, TEMPLATE_OPTIONS } from '@/utils/hkr-engine.js'
import { generateVideoScript } from '@/utils/video-script.js'
import { getMaterials, saveTemplate, loadTemplates, deleteTemplate, handleQuotaError } from '@/utils/cloud.js'
import { checkPermission, getCurrentRole } from '@/utils/permissions.js'
import { getUserIndustry, getIndustryList } from '@/utils/industry-templates.js'

const product    = ref({ name: '', price: 0, tags: [] })
const copy       = ref({ hook: '', knowledge: '', resonance: '' })
const tone       = ref('professional')
const templateType = ref('promotional')
const useAI      = ref(false)
const generating = ref(false)
const copying    = ref(false)

const manualMode = ref(false)
const manualProduct = ref({ name: '', price: '', tagsStr: '' })
const showTemplateDialog = ref(false)
const showMyTemplates = ref(false)
const myTemplates = ref([])
const templateForm = reactive({ name: '', content: '', industry: '' })


const editingField = ref('')
const editValues   = ref({ hook: '', knowledge: '', resonance: '' })

const toneOptions     = TONE_OPTIONS
const templateOptions = TEMPLATE_OPTIONS

// ---- 主 Tab ----
const mainTab = ref('hkr')

// ---- 短视频脚本状态 ----
const videoPlatform = ref('douyin')
const videoStyle    = ref('enthusiastic')
const videocopying  = ref(false)

const platformOptions = [
  { label: '🎵 抖音', value: 'douyin' },
  { label: '📱 视频号', value: 'video_account' },
]

const videoStyleOptions = [
  { icon: '🔥', label: '热情', value: 'enthusiastic' },
  { icon: '📖', label: '故事', value: 'story' },
  { icon: '💼', label: '专业', value: 'professional' },
]

const videoScript = computed(() =>
  generateVideoScript(product.value, videoPlatform.value, videoStyle.value)
)

function onVideoPlatformChange(val) {
  videoPlatform.value = val
}

function onVideoStyleChange(val) {
  videoStyle.value = val
}

async function copyVideoScript() {
  const text = videoScript.value.full
  if (!text) {
    uni.showToast({ title: '暂无脚本内容', icon: 'none' })
    return
  }
  videocopying.value = true
  try {
    await new Promise((resolve, reject) => {
      uni.setClipboardData({ data: text, success: resolve, fail: reject })
    })
    uni.showToast({ title: '脚本已复制', icon: 'success', duration: 2000 })
  } catch (e) {
    uni.showToast({ title: '复制失败，请重试', icon: 'none' })
  } finally {
    videocopying.value = false
  }
}

// ---- HKR 文案逻辑 ----

const fullCopy = computed(() => {
  return [copy.value.hook, copy.value.knowledge, copy.value.resonance]
    .filter(Boolean)
    .join('\n')
})

const CATEGORY_LABEL_MAP = {
  meat:    '🥩 肉类',
  bakery:  '🍞 烘焙',
  drinks:  '🥤 饮品',
  default: '📦 通用'
}

const categoryLabel = computed(() => {
  return CATEGORY_LABEL_MAP[copy.value.category] || CATEGORY_LABEL_MAP.default
})

const currentIndustryName = computed(() => {
  const id = getUserIndustry()
  if (!id) return ''
  const list = getIndustryList()
  const found = list.find(item => item.id === id)
  return found ? `${found.icon} ${found.name}` : ''
})

function goToSettings() {
  uni.navigateTo({ url: '/pages/settings/settings' })
}

function formatPrice(price) {
  if (price == null || price === '') return '--'
  return '¥' + Number(price).toFixed(2)
}

async function generateCopy() {
  generating.value = true
  try {
    const result = await Promise.resolve(
      generateCopywriting(product.value, { useAI: useAI.value, tone: templateType.value })
    )
    copy.value = result
    editValues.value = { hook: result.hook, knowledge: result.knowledge, resonance: result.resonance }
  } catch (e) {
    if (handleQuotaError(e, 'AI功能')) return
    uni.showToast({ title: '文案生成失败，请重试', icon: 'none' })
  } finally {
    generating.value = false
  }
}

function regenerate() {
  const role = getCurrentRole()
  if (!checkPermission(role, 'ai_copywriting')) {
    uni.showToast({ title: '无权限使用文案功能', icon: 'none', duration: 2500 })
    return
  }
  editingField.value = ''
  generateCopy()
}

function onTemplateChange(val) {
  templateType.value = val
  editingField.value = ''
  generateCopy()
}

function onToneChange(newTone) {
  tone.value = newTone
  editingField.value = ''
  generateCopy()
}

function applyManual() {
  const role = getCurrentRole()
  if (!checkPermission(role, 'ai_copywriting')) {
    uni.showToast({ title: '无权限使用文案功能', icon: 'none', duration: 2500 })
    return
  }
  const tags = manualProduct.value.tagsStr
    ? manualProduct.value.tagsStr.split(/[,，\s]+/g).map(t => t.trim()).filter(Boolean)
    : []
  product.value = {
    name:  manualProduct.value.name,
    price: manualProduct.value.price,
    tags
  }
  manualMode.value = false
  generateCopy()
}

function cancelManual() {
  manualMode.value = false
  if (manualProduct.value.name) {
    manualProduct.value = { name: '', price: '', tagsStr: '' }
  }
}

function onAIToggle(val) {
  if (val) {
    const hasPermission = checkPermission(getCurrentRole(), 'ai_copywriting')
    if (!hasPermission) {
      uni.showModal({
        title: '需要权限',
        content: '无权限使用 AI 文案功能，请联系管理员',
        confirmText: '确认',
        cancelText: '取消',
        success: () => {}
      })
      useAI.value = false
      return
    }
    uni.showToast({ title: 'AI 模式已开启', icon: 'none', duration: 2500 })
  }
}

function onEdit(field) {
  editValues.value[field] = copy.value[field]
  editingField.value = field
}

function cancelEdit() {
  editingField.value = ''
}

function saveEdit(field) {
  copy.value[field] = editValues.value[field]
  editingField.value = ''
}

async function copyToClipboard() {
  const text = fullCopy.value
  if (!text) {
    uni.showToast({ title: '暂无文案内容', icon: 'none' })
    return
  }
  copying.value = true
  try {
    await new Promise((resolve, reject) => {
      uni.setClipboardData({ data: text, success: resolve, fail: reject })
    })
    uni.showToast({ title: '文案已复制', icon: 'success', duration: 2000 })
  } catch (e) {
    uni.showToast({ title: '复制失败，请重试', icon: 'none' })
  } finally {
    copying.value = false
  }
}

function shareText() {
  const text = fullCopy.value
  if (!text) {
    uni.showToast({ title: '暂无文案内容', icon: 'none' })
    return
  }
  uni.setClipboardData({
    data: text,
    success() {
      uni.showModal({
        title: '文案已复制',
        content: '文案已复制到剪贴板，可粘贴到微信、小红书等平台分享',
        showCancel: false,
        confirmText: '知道了'
      })
    }
  })
}

function goBack() {
  uni.navigateBack()
}

onLoad(async (query) => {
  const id = query && query.id

  if (id) {
    try {
      const cache = uni.getStorageSync('materials_cache') || uni.getStorageSync('material_list') || []
      const found = cache.find(item => String(item._id || item.id) === String(id))
      if (found) {
        product.value = found
      } else {
        const list = await getMaterials()
        const item = list.find(m => String(m._id || m.id) === String(id))
        if (item) product.value = item
      }
    } catch (e) {
      // ignore, use empty product
    }
  } else {
    const stored = uni.getStorageSync('copywriting_product')
    if (stored && stored.name) {
      product.value = stored
    }
  }

  if (!product.value.name) {
    manualMode.value = true
  } else {
    await generateCopy()
  }
})

onPullDownRefresh(async () => {
    await generateCopy()
    uni.stopPullDownRefresh()
  })


onShareAppMessage(() => {
  return {
    title: 'AI 素材管家 - AI 营销文案生成',
    path: '/pages/copywriting/index?from=copywriting'
  };
});

onShareTimeline(() => {
  return {
    title: 'AI 素材管家 - AI 营销文案生成',
    query: 'from=copywriting'
  };
});

async function onSaveAsTemplate() {
  const text = currentOutput.value
  if (!text || text.length < 10) {
    uni.showToast({ title: '请先生成文案', icon: 'none' })
    return
  }
  templateForm.name = ''
  templateForm.content = text
  templateForm.industry = selectedIndustry.value || ''
  showTemplateDialog.value = true
}

async function doSaveTemplate() {
  if (!templateForm.name) {
    uni.showToast({ title: '请输入模板名称', icon: 'none' })
    return
  }
  const res = await saveTemplate({
    name: templateForm.name,
    content: templateForm.content,
    industry: templateForm.industry,
    type: 'custom'
  })
  if (res && res.success) {
    uni.showToast({ title: '模板已保存', icon: 'success' })
    showTemplateDialog.value = false
  } else {
    uni.showToast({ title: res?.message || '保存失败', icon: 'none' })
  }
}

async function loadMyTemplates() {
  const res = await loadTemplates()
  if (res && res.success) {
    myTemplates.value = res.prompts || []
  }
  showMyTemplates.value = true
}

async function useTemplate(template) {
  currentOutput.value = template.content || ''
  showMyTemplates.value = false
  uni.showToast({ title: '已加载模板', icon: 'success' })
}

async function removeTemplate(id) {
  const res = await deleteTemplate(id)
  if (res && res.success) {
    myTemplates.value = myTemplates.value.filter(t => t._id !== id)
    uni.showToast({ title: '已删除', icon: 'success' })
  }
}
</script>

<style lang="scss">
.copy-page {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background: #f5f7fa;
  overflow: hidden;
}

.copy-navbar {
  flex-shrink: 0;
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  padding: 96rpx 32rpx 20rpx;
  background: #ffffff;
  box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.06);
  z-index: 10;
}

.copy-navbar-back {
  width: 64rpx;
  height: 64rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: #f0f5ff;
  &:active { opacity: 0.7; }
}

.copy-navbar-back-icon {
  font-size: 48rpx;
  color: #1677ff;
  font-weight: 700;
  line-height: 1;
  margin-top: -4rpx;
}

.copy-navbar-title {
  font-size: 34rpx;
  font-weight: 700;
  color: #1a1a1a;
}

.copy-navbar-placeholder {
  width: 64rpx;
}

.copy-scroll {
  flex: 1;
  overflow: hidden;
}

.copy-industry-badge-wrap {
  margin: 20rpx 28rpx 0;
}

.copy-industry-badge-inner {
  display: inline-flex;
  align-items: center;
  padding: 8rpx 20rpx;
  background: #e6f4ff;
  border: 1rpx solid #91caff;
  border-radius: 999rpx;
}

.copy-industry-badge-inner--empty {
  background: #fff7e6;
  border-color: #ffd591;
  &:active { opacity: 0.7; }
}

.copy-industry-badge-label {
  font-size: 22rpx;
  font-weight: 600;
  color: #1677ff;
  .copy-industry-badge-inner--empty & {
    color: #d48806;
  }
}

.copy-product-card {
  margin: 24rpx 28rpx 0;
  padding: 28rpx 32rpx;
  background: linear-gradient(135deg, #1677ff 0%, #0958d9 100%);
  border-radius: 20rpx;
  display: flex;
  flex-direction: row;
  align-items: flex-start;
  justify-content: space-between;
  box-shadow: 0 8rpx 32rpx rgba(22, 119, 255, 0.3);
}

.copy-product-info {
  flex: 1;
}

.copy-product-name {
  font-size: 34rpx;
  font-weight: 700;
  color: #ffffff;
  display: block;
  margin-bottom: 12rpx;
}

.copy-product-meta {
  display: flex;
  flex-direction: row;
  align-items: center;
  flex-wrap: wrap;
  gap: 12rpx;
}

.copy-product-price {
  font-size: 28rpx;
  font-weight: 700;
  color: #ffe58f;
}

.copy-product-tags {
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  gap: 8rpx;
}

.copy-tag-pill {
  font-size: 20rpx;
  color: #1677ff;
  background: rgba(255, 255, 255, 0.9);
  padding: 4rpx 14rpx;
  border-radius: 999rpx;
  font-weight: 600;
}

.copy-product-switch {
  font-size: 22rpx;
  color: rgba(255,255,255,0.8);
  display: block;
  margin-top: 12rpx;
  text-decoration: underline;
  &:active { opacity: 0.7; }
}

.copy-manual-form {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 16rpx;
}

.copy-form-row {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 12rpx;
}

.copy-form-label {
  font-size: 24rpx;
  color: rgba(255,255,255,0.85);
  width: 80rpx;
  flex-shrink: 0;
}

.copy-form-input {
  flex: 1;
  font-size: 26rpx;
  color: #ffffff;
  border-bottom: 1rpx solid rgba(255,255,255,0.5);
  padding: 6rpx 0;
  background: transparent;
}

.copy-form-btns {
  display: flex;
  flex-direction: row;
  gap: 16rpx;
  margin-top: 8rpx;
}

.copy-form-cancel {
  flex: 1;
  text-align: center;
  padding: 14rpx 0;
  border-radius: 10rpx;
  background: rgba(255,255,255,0.2);
  font-size: 26rpx;
  color: #ffffff;
  &:active { opacity: 0.7; }
}

.copy-form-apply {
  flex: 2;
  text-align: center;
  padding: 14rpx 0;
  border-radius: 10rpx;
  background: #ffffff;
  font-size: 26rpx;
  color: #1677ff;
  font-weight: 700;
  &:active { opacity: 0.8; }
}

.copy-product-badge {
  flex-shrink: 0;
  padding: 8rpx 16rpx;
  background: rgba(255, 255, 255, 0.2);
  border-radius: 12rpx;
  margin-left: 16rpx;
}

.copy-product-badge-text {
  font-size: 20rpx;
  color: #ffffff;
  font-weight: 600;
}

.copy-section {
  margin: 24rpx 28rpx 0;
  padding: 24rpx 28rpx;
  background: #ffffff;
  border-radius: 16rpx;
  box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.04);
}

.copy-section-title {
  font-size: 26rpx;
  font-weight: 700;
  color: #1a1a1a;
  display: block;
  margin-bottom: 16rpx;
}

.copy-template-row {
  display: flex;
  flex-direction: row;
  gap: 12rpx;
}

.copy-template-btn {
  flex: 1;
  padding: 16rpx 8rpx;
  border-radius: 12rpx;
  border: 2rpx solid #e8edf5;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6rpx;
  transition: all 0.15s;
  &:active { opacity: 0.8; }
  &--active {
    border-color: #1677ff;
    background: #e6f4ff;
  }
}

.copy-template-icon {
  font-size: 32rpx;
}

.copy-template-label {
  font-size: 22rpx;
  font-weight: 600;
  color: #595959;
  .copy-template-btn--active & {
    color: #1677ff;
  }
}

.copy-tone-row {
  display: flex;
  flex-direction: row;
  gap: 16rpx;
}

.copy-tone-btn {
  flex: 1;
  padding: 16rpx 8rpx;
  border-radius: 12rpx;
  border: 2rpx solid #e8edf5;
  text-align: center;
  transition: all 0.15s;
  &:active { opacity: 0.8; }
  &--active {
    border-color: #1677ff;
    background: #e6f4ff;
  }
}

.copy-tone-label {
  font-size: 26rpx;
  font-weight: 600;
  color: #595959;
  .copy-tone-btn--active & {
    color: #1677ff;
  }
}

.copy-ai-row {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
}

.copy-ai-left {
  flex: 1;
}

.copy-ai-title {
  font-size: 28rpx;
  font-weight: 700;
  color: #1a1a1a;
  display: block;
  margin-bottom: 6rpx;
}

.copy-ai-desc {
  font-size: 22rpx;
  color: #8c8c8c;
}

.copy-generating {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 60rpx 0;
}

.copy-hkr-blocks {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
  margin: 16rpx 28rpx 0;
}

.copy-block {
  background: #ffffff;
  border-radius: 16rpx;
  padding: 24rpx 28rpx;
  border-left: 8rpx solid #e8edf5;
  box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.04);
  &--h { border-left-color: #ff6b35; }
  &--k { border-left-color: #1677ff; }
  &--r { border-left-color: #52c41a; }
}

.copy-block-header {
  display: flex;
  flex-direction: row;
  align-items: center;
  margin-bottom: 16rpx;
  gap: 12rpx;
}

.copy-block-badge {
  width: 48rpx;
  height: 48rpx;
  border-radius: 12rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24rpx;
  font-weight: 900;
  color: #ffffff;
  flex-shrink: 0;
  &--h { background: #ff6b35; }
  &--k { background: #1677ff; }
  &--r { background: #52c41a; }
}

.copy-block-label {
  flex: 1;
  font-size: 24rpx;
  font-weight: 700;
  color: #595959;
}

.copy-block-edit-btn {
  padding: 8rpx 16rpx;
  border-radius: 8rpx;
  background: #f5f7fa;
  &:active { opacity: 0.7; }
}

.copy-edit-icon {
  font-size: 28rpx;
}

.copy-block-text {
  font-size: 28rpx;
  color: #1a1a1a;
  line-height: 1.7;
  display: block;
}

.copy-block-edit-area {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
}

.copy-edit-actions {
  display: flex;
  flex-direction: row;
  justify-content: flex-end;
  gap: 16rpx;
}

.copy-full-section {
  margin: 16rpx 28rpx 0;
  padding: 28rpx;
  background: #ffffff;
  border-radius: 16rpx;
  box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.04);
}

.copy-full-header {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16rpx;
}

.copy-regen-btn {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 8rpx;
  padding: 10rpx 20rpx;
  border-radius: 12rpx;
  background: #f0f5ff;
  border: 1rpx solid #bfd7ff;
  &:active { opacity: 0.75; }
}

.copy-regen-icon { font-size: 28rpx; }

.copy-regen-label {
  font-size: 22rpx;
  color: #1677ff;
  font-weight: 600;
}

.copy-full-preview {
  background: #f9fbff;
  border: 1rpx solid #e6f0ff;
  border-radius: 12rpx;
  padding: 24rpx;
  margin-bottom: 24rpx;
}

.copy-full-text {
  font-size: 26rpx;
  color: #1a1a1a;
  line-height: 1.8;
}

.copy-action-row {
  display: flex;
  flex-direction: row;
  gap: 16rpx;
}

.copy-action-btn {
  flex: 1;
}

.copy-bottom-safe {
  height: calc(160rpx + env(safe-area-inset-bottom));
}

/* ---- 主 Tab 切换 ---- */
.copy-main-tabs {
  flex-shrink: 0;
  display: flex;
  flex-direction: row;
  background: #fff;
  border-bottom: 1rpx solid #f0f0f0;
}

.copy-main-tab {
  flex: 1;
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: center;
  gap: 8rpx;
  padding: 20rpx 0;
  &--active {
    border-bottom: 4rpx solid #1677ff;
  }
  &:active { opacity: 0.75; }
}

.copy-main-tab-icon {
  font-size: 30rpx;
}

.copy-main-tab-label {
  font-size: 28rpx;
  font-weight: 600;
  color: #595959;
  .copy-main-tab--active & {
    color: #1677ff;
  }
}
</style>
