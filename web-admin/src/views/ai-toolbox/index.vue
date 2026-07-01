<script setup lang="ts">
import { useRouter } from "vue-router"
import { Picture, MagicStick, Document, VideoPlay } from "@element-plus/icons-vue"

defineOptions({ name: "AiToolboxIndex" })

const router = useRouter()

interface ToolCard {
  title: string
  desc: string
  icon: any
  route: string
  color: string
  gradient: string
}

const tools: ToolCard[] = [
  {
    title: "智能抠图",
    desc: "一键去除图片背景，支持自定义背景替换，AI 精准识别主体",
    icon: Picture,
    route: "/ai-toolbox/remove-bg",
    color: "#409eff",
    gradient: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)"
  },
  {
    title: "高清放大",
    desc: "图片无损放大 2x/4x，模糊图片智能修复，超分辨率技术",
    icon: VideoPlay,
    route: "/ai-toolbox/upscale",
    color: "#67c23a",
    gradient: "linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)"
  },
  {
    title: "提示词库",
    desc: "管理 AI 提示词模板，支持收藏、分享、团队协作",
    icon: Document,
    route: "/ai-toolbox/prompt-library",
    color: "#e6a23c",
    gradient: "linear-gradient(135deg, #f093fb 0%, #f5576c 100%)"
  }
]

function goTo(tool: ToolCard) {
  router.push(tool.route)
}
</script>

<template>
  <div class="ai-toolbox-page">
    <div class="page-header">
      <h2>AI 工具箱</h2>
      <p class="subtitle">一站式 AI 图像处理与提示词管理工具</p>
    </div>

    <div class="tool-grid">
      <div
        v-for="tool in tools"
        :key="tool.route"
        class="tool-card"
        @click="goTo(tool)"
      >
        <div class="card-icon" :style="{ background: tool.gradient }">
          <el-icon :size="32" color="#fff">
            <component :is="tool.icon" />
          </el-icon>
        </div>
        <div class="card-content">
          <h3>{{ tool.title }}</h3>
          <p>{{ tool.desc }}</p>
        </div>
        <div class="card-arrow">→</div>
      </div>
    </div>

    <div class="feature-section">
      <h3>功能亮点</h3>
      <div class="feature-list">
        <div class="feature-item">
          <el-icon :size="20" color="#409eff"><MagicStick /></el-icon>
          <div>
            <strong>AI 驱动</strong>
            <p>基于阿里云视觉智能 API，精准高效</p>
          </div>
        </div>
        <div class="feature-item">
          <el-icon :size="20" color="#67c23a"><VideoPlay /></el-icon>
          <div>
            <strong>异步处理</strong>
            <p>任务队列管理，失败自动重试</p>
          </div>
        </div>
        <div class="feature-item">
          <el-icon :size="20" color="#e6a23c"><Document /></el-icon>
          <div>
            <strong>团队协作</strong>
            <p>提示词共享，一键应用到工作流</p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.ai-toolbox-page {
  padding: 24px;
  max-width: 1200px;
  margin: 0 auto;
}

.page-header {
  margin-bottom: 32px;
}

.page-header h2 {
  margin: 0 0 8px;
  font-size: 24px;
  font-weight: 600;
  color: var(--el-text-color-primary);
}

.subtitle {
  margin: 0;
  font-size: 14px;
  color: var(--el-text-color-secondary);
}

.tool-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 20px;
  margin-bottom: 40px;
}

.tool-card {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 24px;
  border-radius: 12px;
  background: var(--el-bg-color);
  border: 1px solid var(--el-border-color-lighter);
  cursor: pointer;
  transition: all 0.3s;
}

.tool-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.08);
  border-color: var(--el-color-primary-light-7);
}

.card-icon {
  flex-shrink: 0;
  width: 64px;
  height: 64px;
  border-radius: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.card-content {
  flex: 1;
  min-width: 0;
}

.card-content h3 {
  margin: 0 0 6px;
  font-size: 16px;
  font-weight: 600;
  color: var(--el-text-color-primary);
}

.card-content p {
  margin: 0;
  font-size: 13px;
  color: var(--el-text-color-secondary);
  line-height: 1.5;
}

.card-arrow {
  flex-shrink: 0;
  font-size: 20px;
  color: var(--el-text-color-placeholder);
  transition: transform 0.3s;
}

.tool-card:hover .card-arrow {
  transform: translateX(4px);
  color: var(--el-color-primary);
}

.feature-section {
  padding: 24px;
  border-radius: 12px;
  background: var(--el-fill-color-lighter);
}

.feature-section h3 {
  margin: 0 0 20px;
  font-size: 18px;
  font-weight: 600;
  color: var(--el-text-color-primary);
}

.feature-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 20px;
}

.feature-item {
  display: flex;
  gap: 12px;
  align-items: flex-start;
}

.feature-item strong {
  display: block;
  margin-bottom: 4px;
  font-size: 14px;
  color: var(--el-text-color-primary);
}

.feature-item p {
  margin: 0;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
</style>
