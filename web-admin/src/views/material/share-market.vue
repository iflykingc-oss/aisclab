<template>
  <div class="page-container">
    <el-card>
      <template #header>
        <div class="page-header">
          <h2>共享市场</h2>
          <el-breadcrumb separator="/">
            <el-breadcrumb-item :to="{ path: '/material' }">素材管理</el-breadcrumb-item>
            <el-breadcrumb-item>共享市场</el-breadcrumb-item>
          </el-breadcrumb>
        </div>
      </template>

      <!-- 筛选 -->
      <el-form :inline="true" :model="filterForm" class="filter-bar">
        <el-form-item>
          <el-input v-model="filterForm.keyword" placeholder="搜索素材或发布者" clearable style="width: 220px">
            <template #prefix><el-icon><Search /></el-icon></template>
          </el-input>
        </el-form-item>
        <el-form-item label="来源">
          <el-select v-model="filterForm.source" placeholder="全部门店" clearable style="width: 160px">
            <el-option label="北京旗舰店" value="北京店" />
            <el-option label="上海旗舰店" value="上海店" />
            <el-option label="深圳分店" value="深圳店" />
            <el-option label="杭州分店" value="杭州店" />
            <el-option label="成都分店" value="成都店" />
          </el-select>
        </el-form-item>
        <el-form-item label="类型">
          <el-select v-model="filterForm.type" placeholder="全部类型" clearable style="width: 120px">
            <el-option label="海报" value="poster" />
            <el-option label="文案" value="copy" />
            <el-option label="视频" value="video" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">搜索</el-button>
          <el-button @click="resetFilter">重置</el-button>
        </el-form-item>
      </el-form>

      <!-- 共享素材列表 -->
      <el-table :data="filteredItems" v-loading="loading" stripe>
        <el-table-column label="素材" min-width="200">
          <template #default="{ row }">
            <div class="item-cell">
              <div class="item-thumb" :style="{ background: row.color }">
                <el-icon><Picture /></el-icon>
              </div>
              <div class="item-info">
                <span class="item-name">{{ row.name }}</span>
                <el-tag size="small">{{ typeLabel[row.type] }}</el-tag>
              </div>
            </div>
          </template>
        </el-table-column>

        <el-table-column label="发布者" width="160">
          <template #default="{ row }">
            <div class="publisher-cell">
              <el-avatar :size="28" :style="{ background: row.publisherColor }">
                {{ row.publisher.charAt(0) }}
              </el-avatar>
              <div class="publisher-info">
                <span class="publisher-name">{{ row.publisher }}</span>
                <span class="publisher-store">{{ row.store }}</span>
              </div>
            </div>
          </template>
        </el-table-column>

        <el-table-column prop="description" label="描述" min-width="180" show-overflow-tooltip />

        <el-table-column prop="tags" label="标签" width="160">
          <template #default="{ row }">
            <el-tag v-for="tag in row.tags" :key="tag" size="small" class="tag">{{ tag }}</el-tag>
          </template>
        </el-table-column>

        <el-table-column prop="quotes" label="被引用" width="80" align="center" />
        <el-table-column prop="sharedAt" label="发布时间" width="160" />

        <el-table-column label="操作" width="160" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" size="small" @click="handleQuote(row)">引用</el-button>
            <el-button size="small" @click="handlePreview(row)">预览</el-button>
            <el-button link type="info" size="small" @click="viewPublisher(row)">
              <el-icon><User /></el-icon>
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <el-empty v-if="filteredItems.length === 0" description="暂无共享素材" />

      <!-- 分页 -->
      <el-pagination
        v-if="filteredItems.length > 0"
        v-model:current-page="currentPage"
        :page-size="10"
        :total="filteredItems.length"
        layout="total, prev, pager, next"
        style="margin-top: 16px; justify-content: flex-end"
      />
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed } from 'vue'
import { ElMessage } from 'element-plus'
import { Search, Picture, User } from '@element-plus/icons-vue'

const loading = ref(false)
const currentPage = ref(1)

const filterForm = reactive({ keyword: '', source: '', type: '' })

const typeLabel: Record<string, string> = { poster: '海报', copy: '文案', video: '视频' }
const thumbColors = ['#e8f4f8', '#f0e6ff', '#ffe6f0', '#fff5e6', '#e6ffe6', '#ffe6e6', '#e6e6ff', '#f0f0e6']
const avatarColors = ['#409eff', '#67c23a', '#e6a23c', '#f56c6c', '#909399']

const sharedItems = ref([
  { id: 's1', name: '开门红活动海报', type: 'poster', publisher: '张明', store: '北京店', publisherColor: avatarColors[0], color: thumbColors[0], description: '适用于开门红活动的主视觉海报设计', tags: ['活动', '开门红'], quotes: 23, sharedAt: '2026-05-06 10:00' },
  { id: 's2', name: '新品推广文案集', type: 'copy', publisher: '李婷', store: '上海店', publisherColor: avatarColors[1], color: thumbColors[1], description: '包含5条新品推广文案，适用于多平台', tags: ['新品', '推广'], quotes: 15, sharedAt: '2026-05-05 14:30' },
  { id: 's3', name: '客户见证视频', type: 'video', publisher: '王强', store: '深圳店', publisherColor: avatarColors[2], color: thumbColors[2], description: '客户使用产品后的真实反馈视频', tags: ['客户', '见证'], quotes: 31, sharedAt: '2026-05-04 09:15' },
  { id: 's4', name: '端午促销海报', type: 'poster', publisher: '赵雪', store: '杭州店', publisherColor: avatarColors[3], color: thumbColors[3], description: '端午节主题促销海报，绿色国风设计', tags: ['端午', '促销'], quotes: 8, sharedAt: '2026-05-03 16:00' },
  { id: 's5', name: '会员日营销文案', type: 'copy', publisher: '陈伟', store: '成都店', publisherColor: avatarColors[4], color: thumbColors[4], description: '会员日专属营销文案模板', tags: ['会员', '营销'], quotes: 19, sharedAt: '2026-05-02 11:20' },
  { id: 's6', name: '品牌升级宣传片', type: 'video', publisher: '张明', store: '北京店', publisherColor: avatarColors[0], color: thumbColors[5], description: '品牌全新形象宣传短片', tags: ['品牌', '升级'], quotes: 42, sharedAt: '2026-05-01 08:00' },
  { id: 's7', name: '夏季清仓海报', type: 'poster', publisher: '李婷', store: '上海店', publisherColor: avatarColors[1], color: thumbColors[6], description: '夏季清仓大促海报模板', tags: ['清仓', '夏季'], quotes: 12, sharedAt: '2026-05-06 15:00' },
  { id: 's8', name: '社交媒体运营文案', type: 'copy', publisher: '王强', store: '深圳店', publisherColor: avatarColors[2], color: thumbColors[7], description: '一周社交媒体内容规划文案', tags: ['社交', '运营'], quotes: 27, sharedAt: '2026-05-05 10:00' }
])

const filteredItems = computed(() => {
  return sharedItems.value.filter(item => {
    const matchKeyword = !filterForm.keyword ||
      item.name.includes(filterForm.keyword) ||
      item.publisher.includes(filterForm.keyword)
    const matchSource = !filterForm.source || item.store === filterForm.source
    const matchType = !filterForm.type || item.type === filterForm.type
    return matchKeyword && matchSource && matchType
  })
})

function handleSearch() { currentPage.value = 1 }

function resetFilter() {
  filterForm.keyword = ''
  filterForm.source = ''
  filterForm.type = ''
  handleSearch()
}

function handleQuote(row: any) {
  row.quotes++
  ElMessage.success(`已引用「${row.name}」到你的素材库（引用次数：${row.quotes}）`)
}

function handlePreview(row: any) {
  ElMessage.info(`预览「${row.name}」（演示模式）`)
}

function viewPublisher(row: any) {
  ElMessage.info(`查看 ${row.publisher}（${row.store}）的共享列表`)
}
</script>

<style scoped>
.page-container { padding: 16px; }
.page-header { display: flex; justify-content: space-between; align-items: center; }
.page-header h2 { margin: 0; font-size: 18px; color: #303133; }
.filter-bar { margin-bottom: 12px; }
.item-cell { display: flex; align-items: center; gap: 12px; }
.item-thumb { width: 48px; height: 48px; border-radius: 4px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; color: rgba(0,0,0,0.2); }
.item-info { display: flex; flex-direction: column; gap: 4px; }
.item-name { font-weight: 500; font-size: 14px; }
.publisher-cell { display: flex; align-items: center; gap: 8px; }
.publisher-info { display: flex; flex-direction: column; }
.publisher-name { font-size: 13px; font-weight: 500; }
.publisher-store { font-size: 11px; color: #909399; }
.tag { margin-right: 4px; }
</style>
