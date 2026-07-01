<script setup lang="ts">
import { ref } from "vue";
import { useRouter } from "vue-router";
import { ElMessage } from "element-plus";
import { Camera, Upload } from "@element-plus/icons-vue";
import { usePendingUploadStoreHook } from "@/stores/pending-upload";

defineOptions({ name: "QuickUploadButton" });

const router = useRouter();
const pendingStore = usePendingUploadStoreHook();
const showMenu = ref(false);

function triggerCamera() {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = "image/*";
  input.capture = "environment";
  input.onchange = (e: Event) => {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (file) {
      pendingStore.setFiles([file], "scan");
      ElMessage.success(`已选择图片: ${file.name}`);
      router.push({ path: "/material/upload", query: { from: "scan" } });
    }
    showMenu.value = false;
  };
  input.click();
}

function triggerFileUpload() {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = "image/*,video/*";
  input.multiple = true;
  input.onchange = (e: Event) => {
    const files = Array.from((e.target as HTMLInputElement).files || []);
    if (files.length) {
      pendingStore.setFiles(files, "quick");
      ElMessage.success(`已选择 ${files.length} 个文件`);
      router.push({ path: "/material/upload", query: { from: "quick" } });
    }
    showMenu.value = false;
  };
  input.click();
}

function handleClickOutside() {
  showMenu.value = false;
}
</script>

<template>
  <div class="quick-upload-wrapper" v-click-outside="handleClickOutside">
    <transition name="el-zoom-in-bottom">
      <div v-show="showMenu" class="quick-upload-menu">
        <div class="menu-item" @click="triggerCamera">
          <el-icon :size="20"><Camera /></el-icon>
          <span>拍照上传</span>
        </div>
        <div class="menu-item" @click="triggerFileUpload">
          <el-icon :size="20"><Upload /></el-icon>
          <span>选择文件</span>
        </div>
      </div>
    </transition>
    <el-button
      type="primary"
      circle
      size="large"
      class="quick-upload-btn"
      @click="showMenu = !showMenu"
    >
      <el-icon :size="22"><Camera /></el-icon>
    </el-button>
  </div>
</template>

<style scoped>
.quick-upload-wrapper {
  position: fixed;
  bottom: 32px;
  right: 32px;
  z-index: 100;
}

.quick-upload-btn {
  width: 56px;
  height: 56px;
  box-shadow: 0 4px 16px rgba(64, 158, 255, 0.4);
  transition: transform 0.2s, box-shadow 0.2s;
}

.quick-upload-btn:hover {
  transform: scale(1.1);
  box-shadow: 0 6px 20px rgba(64, 158, 255, 0.5);
}

.quick-upload-menu {
  position: absolute;
  bottom: 68px;
  right: 0;
  background: var(--el-bg-color, #fff);
  border: 1px solid var(--el-border-color-lighter, #e4e7ed);
  border-radius: 12px;
  padding: 8px 0;
  box-shadow: 0 6px 24px rgba(0, 0, 0, 0.12);
  min-width: 140px;
}

.menu-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 20px;
  cursor: pointer;
  font-size: 14px;
  color: var(--el-text-color-primary, #303133);
  transition: background 0.15s;
}

.menu-item:hover {
  background: var(--el-fill-color-light, #f5f7fa);
}

:deep(html.dark) .quick-upload-menu {
  background: var(--el-bg-color);
  border-color: var(--el-border-color-darker);
}
</style>
