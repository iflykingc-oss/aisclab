<script setup lang="ts">
import { ref, computed, onBeforeUnmount } from "vue"
import { ElMessage } from "element-plus"
import { Upload, Refresh, ZoomIn } from "@element-plus/icons-vue"
import ImageEditor from "@/components/ai-toolbox/ImageEditor.vue"
import TaskProgress from "@/components/ai-toolbox/TaskProgress.vue"
import { useAiToolboxStoreHook } from "@/stores/ai-toolbox"

defineOptions({ name: "AiUpscale" })

const store = useAiToolboxStoreHook()

const imageUrl = ref("")
const resultUrl = ref("")
const scale = ref<2 | 4>(2)
const uploading = ref(false)
const fileInputRef = ref<HTMLInputElement | null>(null)

const currentTask = computed(() => store.currentTask)
const isProcessing = computed(() => store.loading || currentTask.value?.status === "processing")

const scaleOptions = [
  { value: 2 as const, label: "2x 放大", desc: "适合小幅放大，处理速度快" },
  { value: 4 as const, label: "4x 放大", desc: "适合大幅放大，细节更清晰" }
]

function handleFileChange(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  if (!file.type.startsWith("image/")) {
    ElMessage.warning("请选择图片文件")
    return
  }
  uploadAndPreview(file)
}

async function uploadAndPreview(file: File) {
  uploading.value = true
  try {
    imageUrl.value = URL.createObjectURL(file)
    resultUrl.value = ""
    ElMessage.success("图片已加载，选择放大倍数后点击「开始处理」")
  } finally {
    uploading.value = false
  }
}

function handleDrop(e: DragEvent) {
  e.preventDefault()
  const file = e.dataTransfer?.files[0]
  if (file && file.type.startsWith("image/")) {
    uploadAndPreview(file)
  }
}

function handleDragOver(e: DragEvent) {
  e.preventDefault()
}

async function startUpscale() {
  if (!imageUrl.value) {
    ElMessage.warning("请先上传图片")
    return
  }

  try {
    const task = await store.fetchUpscale(imageUrl.value, scale.value)
    if (task?.output?.resultUrl) {
      resultUrl.value = task.output.resultUrl
      ElMessage.success("放大处理完成")
    } else if (task) {
      ElMessage.info("任务已提交，处理中...")
    }
  } catch (e: any) {
    ElMessage.error(e?.message || "处理失败")
  }
}

function handleDownload(url: string) {
  const a = document.createElement("a")
  a.href = url
  a.download = `upscaled_${scale.value}x.png`
  a.click()
}

function resetAll() {
  imageUrl.value = ""
  resultUrl.value = ""
  store.currentTask = null
}

onBeforeUnmount(() => {
  store.stopAllPolling()
})
</script>

<template>
  <div class="upscale-page">
    <div class="page-header">
      <h2>AI 高清放大</h2>
      <p>图片无损放大，模糊/低清图片智能修复</p>
    </div>

    <div class="main-content">
      <!-- Upload Area -->
      <div v-if="!imageUrl" class="upload-area" @drop="handleDrop" @dragover="handleDragOver">
        <input
          ref="fileInputRef"
          type="file"
          accept="image/*"
          style="display: none"
          @change="handleFileChange"
        />
        <div class="upload-content" @click="fileInputRef?.click()">
          <el-icon :size="48" color="#c0c4cc"><Upload /></el-icon>
          <h3>拖拽图片到此处，或点击上传</h3>
          <p>支持 JPG、PNG、WebP 格式，最大 10MB</p>
        </div>
      </div>

      <!-- Editor Area -->
      <div v-else class="editor-area">
        <ImageEditor
          :original-url="imageUrl"
          :result-url="resultUrl"
          :loading="isProcessing"
          :show-comparison="!!resultUrl"
          @download="handleDownload"
        />

        <TaskProgress
          v-if="currentTask && currentTask.status !== 'completed'"
          :status="currentTask.status"
          :error="currentTask.error"
          :retry-count="currentTask.retryCount"
          task-type="upscale"
          class="mt-4"
        />
      </div>

      <!-- Controls -->
      <div v-if="imageUrl" class="controls-panel">
        <div class="control-section">
          <h4>放大倍数</h4>
          <div class="scale-options">
            <div
              v-for="opt in scaleOptions"
              :key="opt.value"
              class="scale-option"
              :class="{ active: scale === opt.value }"
              @click="scale = opt.value"
            >
              <el-icon :size="24" :color="scale === opt.value ? '#409eff' : '#909399'">
                <ZoomIn />
              </el-icon>
              <div>
                <strong>{{ opt.label }}</strong>
                <p>{{ opt.desc }}</p>
              </div>
            </div>
          </div>
        </div>

        <div class="control-info">
          <h4>处理说明</h4>
          <ul>
            <li>AI 超分辨率技术，智能补充细节</li>
            <li>处理时间取决于图片大小和放大倍数</li>
            <li>失败自动重试，最多 3 次</li>
          </ul>
        </div>

        <div class="control-actions">
          <el-button type="primary" :loading="isProcessing" @click="startUpscale">
            {{ isProcessing ? "处理中..." : "开始处理" }}
          </el-button>
          <el-button @click="resetAll">
            <el-icon class="mr-1"><Refresh /></el-icon>
            重新上传
          </el-button>
        </div>

        <!-- Recent Tasks -->
        <div v-if="store.tasks.length > 0" class="recent-tasks">
          <h4>处理记录</h4>
          <div class="task-list">
            <div
              v-for="task in store.tasks.slice(0, 5)"
              :key="task._id"
              class="task-item"
            >
              <TaskProgress
                :status="task.status"
                :error="task.error"
                :retry-count="task.retryCount"
                task-type="upscale"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.upscale-page {
  padding: 24px;
  max-width: 1400px;
  margin: 0 auto;
}

.page-header {
  margin-bottom: 24px;
}

.page-header h2 {
  margin: 0 0 8px;
  font-size: 24px;
  font-weight: 600;
}

.page-header p {
  margin: 0;
  color: var(--el-text-color-secondary);
  font-size: 14px;
}

.main-content {
  display: grid;
  grid-template-columns: 1fr 320px;
  gap: 24px;
}

@media (max-width: 1024px) {
  .main-content {
    grid-template-columns: 1fr;
  }
}

.upload-area {
  border: 2px dashed var(--el-border-color);
  border-radius: 12px;
  min-height: 400px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: border-color 0.3s;
}

.upload-area:hover {
  border-color: var(--el-color-primary);
}

.upload-content {
  text-align: center;
  padding: 40px;
}

.upload-content h3 {
  margin: 16px 0 8px;
  font-size: 16px;
  color: var(--el-text-color-primary);
}

.upload-content p {
  margin: 0;
  font-size: 13px;
  color: var(--el-text-color-secondary);
}

.controls-panel {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.control-section h4,
.control-info h4,
.recent-tasks h4 {
  margin: 0 0 12px;
  font-size: 14px;
  font-weight: 600;
}

.scale-options {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.scale-option {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  border-radius: 8px;
  cursor: pointer;
  border: 2px solid transparent;
  background: var(--el-fill-color-lighter);
  transition: all 0.2s;
}

.scale-option:hover {
  background: var(--el-fill-color-light);
}

.scale-option.active {
  border-color: var(--el-color-primary);
  background: var(--el-color-primary-light-9);
}

.scale-option strong {
  display: block;
  font-size: 14px;
  color: var(--el-text-color-primary);
}

.scale-option p {
  margin: 4px 0 0;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.control-info ul {
  margin: 0;
  padding-left: 16px;
  font-size: 13px;
  color: var(--el-text-color-secondary);
  line-height: 1.8;
}

.control-actions {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.control-actions .el-button {
  width: 100%;
}

.task-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.mt-4 { margin-top: 16px; }
.mr-1 { margin-right: 4px; }
</style>
