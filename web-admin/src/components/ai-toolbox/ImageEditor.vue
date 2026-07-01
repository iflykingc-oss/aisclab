<script setup lang="ts">
import { ref, watch, computed } from "vue"
import { Download, ZoomIn, ZoomOut, Refresh } from "@element-plus/icons-vue"

defineOptions({ name: "ImageEditor" })

const props = defineProps<{
  originalUrl?: string
  resultUrl?: string
  loading?: boolean
  showComparison?: boolean
}>()

const emit = defineEmits<{
  download: [url: string]
  retry: []
}>()

const zoom = ref(1)
const sliderPos = ref(50)
const isDragging = ref(false)
const containerRef = ref<HTMLElement | null>(null)

const hasResult = computed(() => !!props.resultUrl)

function handleZoomIn() {
  zoom.value = Math.min(zoom.value + 0.25, 3)
}

function handleZoomOut() {
  zoom.value = Math.max(zoom.value - 0.25, 0.25)
}

function resetZoom() {
  zoom.value = 1
}

function handleSliderMove(e: MouseEvent) {
  if (!isDragging.value || !containerRef.value) return
  const rect = containerRef.value.getBoundingClientRect()
  const x = e.clientX - rect.left
  sliderPos.value = Math.max(0, Math.min(100, (x / rect.width) * 100))
}

function startDrag() {
  isDragging.value = true
}

function stopDrag() {
  isDragging.value = false
}

function handleDownload() {
  const url = props.resultUrl || props.originalUrl
  if (url) emit("download", url)
}

watch(() => props.resultUrl, () => {
  if (props.resultUrl) zoom.value = 1
})
</script>

<template>
  <div class="image-editor">
    <div class="editor-toolbar">
      <el-button-group>
        <el-button :icon="ZoomOut" size="small" @click="handleZoomOut" />
        <el-button :icon="Refresh" size="small" @click="resetZoom" />
        <el-button :icon="ZoomIn" size="small" @click="handleZoomIn" />
      </el-button-group>
      <span class="zoom-label">{{ Math.round(zoom * 100) }}%</span>
      <el-button
        v-if="hasResult"
        type="primary"
        :icon="Download"
        size="small"
        @click="handleDownload"
      >
        下载
      </el-button>
    </div>

    <div
      ref="containerRef"
      class="editor-canvas"
      @mousemove="handleSliderMove"
      @mouseup="stopDrag"
      @mouseleave="stopDrag"
    >
      <div v-if="loading" class="editor-loading">
        <el-icon class="is-loading" :size="32"><Refresh /></el-icon>
        <span>处理中...</span>
      </div>

      <div
        v-else-if="showComparison && originalUrl && resultUrl"
        class="comparison-container"
        :style="{ transform: `scale(${zoom})` }"
      >
        <div class="comparison-original" :style="{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }">
          <img :src="originalUrl" alt="原图" />
        </div>
        <div class="comparison-result">
          <img :src="resultUrl" alt="效果" />
        </div>
        <div
          class="comparison-slider"
          :style="{ left: `${sliderPos}%` }"
          @mousedown.prevent="startDrag"
        >
          <div class="slider-line" />
          <div class="slider-handle">⟷</div>
        </div>
      </div>

      <div v-else-if="resultUrl" class="single-image" :style="{ transform: `scale(${zoom})` }">
        <img :src="resultUrl" alt="结果" />
      </div>

      <div v-else-if="originalUrl" class="single-image" :style="{ transform: `scale(${zoom})` }">
        <img :src="originalUrl" alt="原图" />
      </div>

      <div v-else class="editor-empty">
        <slot name="empty">
          <el-icon :size="48" color="#c0c4cc"><Upload /></el-icon>
          <p>请上传图片</p>
        </slot>
      </div>
    </div>
  </div>
</template>

<style scoped>
.image-editor {
  display: flex;
  flex-direction: column;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 8px;
  overflow: hidden;
  background: var(--el-bg-color);
}

.editor-toolbar {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 12px;
  border-bottom: 1px solid var(--el-border-color-lighter);
  background: var(--el-fill-color-lighter);
}

.zoom-label {
  font-size: 12px;
  color: var(--el-text-color-secondary);
  min-width: 40px;
  text-align: center;
}

.editor-canvas {
  position: relative;
  min-height: 400px;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  background: repeating-conic-gradient(#f0f0f0 0% 25%, #fff 0% 50%) 50% / 20px 20px;
}

.editor-loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  color: var(--el-text-color-secondary);
}

.comparison-container {
  position: relative;
  width: 100%;
  height: 100%;
  transform-origin: center;
}

.comparison-original,
.comparison-result {
  position: absolute;
  inset: 0;
}

.comparison-original img,
.comparison-result img,
.single-image img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.comparison-slider {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 3px;
  background: var(--el-color-primary);
  cursor: ew-resize;
  transform: translateX(-50%);
  z-index: 10;
}

.slider-line {
  position: absolute;
  inset: 0;
  background: var(--el-color-primary);
}

.slider-handle {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 32px;
  height: 32px;
  background: var(--el-color-primary);
  color: #fff;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
}

.single-image {
  width: 100%;
  height: 100%;
  transform-origin: center;
}

.editor-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  color: var(--el-text-color-placeholder);
}

.editor-empty p {
  margin: 0;
  font-size: 14px;
}
</style>
