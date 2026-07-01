<template>
  <view class="page">
    <u-navbar title="素材验证" :auto-back="true" bg-color="#ffffff" title-color="#1a1a1a" />

    <!-- Image Preview Banner -->
    <view v-if="ocrImagePath" class="image-banner">
      <image :src="ocrImagePath" class="banner-img" mode="aspectFill" />
      <view class="banner-overlay">
        <text class="banner-label">OCR 识别结果预览</text>
      </view>
    </view>

    <scroll-view class="scroll-area" scroll-y>
      <!-- OCR Raw Text Card -->
      <view v-if="ocrRawText" class="bento-card bento-card--raw">
        <view class="card-header">
          <text class="card-title">识别结果 OCR 原始文本</text>
          <text class="card-hint">请检查并修正识别结果</text>
        </view>
        <text class="raw-text">{{ ocrRawText }}</text>
      </view>

      <!-- Core Fields Card -->
      <view class="bento-card">
        <view class="card-header">
          <text class="card-title">核心字段</text>
          <text class="card-hint">请检查并修正识别结果</text>
        </view>
        <view class="field-row">
          <text class="field-label">名称</text>
          <u-input v-model="form.name" placeholder="请输入" clearable class="field-input" />
        </view>
        <view class="field-row">
          <text class="field-label">品牌</text>
          <u-input v-model="form.brand" placeholder="请输入" clearable class="field-input" />
        </view>
        <view class="field-row">
          <text class="field-label">规格</text>
          <u-input v-model="form.spec" placeholder="请输入" clearable class="field-input" />
        </view>
        <view class="field-row">
          <text class="field-label">条码</text>
          <u-input v-model="form.barcode" placeholder="请输入" clearable class="field-input" />
        </view>
        <view class="field-row">
          <text class="field-label">价格</text>
          <u-input v-model="form.price" placeholder="请输入" clearable class="field-input">
            <template #suffix><text class="unit">元</text></template>
          </u-input>

        </view>
        <view class="field-row field-row--wrap">
          <text class="field-label">标签</text>
          <view class="tags-wrap">
            <u-tag
              v-for="tag in PRESET_TAGS"
              :key="tag"
              :text="tag"
              :plain="!form.tags.includes(tag)"
              type="primary"
              size="mini"
              @click="toggleTag(tag)"
              style="margin:4rpx;"
            />
          </view>
        </view>
      </view>

      <!-- Custom Fields Checklist Card -->
      <view v-if="checklistFields.length > 0" class="bento-card">
        <view class="card-header">
          <text class="card-title">自定义字段</text>
          <text class="card-hint">请检查并修正识别结果</text>
        </view>
        <view
          v-for="(item, idx) in checklistFields"
          :key="idx"
          class="checklist-row"
          @click="toggleField(idx)"
        >
          <view class="checklist-check">
            <view :class="['check-box', item.checked ? 'check-box--on' : '']">
              <u-icon v-if="item.checked" name="checkmark" size="12" color="#fff" />
            </view>
          </view>
          <view class="checklist-content">
            <text class="cl-key">{{ item.key }}</text>
            <u-input
              v-model="checklistFields[idx].value"
              placeholder="请输入"
              size="small"
              @click.stop
              class="cl-input"
            />
          </view>
        </view>
        <view class="select-actions">
          <text class="sel-btn" @click="selectAll">全选</text>
          <text class="sel-divider">|</text>
          <text class="sel-btn" @click="selectNone">全不选</text>
        </view>
      </view>

      <!-- Graph Recommendations Card -->
      <view v-if="showRecommend" class="bento-card bento-card--blue">
        <view class="card-header">
          <text class="card-title">知识图谱推荐</text>
          <text class="card-hint">请检查并修正识别结果</text>
        </view>
        <view v-if="recommendations.pairing.length" class="rec-section">
          <text class="rec-label">搭配推荐</text>
          <view class="rec-tags">
            <view v-for="item in recommendations.pairing" :key="'p_'+item"
              class="rec-tag rec-tag--pairing" @click="onAddRelated(item,'pairing')">
              <text>{{ item }}</text><text class="plus">+</text>
            </view>
          </view>
        </view>
        <view v-if="recommendations.substitutes.length" class="rec-section">
          <text class="rec-label">替代推荐</text>
          <view class="rec-tags">
            <view v-for="item in recommendations.substitutes" :key="'s_'+item"
              class="rec-tag rec-tag--substitute" @click="onAddRelated(item,'substitute')">
              <text>{{ item }}</text><text class="plus">+</text>
            </view>
          </view>
        </view>
        <view v-if="recommendations.recipes.length" class="rec-section">
          <text class="rec-label">菜谱推荐</text>
          <view class="rec-tags">
            <view v-for="item in recommendations.recipes" :key="'r_'+item"
              class="rec-tag rec-tag--recipe" @click="onAddRelated(item,'recipe')">
              <text>{{ item }}</text><text class="plus">+</text>
            </view>
          </view>
        </view>
        <view v-if="pendingRelated.length" class="pending-list">
          <text class="pending-title">待添加关联（{{ pendingRelated.length }}项）</text>
          <view v-for="(rel, idx) in pendingRelated" :key="idx" class="pending-item">
            <text class="pending-name">{{ rel.name }}</text>
            <text class="pending-type">{{ relTypeLabel(rel.type) }}</text>
            <u-icon name="close-circle-fill" size="16" color="#bbb" @click="removePending(idx)" />
          </view>
        </view>
      </view>

      <view style="height:120rpx;" />
    </scroll-view>

    <!-- Fixed Bottom Bar -->
    <view class="footer-bar">
      <voice-input @confirmed="onVoiceConfirmed" />
      <u-button type="info" plain size="normal" :loading="ocrLoading"
        style="flex:1;margin-right:12rpx;" @click="handleReIdentify">重新识别</u-button>
      <u-button type="primary" size="normal" :loading="saving"
        style="flex:2;" @click="handleConfirmSave">确认保存</u-button>
    </view>

    <u-toast ref="toastRef" />
  </view>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { onShareAppMessage, onShareTimeline } from '@dcloudio/uni-app'
import { addMaterial, uploadImageTiers } from '@/utils/cloud.js'
import { getRecommendations, hasAnyRecommendation } from '@/utils/product-graph.js'
import { recognizeProductFromCloud } from '@/utils/ocr-cloud.js'
import VoiceInput from '@/components/voice-input/index.vue'

const toastRef     = ref(null)
const saving       = ref(false)
const ocrLoading   = ref(false)
const ocrImagePath = ref('')
const ocrRawText   = ref('')

const PRESET_TAGS = ['新鲜', '促销', '热销', '推荐', '有机', '进口']

const form = reactive({ name: '', brand: '', spec: '', barcode: '', price: '', tags: [] })
const checklistFields = ref([])  // [{ key, value, checked }]

const recommendations = ref({ pairing: [], substitutes: [], recipes: [] })
const showRecommend   = ref(false)
const pendingRelated  = ref([])

function refreshRecommendations() {
  const rec = getRecommendations(form.name, form.tags)
  recommendations.value = rec
  showRecommend.value   = hasAnyRecommendation(rec)
}

function onAddRelated(name, type) {
  if (pendingRelated.value.some(r => r.name === name)) {
      uni.showToast({ title: '"' + name + '" 已存在', icon: 'none', duration: 1500 })
    return
  }
  pendingRelated.value.push({ name, type })
    uni.showToast({ title: '已添加 "' + name + '"', icon: 'success', duration: 1200 })
}

function removePending(idx) { pendingRelated.value.splice(idx, 1) }
function relTypeLabel(type) {
  const map = { pairing: '搭配', substitute: '替代', recipe: '菜谱' }
  return map[type] || type
}

function toggleField(idx) { checklistFields.value[idx].checked = !checklistFields.value[idx].checked }
function selectAll()  { checklistFields.value.forEach(f => (f.checked = true)) }
function selectNone() { checklistFields.value.forEach(f => (f.checked = false)) }

function toggleTag(tag) {
  const idx = form.tags.indexOf(tag)
  if (idx === -1) form.tags.push(tag)
  else form.tags.splice(idx, 1)
  if (form.name) refreshRecommendations()
}

function loadFromStorage() {
  const data = uni.getStorageSync('ocr_temp_data')
  if (!data) return
  if (data.name)      form.name    = data.name
  if (data.price)     form.price   = String(data.price)
  if (data.brand)     form.brand   = data.brand   || ''
  if (data.spec)      form.spec    = data.spec    || ''
  if (data.barcode)   form.barcode = data.barcode || ''
  if (data.imagePath) ocrImagePath.value = data.imagePath
  if (data.raw_text)  ocrRawText.value   = data.raw_text
  if (Array.isArray(data.tags)) {
    data.tags.forEach(t => { if (!form.tags.includes(t)) form.tags.push(t) })
  }
  const fields = Array.isArray(data.custom_fields) ? data.custom_fields : []
  checklistFields.value = fields.map(f => ({ key: f.key, value: String(f.value || ''), checked: true }))
  if (form.name) refreshRecommendations()
}

onMounted(loadFromStorage)

function handleReIdentify() {
  uni.chooseImage({
    count: 1,
    sourceType: ['camera', 'album'],
    success: (res) => runOCR(res.tempFilePaths[0]),
    fail: () => {}
  })
}

async function runOCR(imagePath) {
  ocrLoading.value   = true
  ocrImagePath.value = imagePath
  uni.showLoading({ title: 'OCR 识别中...', mask: true })
  try {
    const result = await recognizeProductFromCloud(imagePath)
    if (result.name)      form.name    = result.name
    if (result.price)     form.price   = String(result.price)
    if (result.brand)     form.brand   = result.brand   || ''
    if (result.spec)      form.spec    = result.spec    || ''
    if (result.barcode)   form.barcode = result.barcode || ''
    if (result.raw_text)  ocrRawText.value = result.raw_text
    if (Array.isArray(result.tags)) {
      result.tags.forEach(t => { if (!form.tags.includes(t)) form.tags.push(t) })
    }
    const fields = Array.isArray(result.custom_fields) ? result.custom_fields : []
    checklistFields.value = fields.map(f => ({ key: f.key, value: String(f.value || ''), checked: true }))
    refreshRecommendations()
    uni.showToast({ title: '识别成功', icon: 'success', duration: 2000 })
  } catch (e) {
    console.error('[Verify] OCR error:', e)
    const is429 = e.code === 429 || (e.message && e.message.includes('429'))
    uni.showToast({
      title: is429 ? '识别请求过于频繁，请稍后再试' : 'OCR 识别失败，请重试',
      icon: 'none',
      duration: is429 ? 3000 : 2500,
    })
  } finally {
    ocrLoading.value = false
    uni.hideLoading()
  }
}

function onVoiceConfirmed(data) {
  // data: { name, price, weight, tags, raw }
  if (data.name)   form.name   = data.name
  if (data.price)  form.price  = data.price
  if (data.weight) form.weight = data.weight
  if (data.tags)   form.tags   = data.tags
  uni.showToast({ title: '语音识别成功', icon: 'success' })
}

async function handleConfirmSave() {
  if (!form.name.trim()) { uni.showToast({ title: '请输入素材名称', icon: 'none' }); return }
  if (!form.price)       { uni.showToast({ title: '请输入价格', icon: 'none' }); return }

  saving.value = true
  try {
    const custom_fields = checklistFields.value
      .filter(f => f.checked && (f.key || f.value))
      .map(f => ({ key: f.key, value: f.value }))

    if (form.barcode) custom_fields.unshift({ key: '条码', value: form.barcode })
    if (form.spec)    custom_fields.unshift({ key: '规格', value: form.spec })
    if (form.brand)   custom_fields.unshift({ key: '品牌', value: form.brand })

    // Upload temp image to cloud storage before persisting to DB.
    // ocrImagePath may be a wx://tmp/ local path that expires after the session;
    // we must resolve it to a permanent cloud fileID first.
    let imageUrl = ''
    const localPath = ocrImagePath.value
    if (localPath && !localPath.startsWith('cloud://')) {
      try {
        uni.showLoading({ title: '上传图片中...', mask: true })
        const tiers = await uploadImageTiers({ originalPath: localPath, compressedPath: localPath })
        imageUrl = tiers.preview   // persistent cloud:// fileID
      } catch (uploadErr) {
        console.warn('[Verify] image upload failed, proceeding without image:', uploadErr)
        // Non-blocking: save the record even if the image upload fails
      } finally {
        uni.hideLoading()
      }
    } else {
      // Already a cloud:// fileID (e.g. re-loaded from a saved record) or empty
      imageUrl = localPath || ''
    }

    const rec = getRecommendations(form.name, form.tags)
    const payload = {
      name:          form.name.trim(),
      price:         parseFloat(form.price) || 0,
      tags:          form.tags,
      custom_fields,
      image_url:     imageUrl,
      status:        'pending',
      relations: { pairing: rec.pairing, substitutes: rec.substitutes, recipes: rec.recipes },
    }

    await addMaterial(payload)

    pendingRelated.value.forEach(r =>
      addMaterial({
        name: r.name, price: 0, tags: [], custom_fields: [],
        status: 'pending',
        relations: { pairing: [], substitutes: [], recipes: [] },
        _source: 'graph_recommend', _relatedTo: form.name, _relType: r.type,
      }).catch(e => console.warn('[Verify] related save failed:', e))
    )

    uni.showToast({ title: '保存成功', icon: 'success' })
    uni.$emit('material_updated')
    setTimeout(() => uni.switchTab({ url: '/pages/library/index' }), 800)
  } catch (e) {
    console.error('[Verify] save failed:', e)
    uni.showToast({ title: '保存失败，请重试', icon: 'error' })
  } finally {
    saving.value = false
  }
}


onShareAppMessage(() => {
  return {
    title: 'AI 素材管家 - 智能商品识别',
    path: '/pages/verify/index?from=verify'
  };
});

onShareTimeline(() => {
  return {
    title: 'AI 素材管家 - 智能商品识别',
    query: 'from=verify'
  };
});
</script>

<style scoped>
.page { min-height: 100vh; background: #f0f2f5; }

.image-banner { position: relative; width: 100%; height: 220rpx; overflow: hidden; }
.banner-img   { width: 100%; height: 100%; }
.banner-overlay {
  position: absolute; bottom: 0; left: 0; right: 0;
  background: linear-gradient(transparent, rgba(0,0,0,0.45));
  padding: 10rpx 20rpx;
}
.banner-label { color: #fff; font-size: 22rpx; opacity: 0.9; }

.scroll-area { flex: 1; padding: 16rpx; box-sizing: border-box; }

.bento-card {
  background: #fff; border-radius: 20rpx;
  padding: 24rpx 20rpx 16rpx; margin-bottom: 16rpx;
  box-shadow: 0 2px 10px rgba(0,0,0,0.06);
}
.bento-card--blue { border: 1rpx solid #e6f4ff; box-shadow: 0 2px 10px rgba(22,119,255,0.07); }
.bento-card--raw  { border: 1rpx solid #f0f0f0; background: #fafafa; }
.raw-text { font-size: 24rpx; color: #666; line-height: 1.6; word-break: break-all; }

.card-header { display: flex; flex-direction: row; align-items: baseline; gap: 10rpx; margin-bottom: 18rpx; }
.card-title  { font-size: 30rpx; font-weight: 700; color: #1a1a1a; }
.card-hint   { font-size: 22rpx; color: #999; }

.field-row { display: flex; flex-direction: row; align-items: center; margin-bottom: 16rpx; gap: 12rpx; }
.field-row--wrap { flex-wrap: wrap; align-items: flex-start; }
.field-label { width: 130rpx; flex-shrink: 0; font-size: 26rpx; color: #595959; }
.field-input { flex: 1; }
.unit { font-size: 24rpx; color: #999; padding-right: 8rpx; }

.tags-wrap { display: flex; flex-wrap: wrap; padding: 4rpx 0; gap: 4rpx; flex: 1; }

.checklist-row {
  display: flex; flex-direction: row; align-items: center;
  padding: 14rpx 0; border-bottom: 1rpx solid #f5f5f5; gap: 16rpx;
}
.checklist-row:last-of-type { border-bottom: none; }
.checklist-check { flex-shrink: 0; }
.check-box {
  width: 40rpx; height: 40rpx; border-radius: 8rpx; border: 2rpx solid #d9d9d9;
  display: flex; align-items: center; justify-content: center; background: #fff;
}
.check-box--on { background: #1677ff; border-color: #1677ff; }
.checklist-content { flex: 1; display: flex; flex-direction: row; align-items: center; gap: 10rpx; }
.cl-key { width: 140rpx; flex-shrink: 0; font-size: 26rpx; color: #333; font-weight: 500; }
.cl-input { flex: 1; }

.select-actions {
  display: flex; flex-direction: row; align-items: center;
  justify-content: flex-end; margin-top: 12rpx; gap: 12rpx;
}
.sel-btn     { font-size: 24rpx; color: #1677ff; padding: 4rpx 8rpx; }
.sel-divider { color: #d9d9d9; font-size: 24rpx; }

.rec-section  { margin-bottom: 14rpx; }
.rec-label    { font-size: 24rpx; font-weight: 600; color: #595959; display: block; margin-bottom: 8rpx; }
.rec-tags     { display: flex; flex-wrap: wrap; gap: 8rpx; }
.rec-tag {
  display: inline-flex; align-items: center; gap: 4rpx;
  padding: 8rpx 18rpx; border-radius: 999rpx;
  font-size: 24rpx; font-weight: 500; border: 1rpx solid transparent;
}
.rec-tag--pairing    { background: #f6ffed; color: #389e0d; border-color: #b7eb8f; }
.rec-tag--substitute { background: #fff7e6; color: #d46b08; border-color: #ffd591; }
.rec-tag--recipe     { background: #f0f5ff; color: #1d39c4; border-color: #adc6ff; }
.plus { font-size: 26rpx; font-weight: 700; opacity: 0.7; }

.pending-list  { border-top: 1rpx dashed #e8edf5; margin-top: 14rpx; padding-top: 14rpx; }
.pending-title { font-size: 24rpx; font-weight: 600; color: #1677ff; display: block; margin-bottom: 10rpx; }
.pending-item  {
  display: flex; flex-direction: row; align-items: center;
  background: #f5f5f5; border-radius: 12rpx;
  padding: 10rpx 16rpx; margin-bottom: 8rpx; gap: 10rpx;
}
.pending-name { flex: 1; font-size: 26rpx; color: #1a1a1a; font-weight: 500; }
.pending-type { font-size: 22rpx; color: #8c8c8c; background: #e8edf5; padding: 2rpx 12rpx; border-radius: 999rpx; }

.footer-bar {
  position: fixed; bottom: 0; left: 0; right: 0;
  display: flex; flex-direction: row; align-items: center;
  padding: 16rpx 24rpx; background: #fff;
  box-shadow: 0 -2rpx 12rpx rgba(0,0,0,0.08);
  padding-bottom: calc(16rpx + env(safe-area-inset-bottom));
}
</style>
