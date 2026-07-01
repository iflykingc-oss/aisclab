<template>
  <div class="page-container">
    <el-card>
      <template #header>
        <div class="page-header">
          <h2>模板市场</h2>
          <el-breadcrumb separator="/">
            <el-breadcrumb-item :to="{ path: '/material' }">素材管理</el-breadcrumb-item>
            <el-breadcrumb-item>模板市场</el-breadcrumb-item>
          </el-breadcrumb>
        </div>
      </template>

      <!-- 搜索与筛选 -->
      <div class="filter-bar">
        <el-input v-model="searchKeyword" placeholder="搜索模板名称" clearable style="width: 240px" @keyup.enter="handleSearch">
          <template #prefix><el-icon><Search /></el-icon></template>
        </el-input>

        <el-radio-group v-model="activeCategory" @change="handleSearch">
          <el-radio-button label="">全部</el-radio-button>
          <el-radio-button v-for="cat in categories" :key="cat" :label="cat">{{ cat }}</el-radio-button>
        </el-radio-group>

        <div class="filter-right">
          <el-switch v-model="showFavorites" active-text="仅看收藏" @change="handleSearch" />
        </div>
      </div>

      <!-- 模板卡片列表 -->
      <div v-loading="loading" class="template-grid">
        <el-card v-for="tpl in filteredTemplates" :key="tpl.id" class="template-card" shadow="hover">
          <!-- 预览图占位 -->
          <div class="template-preview" :style="{ background: tpl.previewColor }">
            <el-icon class="preview-icon"><Picture /></el-icon>
            <span class="preview-text">{{ tpl.category }}</span>
            <div class="preview-badge" v-if="tpl.isHot">HOT</div>
            <div class="preview-badge new" v-if="tpl.isNew">NEW</div>
          </div>

          <div class="template-info">
            <h4 class="template-name" :title="tpl.name">{{ tpl.name }}</h4>
            <div class="template-meta">
              <el-tag size="small">{{ tpl.category }}</el-tag>
              <span class="downloads">📥 {{ tpl.downloads }}</span>
            </div>
            <p class="template-desc">{{ tpl.description }}</p>
          </div>

          <div class="template-actions">
            <el-button type="primary" size="small" @click="handleUse(tpl)">使用</el-button>
            <el-button size="small" @click="handlePreview(tpl)">预览</el-button>
            <el-button
              :type="tpl.favorited ? 'warning' : ''"
              link
              size="small"
              @click="toggleFavorite(tpl)"
            >
              <el-icon><Star v-if="!tpl.favorited" /><StarFilled v-else /></el-icon>
              {{ tpl.favorited ? '已收藏' : '收藏' }}
            </el-button>
          </div>
        </el-card>
      </div>

      <el-empty v-if="filteredTemplates.length === 0" description="暂无匹配的模板" />

      <!-- 统计 -->
      <div class="template-stats">
        <span>共 {{ filteredTemplates.length }} 个模板</span>
        <span>已收藏 {{ favoritesCount }} 个</span>
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { ElMessage } from 'element-plus'
import { Search, Picture, Star, StarFilled } from '@element-plus/icons-vue'

interface Template {
  id: string
  name: string
  category: string
  description: string
  downloads: number
  favorited: boolean
  isHot: boolean
  isNew: boolean
  previewColor: string
}

const searchKeyword = ref('')
const activeCategory = ref('')
const showFavorites = ref(false)
const loading = ref(false)

const categories = ['海报', '文案', '视频', 'H5', '小程序']

const previewColors = ['#a8d8ea', '#aa96da', '#fcbad3', '#ffffd2', '#b5eaea', '#f6c6ea', '#d4a5a5', '#a3d9b1']

const templates = ref<Template[]>([
  { id: 't1', name: '春节促销模板', category: '海报', description: '适用于春节期间的促销活动海报，红色主题', downloads: 1280, favorited: true, isHot: true, isNew: false, previewColor: '#f6c6ea' },
  { id: 't2', name: '新品发布推文', category: '文案', description: '新品上市社交媒体推广文案模板', downloads: 856, favorited: false, isHot: true, isNew: true, previewColor: '#a8d8ea' },
  { id: 't3', name: '产品演示视频', category: '视频', description: '产品介绍短视频剪辑模板，包含转场效果', downloads: 634, favorited: false, isHot: false, isNew: true, previewColor: '#aa96da' },
  { id: 't4', name: '会员日H5页面', category: 'H5', description: '会员日专属活动H5页面模板', downloads: 423, favorited: true, isHot: false, isNew: false, previewColor: '#ffffd2' },
  { id: 't5', name: '小程序商城模板', category: '小程序', description: '电商小程序首页模板，支持自定义配置', downloads: 967, favorited: false, isHot: true, isNew: false, previewColor: '#b5eaea' },
  { id: 't6', name: '夏日清凉海报', category: '海报', description: '夏季促销海报模板，清新蓝色风格', downloads: 312, favorited: false, isHot: false, isNew: true, previewColor: '#a3d9b1' },
  { id: 't7', name: '节日祝福文案', category: '文案', description: '适用于各大节日的祝福营销文案', downloads: 578, favorited: false, isHot: false, isNew: false, previewColor: '#fcbad3' },
  { id: 't8', name: '品牌故事视频', category: '视频', description: '企业品牌故事宣传视频模板', downloads: 445, favorited: true, isHot: false, isNew: false, previewColor: '#d4a5a5' }
])

const favoritesCount = computed(() => templates.value.filter(t => t.favorited).length)

const filteredTemplates = computed(() => {
  return templates.value.filter(t => {
    const matchKeyword = !searchKeyword.value || t.name.includes(searchKeyword.value) || t.description.includes(searchKeyword.value)
    const matchCategory = !activeCategory.value || t.category === activeCategory.value
    const matchFavorite = !showFavorites.value || t.favorited
    return matchKeyword && matchCategory && matchFavorite
  })
})

function handleSearch() { /* computed 自动过滤 */ }

function handleUse(tpl: Template) {
  ElMessage.success(`已将「${tpl.name}」添加到我的素材`)
}

function handlePreview(tpl: Template) {
  ElMessage.info(`预览「${tpl.name}」（演示模式）`)
}

function toggleFavorite(tpl: Template) {
  tpl.favorited = !tpl.favorited
  ElMessage.success(tpl.favorited ? `已收藏「${tpl.name}」` : `已取消收藏「${tpl.name}」`)
}
</script>

<style scoped>
.page-container { padding: 16px; }
.page-header { display: flex; justify-content: space-between; align-items: center; }
.page-header h2 { margin: 0; font-size: 18px; color: #303133; }
.filter-bar { display: flex; align-items: center; gap: 16px; flex-wrap: wrap; margin-bottom: 20px; }
.filter-right { margin-left: auto; }
.template-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 16px; min-height: 200px; }
.template-card { cursor: pointer; transition: transform 0.2s; }
.template-card:hover { transform: translateY(-4px); }
.template-preview { height: 160px; display: flex; flex-direction: column; align-items: center; justify-content: center; border-radius: 4px; position: relative; }
.preview-icon { font-size: 48px; color: rgba(255,255,255,0.8); }
.preview-text { color: rgba(255,255,255,0.7); font-size: 12px; margin-top: 8px; }
.preview-badge { position: absolute; top: 8px; right: 8px; background: #f56c6c; color: #fff; font-size: 11px; padding: 2px 8px; border-radius: 10px; font-weight: 600; }
.preview-badge.new { background: #67c23a; }
.template-info { padding: 12px 0; }
.template-name { margin: 0 0 8px; font-size: 14px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.template-meta { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; }
.downloads { font-size: 12px; color: #909399; }
.template-desc { margin: 0; font-size: 12px; color: #909399; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.template-actions { display: flex; gap: 8px; padding-top: 8px; border-top: 1px solid #f0f0f0; }
.template-stats { display: flex; justify-content: space-between; margin-top: 16px; font-size: 13px; color: #909399; }
</style>
