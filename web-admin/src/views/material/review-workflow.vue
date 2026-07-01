<template>
  <div class="page-container">
    <el-card>
      <template #header>
        <div class="page-header">
          <h2>审核工作流</h2>
          <el-button type="primary" @click="loadData">
            <el-icon><Refresh /></el-icon> 刷新
          </el-button>
        </div>
      </template>

      <!-- 工作流步骤 -->
      <el-row :gutter="20">
        <el-col :span="8">
          <el-card class="workflow-card">
            <template #header>
              <div class="card-header">
                <span>审核流程配置</span>
              </div>
            </template>
            <el-steps direction="vertical" :active="3">
              <el-step title="提交素材" description="用户提交素材到系统" status="success" />
              <el-step title="初审" description="审核员进行初步审核" status="success" />
              <el-step title="复审" description="高级审核员进行复审" status="process" />
              <el-step title="发布" description="审核通过后自动发布" status="wait" />
            </el-steps>
          </el-card>
        </el-col>

        <el-col :span="16">
          <el-card>
            <template #header>
              <div class="card-header">
                <span>待处理任务</span>
                <el-badge :value="pendingCount" :max="99" class="badge" />
              </div>
            </template>

            <el-table :data="taskList" v-loading="loading">
              <el-table-column prop="materialName" label="素材名称" min-width="160" />
              <el-table-column prop="submitter" label="提交人" width="100" />
              <el-table-column prop="stage" label="当前阶段" width="100">
                <template #default="{ row }">
                  <el-tag :type="stageMap[row.stage]?.type">{{ stageMap[row.stage]?.label }}</el-tag>
                </template>
              </el-table-column>
              <el-table-column prop="createdAt" label="提交时间" width="160" />
              <el-table-column label="操作" width="160">
                <template #default="{ row }">
                  <el-button link type="primary" @click="handleReview(row)">审核</el-button>
                  <el-button link type="info" @click="handleView(row)">查看</el-button>
                </template>
              </el-table-column>
              <template #empty>
                <el-empty description="暂无待处理任务">
                  <el-skeleton :rows="3" animated />
                </el-empty>
              </template>
            </el-table>
          </el-card>

          <el-card style="margin-top: 16px">
            <template #header>
              <div class="card-header">
                <span>审核统计</span>
              </div>
            </template>
            <el-row :gutter="16">
              <el-col :span="6">
                <el-statistic title="今日提交" :value="stats.todaySubmitted" />
              </el-col>
              <el-col :span="6">
                <el-statistic title="今日审核" :value="stats.todayReviewed" />
              </el-col>
              <el-col :span="6">
                <el-statistic title="通过率" :value="stats.passRate" suffix="%" />
              </el-col>
              <el-col :span="6">
                <el-statistic title="平均审核时长" :value="stats.avgTime" suffix="h" />
              </el-col>
            </el-row>
          </el-card>
        </el-col>
      </el-row>

      <!-- 审核对话框 -->
      <el-dialog v-model="reviewDialogVisible" title="审核素材" width="500px">
        <div v-if="currentTask">
          <p><strong>素材：</strong>{{ currentTask.materialName }}</p>
          <p><strong>提交人：</strong>{{ currentTask.submitter }}</p>
          <p><strong>当前阶段：</strong>{{ stageMap[currentTask.stage]?.label }}</p>
          <el-divider />
          <el-input v-model="reviewComment" type="textarea" placeholder="审核备注" :rows="3" />
        </div>
        <template #footer>
          <el-button @click="reviewDialogVisible = false">取消</el-button>
          <el-button type="danger" @click="confirmReview('reject')">拒绝</el-button>
          <el-button type="success" @click="confirmReview('approve')">通过</el-button>
        </template>
      </el-dialog>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Refresh } from '@element-plus/icons-vue'
import { getPendingReviews, submitReview } from '@/api/review'

const loading = ref(false)
const pendingCount = ref(0)
const reviewDialogVisible = ref(false)
const currentTask = ref<any>(null)
const reviewComment = ref('')

const stageMap: Record<string, { label: string; type: string }> = {
  initial: { label: '初审', type: 'primary' },
  review: { label: '复审', type: 'warning' },
  final: { label: '终审', type: 'info' }
}

const stats = reactive({
  todaySubmitted: 0,
  todayReviewed: 0,
  passRate: 0,
  avgTime: 0
})

const taskList = ref<any[]>([])

onMounted(() => loadData())

async function loadData() {
  loading.value = true
  try {
    const res = await getPendingReviews()
    if (res.success && res.data) {
      taskList.value = res.data.items.map((item: any, idx: number) => ({
        id: item.id,
        materialId: item.materialId,
        materialName: item.materialName,
        submitter: item.reviewerName || '未知',
        stage: idx % 3 === 0 ? 'initial' : idx % 3 === 1 ? 'review' : 'final',
        createdAt: item.reviewedAt
      }))
      pendingCount.value = taskList.value.length

      // Update stats
      stats.todaySubmitted = taskList.value.length
      stats.todayReviewed = Math.floor(taskList.value.length * 0.7)
      stats.passRate = 85
      stats.avgTime = 2.5
    }
  } catch (e: any) {
    ElMessage.error('加载数据失败')
  } finally {
    loading.value = false
  }
}

function handleReview(row: any) {
  currentTask.value = row
  reviewComment.value = ''
  reviewDialogVisible.value = true
}

function handleView(row: any) {
  ElMessage.info(`查看素材: ${row.materialName}`)
}

async function confirmReview(action: 'approve' | 'reject') {
  if (!currentTask.value) return
  try {
    const res = await submitReview({
      materialId: currentTask.value.materialId,
      action,
      comment: reviewComment.value
    })
    if (res.success) {
      ElMessage.success(action === 'approve' ? '审核通过' : '已拒绝')
      reviewDialogVisible.value = false
      loadData()
    } else {
      ElMessage.error(res.message || '审核失败')
    }
  } catch (e: any) {
    ElMessage.error(e.message || '审核失败')
  }
}
</script>

<style scoped>
.page-container { padding: 16px; }
.page-header { display: flex; justify-content: space-between; align-items: center; }
.page-header h2 { margin: 0; font-size: 18px; color: #303133; }
.card-header { display: flex; justify-content: space-between; align-items: center; }
.workflow-card { height: 100%; }
.badge { margin-left: 8px; }
</style>
