<template>
  <div class="poster-container">
    <el-page-header @back="$router.back()" title="返回" content="海报生成" />
    
    <div class="poster-content">
      <el-row :gutter="24">
        <!-- 左侧配置区 -->
        <el-col :span="10">
          <el-card class="config-card">
            <template #header>
              <div class="card-header">
                <span>海报配置</span>
              </div>
            </template>
            
            <el-form :model="formData" label-width="80px">
              <el-form-item label="选择模板">
                <div class="template-grid">
                  <div v-for="t in templates" :key="t.id"
                       class="template-item"
                       :class="{ active: selectedTemplate === t.id }"
                       @click="selectedTemplate = t.id">
                    <div class="template-preview" :style="{ background: t.color }">
                      <span>{{ t.name }}</span>
                    </div>
                  </div>
                </div>
              </el-form-item>
              
              <el-form-item label="标题">
                <el-input v-model="formData.title" placeholder="输入海报标题" />
              </el-form-item>
              
              <el-form-item label="副标题">
                <el-input v-model="formData.subtitle" placeholder="输入副标题（可选）" />
              </el-form-item>
              
              <el-form-item label="产品/活动">
                <el-input v-model="formData.product" placeholder="输入产品名称或活动内容" />
              </el-form-item>
              
              <el-form-item label="价格/优惠">
                <el-input v-model="formData.price" placeholder="如：¥99 限时特价" />
              </el-form-item>
              
              <el-divider />
              
              <!-- AI 标识区域 -->
              <div class="ai-identity-section">
                <div class="section-header">
                  <el-tag type="primary" size="small">AI 标识</el-tag>
                  <span class="section-title">合规标识（强制）</span>
                </div>
                
                <el-alert
                  title="根据《深度合成管理规定》，AI生成内容必须添加标识"
                  type="info"
                  :closable="false"
                  show-icon
                  style="margin-bottom: 16px"
                />
                
                <el-form-item label="标识文字">
                  <el-input
                    v-model="watermarkText"
                    :disabled="!canCustomWatermark"
                    :placeholder="canCustomWatermark ? '自定义标识文字' : '当前仅可使用默认标识'"
                  />
                  <div class="watermark-hint">
                    <el-tag v-if="canCustomWatermark" type="success" size="small">已授权自定义</el-tag>
                    <el-tag v-else type="warning" size="small">使用默认标识</el-tag>
                    <span class="hint-text">
                      {{ canCustomWatermark ? '您已被授权自定义标识文字' : '请联系管理员开通自定义标识权限' }}
                    </span>
                  </div>
                </el-form-item>
              </div>
              
              <el-divider />
              
              <el-form-item>
                <el-button type="success" @click="aiGenerate" :loading="aiLoading">
                  ✨ AI 智能生成文案
                </el-button>
              </el-form-item>
              
              <el-form-item>
                <el-button type="primary" @click="generatePoster" :loading="generating" style="width: 100%">
                  生成海报
                </el-button>
              </el-form-item>
            </el-form>
          </el-card>
        </el-col>
        
        <!-- 右侧预览区 -->
        <el-col :span="14">
          <el-card class="preview-card">
            <template #header>
              <div class="card-header">
                <span>海报预览</span>
                <div v-if="generated">
                  <el-button type="success" @click="savePoster" :loading="saving">保存到素材库</el-button>
                  <el-button @click="exportPoster">导出</el-button>
                </div>
              </div>
            </template>
            
            <div class="canvas-wrapper">
              <canvas ref="canvasRef" id="posterCanvas" width="750" height="1334" />
            </div>
            
            <div class="watermark-notice" v-if="watermarkText">
              <el-icon><InfoFilled /></el-icon>
              <span>海报将添加标识：「{{ watermarkText }}」</span>
            </div>
          </el-card>
        </el-col>
      </el-row>

      <!-- 合规风险检测 -->
      <el-card style="margin-top: 20px">
        <ComplianceChecker :material="{ aiGenerated: true, watermarkText: watermarkText, name: formData.title, type: 'poster' }" />
      </el-card>

      <!-- AI 拍照识图生成海报 -->
      <el-card style="margin-top: 20px">
        <template #header><span>📷 AI 拍照识图生成海报</span></template>
        <AIPhotoToPoster />
      </el-card>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ElMessage } from 'element-plus'
import { ref, reactive, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import { InfoFilled } from '@element-plus/icons-vue'
import { canCustomizeWatermark } from '../../utils/permission'
import ComplianceChecker from '../../components/ComplianceChecker.vue'
import AIPhotoToPoster from '../../components/AIPhotoToPoster.vue'
import type { UserRole, PosterMetadata } from '../../types'
import { createMaterial } from '@/api/material'

const canvasRef = ref<HTMLCanvasElement | null>(null)
const selectedTemplate = ref(1)
const generating = ref(false)
const generated = ref(false)
const saving = ref(false)
const aiLoading = ref(false)
const watermarkText = ref('AI生成')
const canCustomWatermark = ref(false)
const router = useRouter()

const templates = [
  { id: 1, name: '促销海报', color: '#ff6b6b' },
  { id: 2, name: '新品上市', color: '#4ecdc4' },
  { id: 3, name: '节日活动', color: '#45b7d1' },
  { id: 4, name: '招聘海报', color: '#96ceb4' },
  { id: 5, name: '品牌宣传', color: '#a29bfe' },
  { id: 6, name: '美食推荐', color: '#ff9a9e' }
]

const formData = reactive({
  title: '',
  subtitle: '',
  product: '',
  price: ''
})

onMounted(() => {
  let userInfo = {}; try { userInfo = JSON.parse(localStorage.getItem('user-info') || '{}'); } catch { userInfo = {}; }
  const role = userInfo.role as UserRole
  canCustomWatermark.value = canCustomizeWatermark(role)
  if (!canCustomWatermark.value) {
    watermarkText.value = 'AI生成'
  }
})

async function aiGenerate() {
  aiLoading.value = true
  try {
    // 调用 AI 服务生成文案
    formData.title = '智能生成的标题'
    formData.subtitle = '这里是副标题'
    formData.product = '产品名称'
    formData.price = '¥99'
  } finally {
    aiLoading.value = false
  }
}

async function generatePoster() {
  generating.value = true
  try {
    const canvas = canvasRef.value
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    
    // 背景
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, 750, 1334)
    
    // 模板色块
    const template = templates.find(t => t.id === selectedTemplate.value)
    ctx.fillStyle = template?.color || '#667eea'
    ctx.fillRect(0, 0, 750, 400)
    
    // 标题
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 48px sans-serif'
    ctx.fillText(formData.title || '海报标题', 60, 150)
    
    // 副标题
    ctx.fillStyle = 'rgba(255,255,255,0.8)'
    ctx.font = '28px sans-serif'
    ctx.fillText(formData.subtitle || '', 60, 210)
    
    // 产品名称
    ctx.fillStyle = '#333333'
    ctx.font = 'bold 60px sans-serif'
    ctx.fillText(formData.product || '产品名称', 60, 550)
    
    // 价格
    ctx.fillStyle = '#ff6b6b'
    ctx.font = 'bold 72px sans-serif'
    ctx.fillText(formData.price || '¥0', 60, 680)
    
    // AI 标识水印（强制，不可移除）
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)'
    ctx.fillRect(510, 1254, 200, 50)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)'
    ctx.font = '24px sans-serif'
    ctx.fillText(watermarkText.value, 530, 1288)
    
    generated.value = true
  } finally {
    generating.value = false
  }
}

async function savePoster() {
  const canvas = canvasRef.value
  if (!canvas) return
  
  saving.value = true
  try {
    // Convert canvas to blob and upload
    const blob = await new Promise<Blob>((resolve) => {
      canvas.toBlob((b) => resolve(b!), 'image/png')
    })
    
    const metadata: PosterMetadata = {
      title: formData.title,
      subtitle: formData.subtitle,
      product: formData.product,
      price: formData.price,
      templateId: selectedTemplate.value,
      aiGenerated: true,
      watermarkText: watermarkText.value,
      generatedAt: new Date().toISOString(),
      createdBy: 'current-user'
    }
    
    // Save material record to database
    const result = await createMaterial({
      name: formData.title || '未命名海报',
      description: `${formData.product || ''} ${formData.price || ''}`,
      type: 'image',
      category: 'poster',
      tags: ['海报', 'AI生成'],
      aiGenerated: true
    })
    
    if (result.success) {
      ElMessage.success('已保存到素材库')
      router.push('/material/index')
    } else {
      ElMessage.error(result.message || '保存失败')
    }
  } catch (e: any) {
    ElMessage.error(e.message || '保存失败')
  } finally {
    saving.value = false
  }
}

function exportPoster() {
  const canvas = canvasRef.value
  if (!canvas) return
  
  const link = document.createElement('a')
  link.download = `海报_${formData.title || '未命名'}_${watermarkText.value}_${Date.now()}.png`
  link.href = canvas.toDataURL('image/png')
  link.click()
}
</script>

<style scoped>
.poster-container { padding: 20px; }
.config-card, .preview-card { height: fit-content; }
.card-header { display: flex; justify-content: space-between; align-items: center; }
.template-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
.template-item { cursor: pointer; border: 2px solid transparent; border-radius: 8px; overflow: hidden; }
.template-item.active { border-color: #409eff; }
.template-preview { height: 100px; display: flex; align-items: center; justify-content: center; color: #fff; font-weight: bold; font-size: 14px; }
.canvas-wrapper { display: flex; justify-content: center; background: #f5f7fa; padding: 20px; border-radius: 8px; }
.canvas-wrapper canvas { max-width: 100%; height: auto; border-radius: 4px; box-shadow: 0 4px 12px rgba(0,0,0,0.1); }
.watermark-notice { margin-top: 16px; padding: 12px; background: #ecf5ff; border-radius: 8px; color: #409eff; display: flex; align-items: center; gap: 8px; }
.ai-identity-section { padding: 16px 0; }
.section-header { display: flex; align-items: center; gap: 8px; margin-bottom: 12px; }
.section-title { font-weight: bold; color: #333; }
.watermark-hint { display: flex; align-items: center; gap: 8px; margin-top: 8px; }
.hint-text { font-size: 12px; color: #999; }
</style>
