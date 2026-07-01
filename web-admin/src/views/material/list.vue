<template>
  <div class="material-list">
    <div class="page-header">
      <h2>素材管理</h2>
      <div class="header-actions">
        <!-- View toggle -->
        <el-button-group class="view-toggle">
          <el-button :type="viewMode === 'list' ? 'primary' : ''" :icon="ListIcon" @click="viewMode = 'list'" />
          <el-button :type="viewMode === 'grid' ? 'primary' : ''" :icon="GridIcon" @click="viewMode = 'grid'" />
        </el-button-group>
        <el-button type="primary" @click="$router.push('/material/upload')">上传素材</el-button>
      </div>
    </div>

    <el-card>
      <el-form :inline="true" :model="searchForm" class="search-form">
        <el-form-item label="关键词">
          <el-input v-model="searchForm.keyword" placeholder="搜索名称/标签" clearable />
        </el-form-item>
        <el-form-item label="分类">
          <el-select v-model="searchForm.category" placeholder="选择分类" clearable>
            <el-option label="海报" value="poster" />
            <el-option label="文案" value="copy" />
            <el-option label="视频" value="video" />
            <el-option label="其他" value="other" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="searchForm.status" placeholder="选择状态" clearable>
            <el-option label="待审核" value="pending" />
            <el-option label="已通过" value="approved" />
            <el-option label="已拒绝" value="rejected" />
            <el-option label="草稿" value="draft" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">搜索</el-button>
          <el-button @click="resetSearch">重置</el-button>
        </el-form-item>
      </el-form>

      <!-- ===== LIST VIEW ===== -->
      <template v-if="!skeletonVisible">
      <el-table
        v-if="viewMode === 'list'"
        :data="materials"
        stripe
        row-key="id"
        @selection-change="handleSelectionChange"
      >
        <el-table-column type="selection" width="55" />
        <el-table-column prop="name" label="名称" min-width="200">
          <template #default="{ row }">
            <el-link type="primary" @click="openDrawer(row)">{{ row.name }}</el-link>
          </template>
        </el-table-column>
        <el-table-column prop="category" label="分类" width="100" />
        <el-table-column prop="type" label="类型" width="100">
          <template #default="{ row }">
            <el-tag :type="typeMap[row.type]">{{ typeLabel[row.type] }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="tags" label="标签" width="200">
          <template #default="{ row }">
            <el-tag v-for="tag in row.tags" :key="tag" size="small" class="tag">{{ tag }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="statusMap[row.status]?.type">{{ statusMap[row.status]?.label }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="AI" width="80" align="center">
          <template #default="{ row }">
            <el-tag v-if="row.aiGenerated" type="success" size="small">AI</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="openDrawer(row)">详情</el-button>
            <el-button link type="warning" v-if="canReview" @click="handleReview(row)">审核</el-button>
            <el-button link type="danger" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>

        <template #empty>
          <el-empty description="暂无素材数据">
            <el-button type="primary" @click="$router.push('/material/upload')">去创建</el-button>
          </el-empty>
        </template>
      </el-table>

      <!-- ===== GRID VIEW ===== -->
      <div v-else class="grid-container">
        <template v-if="materials.length === 0">
          <el-empty description="暂无素材数据">
            <el-button type="primary" @click="$router.push('/material/upload')">去创建</el-button>
          </el-empty>
        </template>
        <template v-else>
          <el-card
            v-for="item in materials"
            :key="item.id"
            class="material-card"
            shadow="hover"
            :body-style="{ padding: '0' }"
          >
            <div class="card-cover" @click="openDrawer(item)">
              <el-image
                :src="item.thumbnail || placeholderImage(item.type)"
                fit="cover"
                class="cover-img"
                :preview-src-list="[item.thumbnail || placeholderImage(item.type)]"
                preview-teleported
              />
              <div class="card-overlay">
                <el-tag :type="statusMap[item.status]?.type" size="small">{{ statusMap[item.status]?.label }}</el-tag>
                <el-tag v-if="item.aiGenerated" type="success" size="small" class="ai-tag">AI</el-tag>
              </div>
            </div>
            <div class="card-body">
              <h4 class="card-title" @click="openDrawer(item)">{{ item.name }}</h4>
              <div class="card-meta">
                <el-tag size="small" type="info">{{ typeLabel[item.type] }}</el-tag>
                <span class="card-category">{{ item.category }}</span>
              </div>
              <div class="card-tags">
                <el-tag v-for="tag in item.tags" :key="tag" size="small" class="tag">{{ tag }}</el-tag>
              </div>
              <div class="card-actions">
                <el-button size="small" type="primary" link @click="openDrawer(item)">详情</el-button>
                <el-button size="small" type="warning" link v-if="canReview" @click="handleReview(item)">审核</el-button>
                <el-button size="small" type="danger" link @click="handleDelete(item)">删除</el-button>
              </div>
            </div>
            <!-- Checkbox overlay for batch selection -->
            <el-checkbox
              v-model="item._selected"
              class="card-checkbox"
              @change="handleCardSelectionChange"
              @click.stop
            />
          </el-card>
        </template>
      </div>
      </template>

      <!-- Skeleton loading (custom, shown before table/grid) -->
      <div v-if="loading && skeletonVisible" class="skeleton-container">
        <el-skeleton :rows="6" animated v-for="i in 5" :key="i" class="skeleton-item" />
      </div>

      <el-pagination
        v-model:current-page="pagination.page"
        v-model:page-size="pagination.pageSize"
        :total="pagination.total"
        :page-sizes="[10, 20, 50]"
        layout="total, sizes, prev, pager, next"
        @change="loadMaterials"
        style="margin-top: 16px"
      />
    </el-card>

    <!-- ===== BATCH ACTION BAR ===== -->
    <transition name="slide-up">
      <div v-if="selectedIds.length > 0" class="batch-bar">
        <span class="batch-info">已选择 <strong>{{ selectedIds.length }}</strong> 项</span>
        <el-button size="small" @click="clearSelection">取消选择</el-button>
        <el-dropdown @command="handleBatchCommand" split-button type="primary" size="small">
          批量操作
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item command="download">
                <el-icon><Download /></el-icon> 批量下载
              </el-dropdown-item>
              <el-dropdown-item command="delete">
                <el-icon><Delete /></el-icon> 批量删除
              </el-dropdown-item>
              <el-dropdown-item command="move">
                <el-icon><Folder /></el-icon> 移动分类
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </div>
    </transition>

    <!-- ===== PREVIEW DRAWER ===== -->
    <el-drawer
      v-model="drawerVisible"
      :title="drawerMaterial?.name || '素材详情'"
      size="560px"
      direction="rtl"
      destroy-on-close
    >
      <template v-if="drawerMaterial">
        <!-- Cover image -->
        <div class="drawer-cover">
          <el-image
            :src="drawerMaterial.thumbnail || placeholderImage(drawerMaterial.type)"
            fit="contain"
            class="drawer-img"
            :preview-src-list="[drawerMaterial.thumbnail || placeholderImage(drawerMaterial.type)]"
            preview-teleported
          />
        </div>

        <!-- Basic info -->
        <el-descriptions :column="2" border size="small" class="drawer-desc">
          <el-descriptions-item label="名称" :span="2">{{ drawerMaterial.name }}</el-descriptions-item>
          <el-descriptions-item label="类型">{{ typeLabel[drawerMaterial.type] }}</el-descriptions-item>
          <el-descriptions-item label="分类">{{ drawerMaterial.category }}</el-descriptions-item>
          <el-descriptions-item label="状态">
            <el-tag :type="statusMap[drawerMaterial.status]?.type" size="small">
              {{ statusMap[drawerMaterial.status]?.label }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="创建人">{{ drawerMaterial.createdBy }}</el-descriptions-item>
          <el-descriptions-item label="创建时间">{{ drawerMaterial.createdAt }}</el-descriptions-item>
          <el-descriptions-item label="AI 生成" :span="2">
            <el-tag v-if="drawerMaterial.aiGenerated" type="success" size="small">
              是 ({{ drawerMaterial.watermarkText || 'AI生成' }})
            </el-tag>
            <span v-else>否</span>
          </el-descriptions-item>
          <el-descriptions-item label="描述" :span="2">{{ drawerMaterial.description || '-' }}</el-descriptions-item>
          <el-descriptions-item label="标签" :span="2">
            <el-tag v-for="t in drawerMaterial.tags" :key="t" size="small" class="tag">{{ t }}</el-tag>
          </el-descriptions-item>
        </el-descriptions>

        <!-- Review records -->
        <h4 class="section-title">审核记录</h4>
        <el-timeline class="review-timeline">
          <el-timeline-item
            v-for="rec in drawerReviewRecords"
            :key="rec.id"
            :timestamp="rec.reviewedAt"
            placement="top"
            :type="rec.status === 'approved' ? 'success' : 'danger'"
          >
            <el-card size="small">
              <p><strong>{{ rec.reviewerName }}</strong> {{ rec.status === 'approved' ? '通过了审核' : '拒绝了审核' }}</p>
              <p v-if="rec.comment" class="review-comment">{{ rec.comment }}</p>
            </el-card>
          </el-timeline-item>
          <el-timeline-item v-if="drawerReviewRecords.length === 0" timestamp="" color="#ddd">
            暂无审核记录
          </el-timeline-item>
        </el-timeline>

        <!-- Drawer footer actions -->
        <div class="drawer-footer">
          <el-button @click="drawerVisible = false">关闭</el-button>
          <el-button type="primary" v-if="canReview" @click="handleReviewFromDrawer">去审核</el-button>
        </div>
      </template>
    </el-drawer>

    <!-- ===== MOVE CATEGORY DIALOG ===== -->
    <el-dialog v-model="moveDialogVisible" title="移动分类" width="400px">
      <p>将选中的 {{ selectedIds.length }} 个素材移动到：</p>
      <el-select v-model="moveTargetCategory" placeholder="选择目标分类" style="width: 100%; margin-top: 12px">
        <el-option label="海报" value="poster" />
        <el-option label="文案" value="copy" />
        <el-option label="视频" value="video" />
        <el-option label="其他" value="other" />
      </el-select>
      <template #footer>
        <el-button @click="moveDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmMove">确认移动</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ElMessage, ElMessageBox } from 'element-plus'
import { ref, reactive, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import { List, Grid, Download, Delete, Folder } from '@element-plus/icons-vue'
import type { Material, ReviewRecord } from '../../types'
import { hasFeature } from '../../utils/permission'
import { getMaterials, deleteMaterial, batchUpdateMaterials } from '@/api/material'

// Extend Material with selection state
interface MaterialRow extends Material {
  _selected?: boolean
}

const router = useRouter()
const loading = ref(false)
const skeletonVisible = ref(true)
const materials = ref<MaterialRow[]>([])
const canReview = ref(false)
const viewMode = ref<'list' | 'grid'>('list')

const searchForm = reactive({ keyword: '', category: '', status: '' })
const pagination = reactive({ page: 1, pageSize: 10, total: 0 })

const typeMap: Record<string, string> = { image: '', text: 'success', video: 'warning', layout: 'info' }
const typeLabel: Record<string, string> = { image: '图片', text: '文案', video: '视频', layout: '排版' }
const statusMap: Record<string, { label: string; type: string }> = {
  pending: { label: '待审核', type: 'warning' },
  approved: { label: '已通过', type: 'success' },
  rejected: { label: '已拒绝', type: 'danger' },
  draft: { label: '草稿', type: 'info' }
}

// Aliases for template use
const ListIcon = List
const GridIcon = Grid

// Batch selection
const selectedIds = ref<string[]>([])
const selectedRows = ref<MaterialRow[]>([])

// Drawer
const drawerVisible = ref(false)
const drawerMaterial = ref<Material | null>(null)
const drawerReviewRecords = ref<ReviewRecord[]>([])

// Move dialog
const moveDialogVisible = ref(false)
const moveTargetCategory = ref('')

// Generate placeholder images
function placeholderImage(type: string): string {
  const colors: Record<string, string> = {
    image: '4a90d9',
    text: '67c23a',
    video: 'e6a23c',
    layout: '909399'
  }
  const c = colors[type] || '409eff'
  return `https://picsum.photos/seed/${c}/400/300`
}

// Generate mock review records
function generateMockReviews(materialId: string): ReviewRecord[] {
  return [
    {
      id: `${materialId}-r1`,
      materialId,
      materialName: '',
      reviewerId: '1',
      reviewerName: '审核员-张',
      status: 'approved',
      comment: '内容符合要求，予以通过',
      reviewedAt: '2026-05-06 14:30'
    },
    {
      id: `${materialId}-r2`,
      materialId,
      materialName: '',
      reviewerId: '2',
      reviewerName: '审核员-李',
      status: 'rejected',
      comment: '图片分辨率不够，请重新上传',
      reviewedAt: '2026-05-05 10:15'
    }
  ]
}

onMounted(() => {
  let userInfo = {}; try { userInfo = JSON.parse(localStorage.getItem('user-info') || '{}'); } catch { userInfo = {}; }
  canReview.value = hasFeature(userInfo.role || 'employee', 'material:review')
  loadMaterials()
})

async function loadMaterials() {
  loading.value = true
  skeletonVisible.value = true
  try {
    const res = await getMaterials({
      keyword: searchForm.keyword,
      category: searchForm.category,
      status: searchForm.status,
      page: pagination.page,
      pageSize: pagination.pageSize
    })
    if (res.success && res.data) {
      materials.value = (res.data.items as MaterialRow[]) ?? []
      pagination.total = res.data.total
    } else {
      materials.value = []
      pagination.total = 0
    }
  } catch (e: any) {
    ElMessage.error('加载素材失败: ' + (e.message || ''))
    materials.value = []
    pagination.total = 0
  } finally {
    loading.value = false
    skeletonVisible.value = false
  }
}

function handleSearch() { pagination.page = 1; loadMaterials() }
function resetSearch() { Object.assign(searchForm, { keyword: '', category: '', status: '' }); handleSearch() }

// Table selection change
function handleSelectionChange(rows: MaterialRow[]) {
  selectedRows.value = rows
  selectedIds.value = rows.map(r => r.id)
}

// Card checkbox change (grid view)
function handleCardSelectionChange() {
  selectedRows.value = materials.value.filter(m => m._selected)
  selectedIds.value = selectedRows.value.map(r => r.id)
}

function clearSelection() {
  materials.value.forEach(m => m._selected = false)
  selectedRows.value = []
  selectedIds.value = []
}

// Drawer
function openDrawer(row: Material) {
  drawerMaterial.value = row
  drawerReviewRecords.value = generateMockReviews(row.id)
  drawerVisible.value = true
}

// Batch operations
function handleBatchCommand(command: string) {
  if (selectedIds.value.length === 0) return
  switch (command) {
    case 'download':
      ElMessage.success(`已开始下载 ${selectedIds.value.length} 个素材`)
      break
    case 'delete':
      handleBatchDelete()
      break
    case 'move':
      moveDialogVisible.value = true
      break
  }
}

async function handleBatchDelete() {
  try {
    await ElMessageBox.confirm(`确定要删除选中的 ${selectedIds.value.length} 个素材吗？`, '批量删除', { type: 'warning' })
    for (const id of selectedIds.value) {
      await deleteMaterial(id)
    }
    clearSelection()
    ElMessage.success('批量删除成功')
    loadMaterials()
  } catch { /* cancelled */ }
}

async function confirmMove() {
  if (!moveTargetCategory.value) {
    ElMessage.warning('请选择目标分类')
    return
  }
  const count = selectedIds.value.length
  if (count === 0) {
    ElMessage.warning('请先选择要移动的素材')
    return
  }
  try {
    const res = await batchUpdateMaterials(selectedIds.value, { category: moveTargetCategory.value })
    if (res.success) {
      clearSelection()
      moveDialogVisible.value = false
      ElMessage.success(`已移动 ${count} 个素材到「${moveTargetCategory.value}」`)
      loadMaterials()
    } else {
      ElMessage.error(res.message || '移动失败')
    }
  } catch (e: any) {
    ElMessage.error('移动失败: ' + (e.message || '未知错误'))
  }
}

// Review
function handleReview(row: Material) { router.push('/material/review?id=' + row.id) }
function handleReviewFromDrawer() {
  if (drawerMaterial.value) {
    router.push('/material/review?id=' + drawerMaterial.value.id)
  }
}

// Delete single
async function handleDelete(row: Material) {
  try {
    await ElMessageBox.confirm(`确定要删除「${row.name}」吗？`, '删除确认', { type: 'warning' })
    const res = await deleteMaterial(row.id)
    if (res.success) {
      ElMessage.success('删除成功')
      loadMaterials()
    } else {
      ElMessage.error(res.message || '删除失败')
    }
  } catch { /* cancelled */ }
}

// viewDetail removed - use drawer preview instead
</script>

<style scoped>
.page-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
.header-actions { display: flex; gap: 12px; align-items: center; }
.search-form { margin-bottom: 20px; }
.tag { margin-right: 4px; }

/* Grid view */
.grid-container {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 16px;
  min-height: 200px;
}
.material-card {
  position: relative;
  overflow: hidden;
  transition: transform 0.2s;
}
.material-card:hover {
  transform: translateY(-4px);
}
.card-cover {
  position: relative;
  height: 160px;
  cursor: pointer;
  overflow: hidden;
}
.cover-img {
  width: 100%;
  height: 100%;
}
.card-overlay {
  position: absolute;
  top: 8px;
  right: 8px;
  display: flex;
  gap: 4px;
}
.ai-tag { margin-left: 4px; }
.card-body {
  padding: 12px;
}
.card-title {
  margin: 0 0 8px;
  font-size: 14px;
  font-weight: 600;
  color: #303133;
  cursor: pointer;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.card-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}
.card-category {
  font-size: 12px;
  color: #909399;
}
.card-tags {
  margin-bottom: 8px;
}
.card-actions {
  display: flex;
  gap: 4px;
  border-top: 1px solid #ebeef5;
  padding-top: 8px;
}
.card-checkbox {
  position: absolute;
  top: 8px;
  left: 8px;
  z-index: 2;
}

/* Skeleton */
.skeleton-container {
  display: flex;
  gap: 16px;
  padding: 16px 0;
}
.skeleton-item {
  flex: 1;
}

/* Batch bar */
.batch-bar {
  position: fixed;
  bottom: 24px;
  left: 50%;
  transform: translateX(-50%);
  background: #303133;
  color: #fff;
  padding: 12px 24px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  gap: 16px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
  z-index: 100;
}
.batch-info { font-size: 14px; }
.batch-info strong { color: #409EFF; }
.slide-up-enter-active, .slide-up-leave-active { transition: all 0.3s ease; }
.slide-up-enter-from, .slide-up-leave-to { transform: translateX(-50%) translateY(100%); opacity: 0; }

/* Drawer */
.drawer-cover {
  display: flex;
  justify-content: center;
  background: #f5f7fa;
  padding: 16px;
  border-radius: 8px;
  margin-bottom: 16px;
}
.drawer-img {
  max-width: 100%;
  max-height: 320px;
  border-radius: 4px;
}
.drawer-desc { margin-bottom: 16px; }
.section-title {
  font-size: 15px;
  font-weight: 600;
  margin: 20px 0 12px;
  color: #303133;
}
.review-timeline { margin: 0; }
.review-comment {
  margin: 4px 0 0;
  font-size: 13px;
  color: #606266;
}
.drawer-footer {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 20px;
  padding-top: 16px;
  border-top: 1px solid #ebeef5;
}
</style>
