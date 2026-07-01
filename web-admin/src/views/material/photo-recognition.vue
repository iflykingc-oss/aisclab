<template>
  <div class="page-container">
    <el-card>
      <template #header>
        <div class="page-header">
          <h2>拍照识图</h2>
          <el-breadcrumb separator="/">
            <el-breadcrumb-item :to="{ path: '/material' }">素材管理</el-breadcrumb-item>
            <el-breadcrumb-item>拍照识图</el-breadcrumb-item>
          </el-breadcrumb>
        </div>
      </template>

      <el-row :gutter="20">
        <!-- 左侧：上传区 -->
        <el-col :span="10">
          <el-card>
            <template #header>图片上传</template>
            <div class="upload-area">
              <el-upload
                class="upload-demo"
                drag
                :auto-upload="false"
                :on-change="handleFileChange"
                accept="image/*"
                :limit="1"
              >
                <el-icon class="el-icon--upload"><UploadFilled /></el-icon>
                <div class="el-upload__text">拖拽文件到此处 或 <em>点击上传</em></div>
                <template #tip>
                  <div class="el-upload__tip">支持 JPG / PNG / WEBP，不超过 10MB</div>
                </template>
              </el-upload>
            </div>

            <!-- 预览区 -->
            <div v-if="previewUrl" class="preview-section">
              <h4>图片预览</h4>
              <el-image :src="previewUrl" fit="contain" class="preview-image" :preview-src-list="[previewUrl]" />
              <div class="preview-info">
                <span>文件名：{{ fileInfo.name }}</span>
                <span>大小：{{ fileInfo.size }}</span>
              </div>
              <el-button type="primary" :loading="recognizing" @click="handleRecognize" style="margin-top: 12px; width: 100%">
                <el-icon><Aim /></el-icon> 开始识别
              </el-button>
            </div>
          </el-card>
        </el-col>

        <!-- 右侧：识别结果 -->
        <el-col :span="14">
          <el-card>
            <template #header>
              <div class="result-header">
                <span>识别结果</span>
                <el-button v-if="recognitionDone" size="small" @click="copyResults">
                  <el-icon><CopyDocument /></el-icon> 复制结果
                </el-button>
              </div>
            </template>

            <el-empty v-if="!recognitionDone && !recognizing" description="上传图片后点击「开始识别」" />

            <div v-loading="recognizing" v-else>
              <!-- 图片描述 -->
              <div class="result-block">
                <h4>📝 图片描述</h4>
                <p class="description">{{ result.description }}</p>
              </div>

              <!-- 识别标签 -->
              <div class="result-block">
                <h4>🏷️ 识别标签</h4>
                <el-space wrap>
                  <el-tag v-for="tag in result.tags" :key="tag" :type="tag.type" effect="dark" class="tag-item">
                    {{ tag.name }}
                  </el-tag>
                </el-space>
              </div>

              <!-- 场景识别 -->
              <div class="result-block">
                <h4>🎯 场景识别</h4>
                <el-table :data="result.scenes" size="small" border>
                  <el-table-column prop="name" label="场景" />
                  <el-table-column prop="confidence" label="置信度" width="120">
                    <template #default="{ row }">
                      <el-progress :percentage="row.confidence" :color="getProgressColor(row.confidence)" :stroke-width="12" />
                    </template>
                  </el-table-column>
                </el-table>
              </div>

              <!-- 操作建议 -->
              <div class="result-block">
                <h4>💡 操作建议</h4>
                <ul class="suggestions">
                  <li v-for="(s, i) in result.suggestions" :key="i">{{ s }}</li>
                </ul>
              </div>
            </div>
          </el-card>
        </el-col>
      </el-row>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import { ElMessage } from 'element-plus'
import { UploadFilled, Aim, CopyDocument } from '@element-plus/icons-vue'

const previewUrl = ref('')
const recognizing = ref(false)
const recognitionDone = ref(false)
const fileInfo = reactive({ name: '', size: '' })

const result = reactive({
  description: '',
  tags: [] as { name: string; type: string }[],
  scenes: [] as { name: string; confidence: number }[],
  suggestions: [] as string[]
})

// Mock 识别结果
const mockResults = [
  {
    description: '图片展示了一张春季促销海报，包含花卉图案和折扣信息，整体色调为暖色系，适合社交媒体推广使用。',
    tags: [
      { name: '海报', type: 'primary' },
      { name: '促销', type: 'success' },
      { name: '春季', type: 'warning' },
      { name: '花卉', type: '' },
      { name: '暖色系', type: 'info' },
      { name: '社交媒体', type: 'success' }
    ],
    scenes: [
      { name: '营销推广', confidence: 92 },
      { name: '节日活动', confidence: 78 },
      { name: '产品展示', confidence: 65 }
    ],
    suggestions: [
      '建议添加品牌 Logo 水印以提升品牌辨识度',
      '可以考虑添加二维码引流至线上商城',
      '文字部分可适当增大，提升移动端阅读体验'
    ]
  }
]

function handleFileChange(file: any) {
  const raw = file.raw
  if (!raw) return
  if (raw.size > 10 * 1024 * 1024) {
    ElMessage.error('文件大小不能超过 10MB')
    return
  }
  previewUrl.value = URL.createObjectURL(raw)
  fileInfo.name = raw.name
  fileInfo.size = (raw.size / 1024).toFixed(1) + ' KB'
  recognitionDone.value = false
  ElMessage.success('图片已加载')
}

async function handleRecognize() {
  if (!previewUrl.value) return ElMessage.warning('请先上传图片')
  recognizing.value = true

  // 模拟识别过程
  await new Promise(resolve => setTimeout(resolve, 2000))

  const mock = mockResults[0]
  result.description = mock.description
  result.tags = [...mock.tags]
  result.scenes = [...mock.scenes]
  result.suggestions = [...mock.suggestions]

  recognizing.value = false
  recognitionDone.value = true
  ElMessage.success('识别完成')
}

function getProgressColor(val: number): string {
  if (val >= 80) return '#67c23a'
  if (val >= 60) return '#e6a23c'
  return '#f56c6c'
}

function copyResults() {
  const text = `描述：${result.description}\n标签：${result.tags.map(t => t.name).join('、')}\n场景：${result.scenes.map(s => `${s.name}(${s.confidence}%)`).join('、')}`
  navigator.clipboard.writeText(text).then(() => {
    ElMessage.success('已复制识别结果')
  }).catch(() => {
    ElMessage.error('复制失败')
  })
}
</script>

<style scoped>
.page-container { padding: 16px; }
.page-header { display: flex; justify-content: space-between; align-items: center; }
.page-header h2 { margin: 0; font-size: 18px; color: #303133; }
.upload-area { margin-bottom: 16px; }
.preview-section { text-align: center; }
.preview-section h4 { margin: 0 0 12px; font-size: 14px; color: #303133; }
.preview-image { width: 100%; max-height: 300px; border-radius: 4px; }
.preview-info { display: flex; justify-content: space-between; font-size: 12px; color: #909399; margin-top: 8px; }
.result-header { display: flex; justify-content: space-between; align-items: center; }
.result-block { margin-bottom: 20px; }
.result-block h4 { margin: 0 0 12px; font-size: 14px; color: #303133; }
.description { line-height: 1.8; color: #606266; font-size: 14px; }
.tag-item { margin: 4px; }
.suggestions { padding-left: 20px; color: #606266; line-height: 2; }
</style>
