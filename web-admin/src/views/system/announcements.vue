<template>
  <div class="page-container">
    <el-card>
      <template #header>
        <div class="page-header">
          <h2>公告管理</h2>
          <el-button type="primary" @click="showPublish">发布公告</el-button>
        </div>
      </template>

      <!-- 公告列表 -->
      <el-table :data="announcements" v-loading="loading" stripe>
        <el-table-column prop="title" label="标题" min-width="250" />
        <el-table-column prop="type" label="类型" width="100">
          <template #default="{ row }">
            <el-tag :type="typeMap[row.type]?.type" size="small">{{ typeMap[row.type]?.label }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="publisher" label="发布人" width="100" />
        <el-table-column prop="publishTime" label="发布时间" width="160" />
        <el-table-column prop="status" label="状态" width="80">
          <template #default="{ row }">
            <el-tag :type="row.status === 'published' ? 'success' : 'info'" size="small">
              {{ row.status === 'published' ? '已发布' : '草稿' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="views" label="阅读" width="80" />
        <el-table-column label="操作" width="180">
          <template #default="{ row }">
            <el-button link type="primary" @click="viewAnnouncement(row)">查看</el-button>
            <el-button link type="warning" @click="editAnnouncement(row)">编辑</el-button>
            <el-button link :type="row.status === 'published' ? 'info' : 'success'" @click="toggleStatus(row)">
              {{ row.status === 'published' ? '撤回' : '发布' }}
            </el-button>
            <el-button link type="danger" @click="deleteAnnouncement(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <el-pagination
        class="pagination"
        v-model:current-page="currentPage"
        v-model:page-size="pageSize"
        :total="total"
        layout="total, prev, pager, next"
      />
    </el-card>

    <!-- 发布/编辑公告对话框 -->
    <el-dialog v-model="publishVisible" :title="publishTitle" width="700px">
      <el-form :model="form" label-width="80px">
        <el-form-item label="公告标题"><el-input v-model="form.title" placeholder="请输入公告标题" /></el-form-item>
        <el-form-item label="公告类型">
          <el-select v-model="form.type" style="width: 100%">
            <el-option label="系统通知" value="system" />
            <el-option label="培训通知" value="training" />
            <el-option label="活动公告" value="activity" />
            <el-option label="紧急通知" value="urgent" />
          </el-select>
        </el-form-item>
        <el-form-item label="公告内容">
          <el-input v-model="form.content" type="textarea" :rows="8" placeholder="请输入公告内容" />
        </el-form-item>
        <el-form-item label="是否置顶">
          <el-switch v-model="form.pinned" />
        </el-form-item>
        <el-form-item label="可见范围">
          <el-select v-model="form.visibility" style="width: 100%" multiple collapse-tags collapse-tags-tooltip placeholder="选择可见范围">
            <el-option label="全员可见" value="all" />
            <el-option label="仅管理员" value="admin" />
            <el-option label="仅门店管理员" value="shop_admin" />
            <el-option label="仅员工" value="employee" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="publishVisible = false">取消</el-button>
        <el-button @click="saveDraft">保存草稿</el-button>
        <el-button type="primary" @click="publishAnnouncement">发布</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'

const loading = ref(false)
const currentPage = ref(1)
const pageSize = ref(10)
const total = ref(0)
const publishVisible = ref(false)
const publishTitle = ref('发布公告')
const form = reactive({ title: '', type: 'system', content: '', pinned: false, visibility: [] as string[] })

const typeMap: Record<string, any> = {
  system: { label: '系统', type: 'info' },
  training: { label: '培训', type: '' },
  activity: { label: '活动', type: 'success' },
  urgent: { label: '紧急', type: 'danger' }
}

const announcements = ref([
  { id: 1, title: '系统升级通知：将于本周末进行平台维护', type: 'system', publisher: '管理员', publishTime: '2026-05-07 10:00', status: 'published', views: 256 },
  { id: 2, title: '五月培训计划已发布，请及时查看', type: 'training', publisher: '培训部', publishTime: '2026-05-06 14:30', status: 'published', views: 189 },
  { id: 3, title: 'AI工具使用技巧分享活动报名中', type: 'activity', publisher: '运营部', publishTime: '2026-05-05 09:00', status: 'published', views: 312 },
  { id: 4, title: '关于调整API配额的通知', type: 'urgent', publisher: '管理员', publishTime: '2026-05-04 16:00', status: 'published', views: 98 },
  { id: 5, title: '新版功能预告', type: 'system', publisher: '产品部', publishTime: '', status: 'draft', views: 0 }
])

onMounted(() => {
  total.value = announcements.value.length
  ElMessage.info('公告列表已加载')
})

function showPublish() {
  publishTitle.value = '发布公告'
  Object.assign(form, { title: '', type: 'system', content: '', pinned: false, visibility: [] })
  publishVisible.value = true
}

function editAnnouncement(row: any) {
  publishTitle.value = '编辑公告'
  Object.assign(form, { title: row.title, type: row.type, content: '', pinned: false, visibility: [] })
  publishVisible.value = true
}

function viewAnnouncement(row: any) {
  ElMessage.info(`查看公告: ${row.title}`)
}

function toggleStatus(row: any) {
  if (row.status === 'published') {
    row.status = 'draft'
    ElMessage.info('公告已撤回')
  } else {
    row.status = 'published'
    row.publishTime = new Date().toLocaleString('zh-CN')
    ElMessage.success('公告已发布')
  }
}

function deleteAnnouncement(row: any) {
  ElMessageBox.confirm('确定删除此公告？', '警告').then(() => {
    const idx = announcements.value.findIndex(a => a.id === row.id)
    if (idx !== -1) announcements.value.splice(idx, 1)
    total.value = announcements.value.length
    ElMessage.success('公告已删除')
  }).catch(() => {})
}

function saveDraft() {
  if (!form.title) { ElMessage.warning('请填写标题'); return }
  announcements.value.unshift({
    id: Date.now(), title: form.title, type: form.type, publisher: '当前用户',
    publishTime: '', status: 'draft', views: 0
  })
  total.value = announcements.value.length
  publishVisible.value = false
  ElMessage.success('草稿已保存')
}

function publishAnnouncement() {
  if (!form.title) { ElMessage.warning('请填写标题'); return }
  announcements.value.unshift({
    id: Date.now(), title: form.title, type: form.type, publisher: '当前用户',
    publishTime: new Date().toLocaleString('zh-CN'), status: 'published', views: 0
  })
  total.value = announcements.value.length
  publishVisible.value = false
  ElMessage.success('公告已发布')
}
</script>

<style scoped>
.page-container { padding: 16px; }
.page-header { display: flex; justify-content: space-between; align-items: center; }
.page-header h2 { margin: 0; font-size: 18px; color: #303133; }
.pagination { margin-top: 16px; justify-content: flex-end; }
</style>
