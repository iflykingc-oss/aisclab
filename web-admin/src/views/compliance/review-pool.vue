<script setup lang="ts">
import { ref, computed, onMounted } from "vue"
import { ElMessage, ElMessageBox } from "element-plus"
import {
  View,
  Check,
  Close,
  Filter,
  Refresh
} from "@element-plus/icons-vue"
import {
  listReviews,
  submitReviewResult,
  type ComplianceReview
} from "@/api/compliance"

defineOptions({ name: "ComplianceReviewPool" })

const loading = ref(false)
const reviews = ref<ComplianceReview[]>([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(20)
const statusFilter = ref("")
const typeFilter = ref("")

// Review dialog
const showReviewDialog = ref(false)
const currentReview = ref<ComplianceReview | null>(null)
const reviewAction = ref<"approve" | "reject">("approve")
const reviewComment = ref("")
const submitting = ref(false)

const statusOptions = [
  { label: "全部", value: "" },
  { label: "待审核", value: "pending" },
  { label: "已通过", value: "pass" },
  { label: "已驳回", value: "reject" }
]

const typeOptions = [
  { label: "全部", value: "" },
  { label: "文本", value: "text" },
  { label: "图片", value: "image" }
]

const pendingCount = computed(() => reviews.value.filter(r => r.status === "pending").length)

async function fetchReviews() {
  loading.value = true
  try {
    const params: any = { page: page.value, pageSize: pageSize.value }
    if (statusFilter.value) params.status = statusFilter.value
    if (typeFilter.value) params.type = typeFilter.value
    const res = await listReviews(params)
    reviews.value = res?.items || []
    total.value = res?.total || 0
  } catch (e: any) {
    ElMessage.error(e?.message || "加载失败")
  } finally {
    loading.value = false
  }
}

function openReview(review: ComplianceReview, action: "approve" | "reject") {
  currentReview.value = review
  reviewAction.value = action
  reviewComment.value = ""
  showReviewDialog.value = true
}

async function handleSubmitReview() {
  if (!reviewComment.value.trim()) {
    ElMessage.warning("请填写审核意见")
    return
  }
  if (!currentReview.value) return

  submitting.value = true
  try {
    let userInfo = {}; try { userInfo = JSON.parse(localStorage.getItem("user-info") || "{}"); } catch { userInfo = {}; }
    await submitReviewResult({
      reviewId: currentReview.value._id,
      reviewerId: userInfo.id || userInfo._id || "",
      reviewerName: userInfo.name || userInfo.username || "审核员",
      action: reviewAction.value,
      comment: reviewComment.value
    })
    ElMessage.success(reviewAction.value === "approve" ? "审核通过" : "已驳回")
    showReviewDialog.value = false
    fetchReviews()
  } catch (e: any) {
    ElMessage.error(e?.message || "提交失败")
  } finally {
    submitting.value = false
  }
}

function statusType(s: string) {
  if (s === "pass") return "success"
  if (s === "reject") return "danger"
  return "warning"
}

function statusLabel(s: string) {
  if (s === "pass") return "已通过"
  if (s === "reject") return "已驳回"
  return "待审核"
}

function typeTag(t: string) {
  return t === "image" ? "图片" : "文本"
}

function formatTime(ts: number) {
  if (!ts) return "-"
  return new Date(ts).toLocaleString("zh-CN")
}

onMounted(fetchReviews)
</script>

<template>
  <div class="review-pool-page">
    <div class="page-header">
      <h2><el-icon><View /></el-icon> AI 内容审核池</h2>
      <span class="sub">AI 生成内容需经人工二审后方可发布，审核意见必须填写</span>
    </div>

    <!-- Stats bar -->
    <div class="stats-bar">
      <el-tag type="warning" size="large" effect="dark">
        待审核: {{ pendingCount }}
      </el-tag>
      <el-tag type="info" size="large">
        总计: {{ total }}
      </el-tag>
    </div>

    <!-- Filters -->
    <el-card shadow="never" class="filter-card">
      <div class="filters">
        <el-select name="statusFilter" v-model="statusFilter" placeholder="审核状态" clearable style="width: 140px" @change="fetchReviews">
          <el-option v-for="opt in statusOptions" :key="opt.value" :label="opt.label" :value="opt.value" />
        </el-select>
        <el-select name="typeFilter" v-model="typeFilter" placeholder="内容类型" clearable style="width: 140px" @change="fetchReviews">
          <el-option v-for="opt in typeOptions" :key="opt.value" :label="opt.label" :value="opt.value" />
        </el-select>
        <el-button :icon="Refresh" @click="fetchReviews">刷新</el-button>
      </div>
    </el-card>

    <!-- Review list -->
    <el-card v-loading="loading">
      <el-table :data="reviews" border stripe>
        <el-table-column prop="material_name" label="素材名称" min-width="160" show-overflow-tooltip />
        <el-table-column label="类型" width="80">
          <template #default="{ row }">
            <el-tag size="small">{{ typeTag(row.type || row.material_type) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="content" label="内容摘要" min-width="240" show-overflow-tooltip />
        <el-table-column prop="submitter_name" label="提交人" width="100" />
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="statusType(row.status)" size="small">{{ statusLabel(row.status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="reviewer_name" label="审核人" width="100">
          <template #default="{ row }">{{ row.reviewer_name || '-' }}</template>
        </el-table-column>
        <el-table-column label="提交时间" width="170">
          <template #default="{ row }">{{ formatTime(row.createdAt) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="180" fixed="right">
          <template #default="{ row }">
            <template v-if="row.status === 'pending'">
              <el-button type="success" text size="small" @click="openReview(row, 'approve')">
                <el-icon><Check /></el-icon> 通过
              </el-button>
              <el-button type="danger" text size="small" @click="openReview(row, 'reject')">
                <el-icon><Close /></el-icon> 驳回
              </el-button>
            </template>
            <span v-else class="reviewed-text">
              {{ row.reviewer_name || '-' }} {{ statusLabel(row.status) }}
            </span>
          </template>
        </el-table-column>
      </el-table>

      <div v-if="!reviews.length && !loading" class="empty-state">
        <el-empty description="暂无审核任务" />
      </div>

      <div class="pagination-wrap">
        <el-pagination
          v-model:current-page="page"
          v-model:page-size="pageSize"
          :total="total"
          :page-sizes="[10, 20, 50]"
          layout="total, sizes, prev, pager, next"
          @current-change="fetchReviews"
          @size-change="fetchReviews"
        />
      </div>
    </el-card>

    <!-- Review dialog -->
    <el-dialog
      v-model="showReviewDialog"
      :title="reviewAction === 'approve' ? '审核通过' : '审核驳回'"
      width="560px"
      destroy-on-close
    >
      <div v-if="currentReview" class="review-detail">
        <el-descriptions :column="2" border size="small">
          <el-descriptions-item label="素材名称">{{ currentReview.material_name }}</el-descriptions-item>
          <el-descriptions-item label="类型">{{ typeTag(currentReview.type || currentReview.material_type) }}</el-descriptions-item>
          <el-descriptions-item label="提交人">{{ currentReview.submitter_name }}</el-descriptions-item>
          <el-descriptions-item label="提交时间">{{ formatTime(currentReview.createdAt) }}</el-descriptions-item>
          <el-descriptions-item label="内容" :span="2">
            <div class="content-preview">{{ currentReview.content || '无内容' }}</div>
          </el-descriptions-item>
        </el-descriptions>
      </div>

      <el-form style="margin-top: 16px">
        <el-form-item label="审核意见" required>
          <el-input name="field"
            v-model="reviewComment"
            type="textarea"
            :rows="4"
            :placeholder="reviewAction === 'approve' ? '请填写通过理由...' : '请填写驳回原因...'"
          />
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="showReviewDialog = false">取消</el-button>
        <el-button
          :type="reviewAction === 'approve' ? 'success' : 'danger'"
          :loading="submitting"
          @click="handleSubmitReview"
        >
          {{ reviewAction === 'approve' ? '确认通过' : '确认驳回' }}
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped lang="scss">
.review-pool-page {
  padding: 20px;
}
.page-header {
  margin-bottom: 20px;
  h2 {
    margin: 0 0 8px;
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .sub {
    color: #909399;
    font-size: 13px;
  }
}
.stats-bar {
  display: flex;
  gap: 12px;
  margin-bottom: 16px;
}
.filter-card {
  margin-bottom: 16px;
}
.filters {
  display: flex;
  gap: 12px;
  align-items: center;
}
.pagination-wrap {
  margin-top: 16px;
  display: flex;
  justify-content: flex-end;
}
.empty-state {
  padding: 40px 0;
}
.review-detail {
  margin-bottom: 12px;
}
.content-preview {
  max-height: 120px;
  overflow-y: auto;
  white-space: pre-wrap;
  font-size: 13px;
  color: #606266;
}
.reviewed-text {
  color: #909399;
  font-size: 12px;
}
</style>
