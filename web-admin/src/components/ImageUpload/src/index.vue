<script setup lang="ts">
/**
 * ImageUpload - 集成压缩、预览、进度条、拖拽上传的图片上传组件
 *
 * Props:
 *   - modelValue: 图片URL或URL数组
 *   - multiple: 是否支持多图上传（默认false）
 *   - limit: 最大上传数量（默认5）
 *   - maxSize: 最大文件大小MB（默认5）
 *   - accept: 接受的文件类型（默认"image/*"）
 *   - compress: 是否压缩图片（默认true）
 *   - compressQuality: 压缩质量0-1（默认0.8）
 *   - maxWidth: 压缩最大宽度（默认1920）
 *   - maxHeight: 压缩最大高度（默认1080）
 *   - disabled: 是否禁用（默认false）
 *   - drag: 是否支持拖拽（默认true）
 *   - showProgress: 是否显示上传进度（默认true）
 *
 * Events:
 *   - update:modelValue: 值更新
 *   - change: 值更新（同update:modelValue）
 *   - upload-success: 上传成功
 *   - upload-error: 上传失败
 *   - exceed: 超出数量限制
 *   - preview: 预览图片
 */

defineOptions({ name: "ImageUpload" });

import { ref, computed, watch } from "vue";
import { ElMessage } from "element-plus";
import { Plus, ZoomIn, Delete, Upload } from "@element-plus/icons-vue";

export interface ImageUploadProps {
  modelValue?: string | string[];
  multiple?: boolean;
  limit?: number;
  maxSize?: number;
  accept?: string;
  compress?: boolean;
  compressQuality?: number;
  maxWidth?: number;
  maxHeight?: number;
  disabled?: boolean;
  drag?: boolean;
  showProgress?: boolean;
}

const props = withDefaults(defineProps<ImageUploadProps>(), {
  multiple: false,
  limit: 5,
  maxSize: 5,
  accept: "image/*",
  compress: true,
  compressQuality: 0.8,
  maxWidth: 1920,
  maxHeight: 1080,
  disabled: false,
  drag: true,
  showProgress: true
});

const emit = defineEmits<{
  (e: "update:modelValue", value: string | string[]): void;
  (e: "change", value: string | string[]): void;
  (e: "upload-success", url: string, file: File): void;
  (e: "upload-error", error: any, file: File): void;
  (e: "exceed", files: File[], fileList: string[]): void;
  (e: "preview", url: string): void;
}>();

// ── State ──

const fileList = ref<string[]>([]);
const uploading = ref(false);
const uploadProgress = ref(0);
const previewVisible = ref(false);
const previewUrl = ref("");
const dragOver = ref(false);
const inputId = `image-upload-${Math.random().toString(36).slice(2, 9)}`;

// ── Computed ──

const canAddMore = computed(() => {
  if (props.disabled) return false;
  return props.multiple ? fileList.value.length < props.limit : fileList.value.length < 1;
});

const displayFileList = computed(() => {
  return fileList.value;
});

// ── Watch modelValue ──

watch(
  () => props.modelValue,
  val => {
    if (Array.isArray(val)) {
      fileList.value = [...val];
    } else if (val) {
      fileList.value = [val];
    } else {
      fileList.value = [];
    }
  },
  { immediate: true }
);

// ── Methods ──

function triggerSelect() {
  if (!canAddMore.value) return;
  const input = document.getElementById(inputId) as HTMLInputElement;
  input?.click();
}

async function handleFileChange(event: Event) {
  const input = event.target as HTMLInputElement;
  const files = input.files;
  if (!files || files.length === 0) return;

  const remaining = props.limit - fileList.value.length;
  if (files.length > remaining) {
    emit("exceed", Array.from(files), fileList.value);
    ElMessage.warning(`最多还能上传 ${remaining} 张图片`);
    input.value = "";
    return;
  }

  for (const file of Array.from(files)) {
    await processFile(file);
  }

  input.value = "";
}

async function processFile(file: File) {
  // 文件类型检查
  if (!file.type.startsWith("image/")) {
    ElMessage.error("只能上传图片文件");
    return;
  }

  // 文件大小检查
  if (file.size > props.maxSize * 1024 * 1024) {
    ElMessage.error(`图片大小不能超过 ${props.maxSize}MB`);
    return;
  }

  uploading.value = true;
  uploadProgress.value = 0;

  try {
    let targetFile = file;

    // 压缩图片
    if (props.compress) {
      targetFile = await compressImage(file);
    }

    // 模拟上传进度
    if (props.showProgress) {
      await simulateProgress();
    }

    // 转为 base64 预览URL（实际项目中应调用上传API）
    const url = await readFileAsDataURL(targetFile);

    fileList.value.push(url);
    updateModelValue();

    emit("upload-success", url, file);
    ElMessage.success("上传成功");
  } catch (err: any) {
    emit("upload-error", err, file);
    ElMessage.error("上传失败: " + (err?.message || "未知错误"));
  } finally {
    uploading.value = false;
    uploadProgress.value = 0;
  }
}

function compressImage(file: File): Promise<File> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        let { width, height } = img;

        if (width > props.maxWidth || height > props.maxHeight) {
          const ratio = Math.min(props.maxWidth / width, props.maxHeight / height);
          width *= ratio;
          height *= ratio;
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(file);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob(
          (blob) => {
            if (blob) {
              resolve(new File([blob], file.name, { type: file.type }));
            } else {
              resolve(file);
            }
          },
          file.type,
          props.compressQuality
        );
      };
      img.onerror = () => resolve(file);
      img.src = e.target?.result as string;
    };
    reader.onerror = () => resolve(file);
    reader.readAsDataURL(file);
  });
}

function simulateProgress(): Promise<void> {
  return new Promise(resolve => {
    let progress = 0;
    const interval = setInterval(() => {
      progress += Math.random() * 30;
      if (progress >= 100) {
        uploadProgress.value = 100;
        clearInterval(interval);
        resolve();
      } else {
        uploadProgress.value = Math.min(progress, 99);
      }
    }, 200);
  });
}

function readFileAsDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target?.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function handleRemove(index: number) {
  fileList.value.splice(index, 1);
  updateModelValue();
}

function handlePreview(url: string) {
  previewUrl.value = url;
  previewVisible.value = true;
  emit("preview", url);
}

function updateModelValue() {
  const value = props.multiple ? [...fileList.value] : (fileList.value[0] || "");
  emit("update:modelValue", value);
  emit("change", value);
}

// ── Drag handlers ──

function handleDragOver(e: DragEvent) {
  e.preventDefault();
  dragOver.value = true;
}

function handleDragLeave() {
  dragOver.value = false;
}

async function handleDrop(e: DragEvent) {
  e.preventDefault();
  dragOver.value = false;

  if (props.disabled || !canAddMore.value) return;

  const files = e.dataTransfer?.files;
  if (!files || files.length === 0) return;

  const remaining = props.limit - fileList.value.length;
  const toProcess = Array.from(files).slice(0, remaining);

  for (const file of toProcess) {
    if (file.type.startsWith("image/")) {
      await processFile(file);
    }
  }
}
</script>

<template>
  <div class="image-upload" :class="{ 'is-disabled': disabled, 'is-dragover': dragOver }">
    <!-- 已上传图片列表 -->
    <div class="image-upload-list">
      <div
        v-for="(url, index) in displayFileList"
        :key="index"
        class="image-upload-item"
      >
        <img :src="url" class="image-upload-preview" />
        <div class="image-upload-actions">
          <el-icon class="action-icon" @click="handlePreview(url)"><ZoomIn /></el-icon>
          <el-icon v-if="!disabled" class="action-icon action-delete" @click="handleRemove(index)"><Delete /></el-icon>
        </div>
      </div>

      <!-- 上传区域 -->
      <div
        v-if="canAddMore"
        class="image-upload-trigger"
        :class="{ 'is-drag': drag }"
        @click="triggerSelect"
        @dragover="handleDragOver"
        @dragleave="handleDragLeave"
        @drop="handleDrop"
      >
        <el-icon v-if="!uploading" class="upload-icon"><Plus /></el-icon>
        <div v-if="!uploading" class="upload-text">上传图片</div>
        <el-progress
          v-if="uploading && showProgress"
          :percentage="uploadProgress"
          :stroke-width="4"
          :show-text="false"
          class="upload-progress"
        />
      </div>
    </div>

    <!-- 隐藏的文件输入 -->
    <input
      :id="inputId"
      type="file"
      :accept="accept"
      :multiple="multiple"
      style="display: none"
      @change="handleFileChange"
    />

    <!-- 图片预览 -->
    <el-dialog v-model="previewVisible" title="图片预览" width="60%" destroy-on-close>
      <img :src="previewUrl" style="width: 100%; height: auto" />
    </el-dialog>
  </div>
</template>

<style scoped>
.image-upload {
  display: inline-block;
}

.image-upload.is-disabled {
  opacity: 0.6;
  pointer-events: none;
}

.image-upload-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.image-upload-item {
  position: relative;
  width: 120px;
  height: 120px;
  border-radius: 6px;
  overflow: hidden;
  border: 1px solid #dcdfe6;
}

.image-upload-preview {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.image-upload-actions {
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  opacity: 0;
  transition: opacity 0.2s;
}

.image-upload-item:hover .image-upload-actions {
  opacity: 1;
}

.action-icon {
  color: #fff;
  font-size: 20px;
  cursor: pointer;
  transition: transform 0.15s;
}

.action-icon:hover {
  transform: scale(1.2);
}

.action-delete:hover {
  color: #f56c6c;
}

.image-upload-trigger {
  width: 120px;
  height: 120px;
  border: 1px dashed #dcdfe6;
  border-radius: 6px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: border-color 0.2s, background 0.2s;
}

.image-upload-trigger:hover,
.image-upload.is-dragover .image-upload-trigger {
  border-color: #409eff;
  background: #ecf5ff;
}

.upload-icon {
  font-size: 28px;
  color: #8c939d;
}

.upload-text {
  font-size: 12px;
  color: #8c939d;
  margin-top: 4px;
}

.upload-progress {
  width: 80%;
  margin-top: 8px;
}
</style>
