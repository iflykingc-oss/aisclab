<template>
  <div class="ai-photo-poster">
    <div class="photo-section">
      <el-upload :before-upload="handleUpload" drag :show-file-list="false" accept="image/*">
        <el-icon class="upload-icon" :size="60"><CameraFilled /></el-icon>
        <p>拖拽产品照片到此处，或 <em>点击上传</em></p>
        <template #tip>
          <p class="upload-tip">AI 将自动识别产品并生成海报</p>
        </template>
      </el-upload>
    </div>

    <div v-if="uploadedImage" class="preview-section">
      <el-row :gutter="16">
        <el-col :span="12">
          <div class="photo-preview">
            <img :src="uploadedImage" alt="上传照片" />
            <el-tag type="success" class="ai-badge">AI 已识别</el-tag>
          </div>
          <div class="recognition-result" v-if="recognized">
            <el-descriptions :column="1" border size="small">
              <el-descriptions-item label="产品名称">{{ recognized.product }}</el-descriptions-item>
              <el-descriptions-item label="品类">{{ recognized.category }}</el-descriptions-item>
              <el-descriptions-item label="主色调">{{ recognized.color }}</el-descriptions-item>
              <el-descriptions-item label="建议场景">{{ recognized.scene }}</el-descriptions-item>
            </el-descriptions>
          </div>
        </el-col>
        <el-col :span="12">
          <div class="poster-preview">
            <canvas ref="posterCanvas" width="400" height="711" />
            <div v-if="!generated" class="poster-placeholder">
              <el-icon :size="40"><PictureFilled /></el-icon>
              <p>海报预览区</p>
            </div>
          </div>
        </el-col>
      </el-row>
    </div>

    <div class="config-section" v-if="recognized">
      <el-form :model="config" size="small" label-width="80px">
        <el-form-item label="海报文案">
          <el-input v-model="config.copy" type="textarea" :rows="2" />
        </el-form-item>
        <el-form-item label="价格">
          <el-input v-model="config.price" placeholder="如：¥99 限时特价" />
        </el-form-item>
        <el-form-item label="模板风格">
          <el-select v-model="config.template" style="width: 100%">
            <el-option label="促销风" value="promo" />
            <el-option label="简约风" value="simple" />
            <el-option label="节日风" value="holiday" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="generatePoster" :loading="generating" style="width: 100%">
            {{ generating ? "AI 生成中..." : "生成海报" }}
          </el-button>
        </el-form-item>
      </el-form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import { CameraFilled, PictureFilled } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'

const uploadedImage = ref('')
const recognized = ref<any>(null)
const generated = ref(false)
const generating = ref(false)
const posterCanvas = ref<HTMLCanvasElement | null>(null)
const config = reactive({ copy: '', price: '', template: 'promo' })

async function handleUpload(file: File) {
  uploadedImage.value = URL.createObjectURL(file)
  
  // 模拟 AI 识别
  await new Promise(r => setTimeout(r, 1000))
  recognized.value = {
    product: '识别到的产品名称',
    category: '美妆护肤',
    color: '粉色系',
    scene: '情人节促销'
  }
  config.copy = `AI 自动生成文案：${recognized.value.product} 限时特惠，不容错过！`
  ElMessage.success('AI 已识别产品，请配置海报信息')
  return false
}

async function generatePoster() {
  if (!recognized.value) return
  generating.value = true
  try {
    await new Promise(r => setTimeout(r, 1500))
    
    const canvas = posterCanvas.value
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    
    // 背景
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, 400, 711)
    
    // 产品图片区域
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.src = uploadedImage.value
    await new Promise((resolve) => { img.onload = resolve })
    ctx.drawImage(img, 0, 0, 400, 400)
    
    // 文案
    ctx.fillStyle = '#333'
    ctx.font = 'bold 24px sans-serif'
    ctx.fillText(recognized.value.product, 20, 440)
    ctx.fillStyle = '#666'
    ctx.font = '16px sans-serif'
    ctx.fillText(config.copy.slice(0, 30), 20, 480)
    ctx.fillStyle = '#ff4d4f'
    ctx.font = 'bold 28px sans-serif'
    ctx.fillText(config.price || '¥99', 20, 540)
    
    // AI 标识
    ctx.fillStyle = 'rgba(0,0,0,0.5)'
    ctx.fillRect(180, 680, 180, 30)
    ctx.fillStyle = '#fff'
    ctx.font = '12px sans-serif'
    ctx.fillText('AI生成 · 合规标识', 190, 700)
    
    generated.value = true
    ElMessage.success('海报生成成功！')
  } catch (e) {
    ElMessage.error('生成失败')
  } finally {
    generating.value = false
  }
}
</script>

<style scoped>
.ai-photo-poster { border: 1px solid #e4e7ed; border-radius: 12px; padding: 20px; background: #fff; }
.upload-icon { color: #999; margin: 20px 0; }
.upload-tip { color: #999; font-size: 12px; margin-top: 8px; }
.preview-section { margin: 20px 0; }
.photo-preview { position: relative; border-radius: 8px; overflow: hidden; margin-bottom: 12px; }
.photo-preview img { width: 100%; height: 300px; object-fit: cover; }
.ai-badge { position: absolute; top: 8px; right: 8px; }
.poster-preview { position: relative; background: #f5f7fa; border-radius: 8px; min-height: 400px; display: flex; align-items: center; justify-content: center; }
.poster-preview canvas { max-width: 100%; height: auto; }
.poster-placeholder { text-align: center; color: #999; }
.config-section { margin-top: 20px; }
</style>
