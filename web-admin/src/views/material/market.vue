<template>
  <div class="page-container">
    <el-card>
      <template #header>
        <div class="page-header">
          <h2>素材市场</h2>
          <el-breadcrumb separator="/">
            <el-breadcrumb-item :to="{ path: '/material' }">素材管理</el-breadcrumb-item>
            <el-breadcrumb-item>素材市场</el-breadcrumb-item>
          </el-breadcrumb>
        </div>
      </template>

      <!-- 搜索栏 -->
      <el-form :inline="true" :model="searchForm" class="search-bar">
        <el-form-item>
          <el-input v-model="searchForm.keyword" placeholder="搜索素材名称或标签" clearable style="width: 240px">
            <template #prefix><el-icon><Search /></el-icon></template>
          </el-input>
        </el-form-item>
        <el-form-item label="分类">
          <el-select v-model="searchForm.category" placeholder="全部分类" clearable style="width: 140px">
            <el-option label="海报" value="poster" />
            <el-option label="文案" value="copy" />
            <el-option label="视频" value="video" />
            <el-option label="排版" value="layout" />
          </el-select>
        </el-form-item>
        <el-form-item label="排序">
          <el-select v-model="searchForm.sort" style="width: 120px">
            <el-option label="最新发布" value="newest" />
            <el-option label="最多下载" value="downloads" />
            <el-option label="最多收藏" value="favorites" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">搜索</el-button>
          <el-button @click="resetSearch">重置</el-button>
        </el-form-item>
      </el-form>

      <!-- 视图切换 -->
      <div class="view-toggle">
        <el-radio-group v-model="viewMode" size="small">
          <el-radio-button value="grid">
            <el-icon><Grid /></el-icon> 瀑布流
          </el-radio-button>
          <el-radio-button value="list">
            <el-icon><List /></el-icon> 列表
          </el-radio-button>
        </el-radio-group>
        <span class="result-count">共 {{ filteredMaterials.length }} 个素材</span>
      </div>

      <!-- 瀑布流视图 -->
      <div v-loading="loading" v-if="viewMode === 'grid'" class="material-grid">
        <el-card v-for="item in filteredMaterials" :key="item.id" class="material-card" shadow="hover">
          <div class="material-thumb" :style="{ height: item.thumbHeight + 'px', background: item.color }">
            <el-icon class="thumb-icon"><Picture /></el-icon>
            <span class="thumb-type">{{ typeLabel[item.type] }}</span>
          </div>
          <div class="material-body">
            <h4 class="material-name">{{ item.name }}</h4>
            <div class="material-tags">
              <el-tag v-for="tag in item.tags" :key="tag" size="small" effect="plain" class="tag">{{ tag }}</el-tag>
            </div>
            <div class="material-stats">
              <span>📥 {{ item.downloads }}</span>
              <span>❤️ {{ item.favorites }}</span>
              <span>⭐ {{ item.rating }}</span>
            </div>
          </div>
          <div class="material-footer">
            <el-button type="primary" size="small" @click="handleDownload(item)">下载</el-button>
            <el-button size="small" @click="handleUse(item)">使用</el-button>
            <el-button link type="warning" size="small" @click="handleFavorite(item)">
              <el-icon><StarFilled /></el-icon>
            </el-button>
          </div>
        </el-card>
      </div>

      <!-- 列表视图 -->
      <el-table v-loading="loading" v-else :data="filteredMaterials" stripe>
        <el-table-column label="预览" width="100">
          <template #default="{ row }">
            <div class="list-thumb" :style="{ background: row.color }">
              <el-icon><Picture /></el-icon>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="name" label="名称" min-width="180" />
        <el-table-column prop="type" label="类型" width="80">
          <template #default="{ row }">
            <el-tag size="small">{{ typeLabel[row.type] }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="tags" label="标签" width="200">
          <template #default="{ row }">
            <el-tag v-for="tag in row.tags" :key="tag" size="small" class="tag">{{ tag }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="downloads" label="下载" width="80" align="center" />
        <el-table-column prop="favorites" label="收藏" width="80" align="center" />
        <el-table-column prop="rating" label="评分" width="80" align="center" />
        <el-table-column label="操作" width="180" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" size="small" @click="handleDownload(row)">下载</el-button>
            <el-button link type="success" size="small" @click="handleUse(row)">使用</el-button>
            <el-button link type="warning" size="small" @click="handleFavorite(row)">收藏</el-button>
          </template>
        </el-table-column>
      </el-table>

      <el-empty v-if="filteredMaterials.length === 0" description="暂无匹配的素材" />

      <!-- 分页 -->
      <el-pagination
        v-if="filteredMaterials.length > 0"
        v-model:current-page="currentPage"
        :page-size="pageSize"
        :total="filteredMaterials.length"
        layout="total, prev, pager, next"
        style="margin-top: 16px; justify-content: flex-end"
      />
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed } from 'vue'
import { ElMessage } from 'element-plus'
import { Search, Grid, List, Picture, StarFilled } from '@element-plus/icons-vue'

const loading = ref(false)
const viewMode = ref<'grid' | 'list'>('grid')
const currentPage = ref(1)
const pageSize = 12

const searchForm = reactive({ keyword: '', category: '', sort: 'newest' })

const typeLabel: Record<string, string> = { poster: '海报', copy: '文案', video: '视频', layout: '排版' }

const thumbHeights = [140, 160, 180, 150, 170, 145, 165, 155]
const bgColors = ['#e8f4f8', '#f0e6ff', '#ffe6f0', '#fff5e6', '#e6ffe6', '#ffe6e6', '#e6e6ff', '#f0f0e6']

const materials = ref([
  { id: 'm1', name: '春季促销主视觉', type: 'poster', tags: ['促销', '春季'], downloads: 1523, favorites: 342, rating: 4.8, color: bgColors[0], thumbHeight: thumbHeights[0] },
  { id: 'm2', name: '产品使用教程文案', type: 'copy', tags: ['教程', '产品'], downloads: 876, favorites: 156, rating: 4.5, color: bgColors[1], thumbHeight: thumbHeights[1] },
  { id: 'm3', name: '品牌宣传片', type: 'video', tags: ['品牌', '宣传'], downloads: 2341, favorites: 567, rating: 4.9, color: bgColors[2], thumbHeight: thumbHeights[2] },
  { id: 'm4', name: '节日营销排版', type: 'layout', tags: ['节日', '营销'], downloads: 654, favorites: 89, rating: 4.2, color: bgColors[3], thumbHeight: thumbHeights[3] },
  { id: 'm5', name: '新品首发海报', type: 'poster', tags: ['新品', '首发'], downloads: 1876, favorites: 423, rating: 4.7, color: bgColors[4], thumbHeight: thumbHeights[4] },
  { id: 'm6', name: '社交媒体文案合集', type: 'copy', tags: ['社交', '文案'], downloads: 432, favorites: 78, rating: 4.1, color: bgColors[5], thumbHeight: thumbHeights[5] },
  { id: 'm7', name: '门店活动视频', type: 'video', tags: ['门店', '活动'], downloads: 987, favorites: 234, rating: 4.6, color: bgColors[6], thumbHeight: thumbHeights[6] },
  { id: 'm8', name: '会员专属海报', type: 'poster', tags: ['会员', '专属'], downloads: 765, favorites: 123, rating: 4.3, color: bgColors[7], thumbHeight: thumbHeights[7] },
  { id: 'm9', name: '周年庆活动文案', type: 'copy', tags: ['周年庆', '活动'], downloads: 543, favorites: 98, rating: 4.4, color: bgColors[0], thumbHeight: thumbHeights[0] },
  { id: 'm10', name: '产品对比视频', type: 'video', tags: ['产品', '对比'], downloads: 1234, favorites: 287, rating: 4.7, color: bgColors[1], thumbHeight: thumbHeights[1] },
  { id: 'm11', name: '促销排版模板', type: 'layout', tags: ['促销', '排版'], downloads: 876, favorites: 165, rating: 4.5, color: bgColors[2], thumbHeight: thumbHeights[2] },
  { id: 'm12', name: '品牌故事海报', type: 'poster', tags: ['品牌', '故事'], downloads: 1432, favorites: 312, rating: 4.8, color: bgColors[3], thumbHeight: thumbHeights[3] }
])

const filteredMaterials = computed(() => {
  let result = [...materials.value]

  if (searchForm.keyword) {
    result = result.filter(m =>
      m.name.includes(searchForm.keyword) || m.tags.some(t => t.includes(searchForm.keyword))
    )
  }
  if (searchForm.category) {
    result = result.filter(m => m.type === searchForm.category)
  }

  if (searchForm.sort === 'downloads') result.sort((a, b) => b.downloads - a.downloads)
  else if (searchForm.sort === 'favorites') result.sort((a, b) => b.favorites - a.favorites)
  else result.sort((a, b) => b.id.localeCompare(a.id)) // newest

  return result
})

function handleSearch() { currentPage.value = 1 }

function resetSearch() {
  searchForm.keyword = ''
  searchForm.category = ''
  searchForm.sort = 'newest'
  handleSearch()
}

function handleDownload(item: any) {
  ElMessage.success(`开始下载「${item.name}」`)
}

function handleUse(item: any) {
  ElMessage.success(`已将「${item.name}」应用到你的项目`)
}

function handleFavorite(item: any) {
  item.favorites++
  ElMessage.success(`已收藏「${item.name}」`)
}
</script>

<style scoped>
.page-container { padding: 16px; }
.page-header { display: flex; justify-content: space-between; align-items: center; }
.page-header h2 { margin: 0; font-size: 18px; color: #303133; }
.search-bar { margin-bottom: 12px; }
.view-toggle { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
.result-count { font-size: 13px; color: #909399; }
.material-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 16px; }
.material-card { overflow: hidden; padding: 0; }
.material-card :deep(.el-card__body) { padding: 0; }
.material-thumb { display: flex; flex-direction: column; align-items: center; justify-content: center; position: relative; }
.thumb-icon { font-size: 36px; color: rgba(0,0,0,0.15); }
.thumb-type { position: absolute; bottom: 8px; left: 8px; font-size: 11px; color: rgba(0,0,0,0.4); background: rgba(255,255,255,0.7); padding: 2px 6px; border-radius: 4px; }
.material-body { padding: 12px; }
.material-name { margin: 0 0 8px; font-size: 14px; }
.material-tags { margin-bottom: 8px; }
.material-stats { display: flex; gap: 12px; font-size: 12px; color: #909399; }
.material-footer { display: flex; gap: 4px; padding: 8px 12px; border-top: 1px solid #f0f0f0; }
.list-thumb { width: 60px; height: 60px; border-radius: 4px; display: flex; align-items: center; justify-content: center; color: rgba(0,0,0,0.2); }
.tag { margin-right: 4px; }
</style>
