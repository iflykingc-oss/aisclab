<script setup lang="ts">
import { ref, computed, onBeforeUnmount } from "vue"
import { ElMessage } from "element-plus"
import { Upload, Picture, Refresh } from "@element-plus/icons-vue"
import ImageEditor from "@/components/ai-toolbox/ImageEditor.vue"
import TaskProgress from "@/components/ai-toolbox/TaskProgress.vue"
import { useAiToolboxStoreHook } from "@/stores/ai-toolbox"

defineOptions({ name: "AiRemoveBg" })

const store = useAiToolboxStoreHook()

const imageUrl = ref("")
const resultUrl = ref("")
const bgColor = ref("")
const customBgColor = ref("#ffffff")
const useCustomBg = ref(false)
const uploading = ref(false)
const fileInputRef = ref<HTMLInputElement | null>(null)

const bgOptions = [
  { label: "透明", value: "", color: "repeating-conic-gradient(#ccc 0% 25%, #fff 0% 50%)" },
  { label: "白色", value: "#ffffff", color: "#ffffff" },
  { label: "黑色", value: "#000000", color: "#000000" },
  { label: "红色", value: "#ff4d4f", color: "#ff4d4f" },
  { label: "蓝色", value: "#1890ff", color: "#1890ff" },
  { label: "绿色", value: "#52c41a", color: "#52c41a" },
  { label: "自定义", value: "custom", color: "" }
]

const selectedBg = ref("")
const currentTask = computed(() => store.currentTask)
const isProcessing = computed(() => store.loading || currentTask.value?.status === "processing")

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
    // Create preview URL
    imageUrl.value = URL.createObjectURL(file)
    resultUrl.value = ""
    // In production, upload to CloudBase storage first
    // For now, use the preview URL as the source
    ElMessage.success("图片已加载，点击「开始抠图」处理")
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

function selectBg(value: string) {
  if (value === "custom") {
    useCustomBg.value = true
    bgColor.value = customBgColor.value
  } else {
    useCustomBg.value = false
    bgColor.value = value
  }
  selectedBg.value = value
}

function handleCustomColorChange(color: string) {
  bgColor.value = color
}

async function startRemoveBg() {
  if (!imageUrl.value) {
    ElMessage.warning("请先上传图片")
    return
  }

  try {
    const bg = useCustomBg.value ? customBgColor.value : selectedBg.value
    const task = await store.fetchRemoveBg(imageUrl.value, bg || undefined)
    if (task?.output?.resultUrl) {
      resultUrl.value = task.output.resultUrl
      ElMessage.success("抠图完成")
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
  a.download = "removed-bg.png"
  a.click()
}

function resetAll() {
  imageUrl.value = ""
  resultUrl.value = ""
  bgColor.value = ""
  selectedBg.value = ""
  useCustomBg.value = false
  store.currentTask = null
}

onBeforeUnmount(() => {
  store.stopAllPolling()
})
</script>

<template>
  <div class="remove-bg-page">
    <div class="page-header">
      <h2>AI 智能抠图</h2>
      <p>上传图片，一键去除背景，支持自定义背景替换</p>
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

        <!-- Task Progress -->
        <TaskProgress
          v-if="currentTask && currentTask.status !== 'completed'"
          :status="currentTask.status"
          :error="currentTask.error"
          :retry-count="currentTask.retryCount"
          task-type="remove_bg"
          class="mt-4"
        />
      </div>

      <!-- Controls -->
      <div v-if="imageUrl" class="controls-panel">
        <div class="control-section">
          <h4>背景设置</h4>
          <div class="bg-options">
            <div
              v-for="opt in bgOptions"
              :key="opt.value"
              class="bg-option"
              :class="{ active: selectedBg === opt.value }"
              @click="selectBg(opt.value)"
            >
              <div
                class="bg-preview"
                :style="{
                  background: opt.value === 'custom' ? customBgColor : opt.color
                }"
              />
              <span>{{ opt.label }}</span>
            </div>
          </div>

          <div v-if="useCustomBg" class="custom-color mt-3">
            <el-color-picker v-model="customBgColor" @change="handleCustomColorChange" />
            <span class="ml-2 text-sm">自定义颜色</span>
          </div>
        </div>

        <div class="control-actions">
          <el-button type="primary" :loading="isProcessing" @click="startRemoveBg">
            {{ isProcessing ? "处理中..." : "开始抠图" }}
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
                task-type="remove_bg"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.remove-bg-page {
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

.control-section h4 {
  margin: 0 0 12px;
  font-size: 14px;
  font-weight: 600;
}

.bg-options {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
}

.bg-option {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 8px;
  border-radius: 8px;
  cursor: pointer;
  border: 2px solid transparent;
  transition: all 0.2s;
}

.bg-option:hover {
  background: var(--el-fill-color-light);
}

.bg-option.active {
  border-color: var(--el-color-primary);
  background: var(--el-color-primary-light-9);
}

.bg-preview {
  width: 36px;
  height: 36px;
  border-radius: 8px;
  border: 1px solid var(--el-border-color-lighter);
}

.bg-option span {
  font-size: 11px;
  color: var(--el-text-color-secondary);
}

.custom-color {
  display: flex;
  align-items: center;
}

.control-actions {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.control-actions .el-button {
  width: 100%;
}

.recent-tasks h4 {
  margin: 0 0 12px;
  font-size: 14px;
  font-weight: 600;
}

.task-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.mt-3 { margin-top: 12px; }
.mt-4 { margin-top: 16px; }
.ml-2 { margin-left: 8px; }
.mr-1 { margin-right: 4px; }
.text-sm { font-size: 13px; }
</style>
