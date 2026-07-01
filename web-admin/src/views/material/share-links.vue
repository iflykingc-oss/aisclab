<template>
  <div class="share-links-page">
    <el-card class="header-card">
      <div class="page-header">
        <div>
          <h2>分享链接管理</h2>
          <p class="desc">创建和管理素材分享链接，支持设置过期时间、访问密码、访问次数限制</p>
        </div>
        <el-button type="primary" @click="openCreateDialog">
          <el-icon><Plus /></el-icon>
          创建分享链接
        </el-button>
      </div>
    </el-card>

    <!-- Expiring warning -->
    <el-alert v-if="expiringLinks.length > 0" type="warning" :closable="false" show-icon class="expiring-alert">
      <template #title>
        {{ expiringLinks.length }} 个链接将在 24 小时内过期
      </template>
      <template #default>
        <el-button size="small" type="warning" @click="showExpiringDialog = true">查看详情</el-button>
      </template>
    </el-alert>

    <!-- Stats cards -->
    <el-row :gutter="16" class="stats-row">
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-value">{{ stats.total }}</div>
          <div class="stat-label">总链接数</div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card stat-active">
          <div class="stat-value">{{ stats.active }}</div>
          <div class="stat-label">有效链接</div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card stat-expired">
          <div class="stat-value">{{ stats.expired }}</div>
          <div class="stat-label">已过期</div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card stat-revoked">
          <div class="stat-value">{{ stats.revoked }}</div>
          <div class="stat-label">已撤销</div>
        </el-card>
      </el-col>
    </el-row>

    <!-- Filters -->
    <el-card class="filter-card">
      <el-form :inline="true" :model="queryParams">
        <el-form-item label="状态">
          <el-select name="status" v-model="queryParams.status" placeholder="全部" clearable>
            <el-option label="有效" value="active" />
            <el-option label="已过期" value="expired" />
            <el-option label="已撤销" value="revoked" />
          </el-select>
        </el-form-item>
        <el-form-item label="素材名称">
          <el-input name="field" v-model="queryParams.materialName" placeholder="搜索素材" clearable />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleQuery">查询</el-button>
          <el-button @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- Links table -->
    <el-card class="table-card">
      <div class="table-toolbar">
        <el-button type="danger" size="small" :disabled="selectedIds.length === 0" @click="batchRevoke">
          批量撤销 ({{ selectedIds.length }})
        </el-button>
      </div>
      <el-table :data="linkList" v-loading="loading" border stripe @selection-change="handleSelectionChange">
        <el-table-column type="selection" width="55" />
        <el-table-column prop="materialName" label="素材名称" min-width="160" />
        <el-table-column prop="materialType" label="类型" width="80">
          <template #default="{ row }">
            <el-tag size="small">{{ row.materialType }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="permission" label="权限" width="80">
          <template #default="{ row }">
            <el-tag :type="row.permission === 'download' ? 'success' : 'info'" size="small">
              {{ row.permission === "download" ? "可下载" : "仅查看" }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="链接" min-width="200">
          <template #default="{ row }">
            <div class="link-cell">
              <el-input name="field" :model-value="row.link" size="small" readonly>
                <template #append>
                  <el-button @click="copyLink(row.link)">复制</el-button>
                </template>
              </el-input>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="访问统计" width="120" align="center">
          <template #default="{ row }">
            <span>{{ row.accessCount }}</span>
            <span v-if="row.maxAccessCount > 0"> / {{ row.maxAccessCount }}</span>
            <span v-else> / &infin;</span>
          </template>
        </el-table-column>
        <el-table-column prop="expireTime" label="过期时间" width="160">
          <template #default="{ row }">
            <div>
              <div>{{ row.expireTime }}</div>
              <el-tag v-if="row.status === 'active' && isExpiringSoon(row.expireTime)" type="warning" size="small">
                即将过期
              </el-tag>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="80">
          <template #default="{ row }">
            <el-tag :type="statusTagType(row.status)" size="small">{{ statusLabel(row.status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="creatorName" label="创建人" width="80" />
        <el-table-column label="操作" width="220" fixed="right">
          <template #default="{ row }">
            <el-button v-if="row.status === 'active'" type="primary" size="small" @click="openExtendDialog(row)">延期</el-button>
            <el-button v-if="row.status === 'active'" type="warning" size="small" @click="revokeLink(row)">撤销</el-button>
            <el-button type="info" size="small" @click="viewAccessLog(row)">访问日志</el-button>
          </template>
        </el-table-column>
      </el-table>
      <el-pagination
        class="pagination"
        :current-page="queryParams.page"
        :page-size="queryParams.pageSize"
        :total="total"
        @current-change="handlePageChange"
        layout="total, prev, pager, next"
      />
    </el-card>

    <!-- Create share link dialog -->
    <el-dialog v-model="createVisible" title="创建分享链接" width="550px" destroy-on-close>
      <el-form :model="createForm" label-width="100px" :rules="createRules" ref="createFormRef">
        <el-form-item label="选择素材" prop="materialId">
          <el-select name="materialId" v-model="createForm.materialId" filterable remote :remote-method="searchMaterials" placeholder="搜索素材" style="width: 100%">
            <el-option v-for="m in materialOptions" :key="m.id" :label="m.title" :value="m.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="过期时间" prop="expireHours">
          <el-select name="expireHours" v-model="createForm.expireHours" style="width: 100%">
            <el-option label="1 小时" :value="1" />
            <el-option label="6 小时" :value="6" />
            <el-option label="12 小时" :value="12" />
            <el-option label="1 天" :value="24" />
            <el-option label="3 天" :value="72" />
            <el-option label="7 天" :value="168" />
            <el-option label="30 天" :value="720" />
            <el-option label="永久" :value="0" />
          </el-select>
        </el-form-item>
        <el-form-item label="访问权限">
          <el-radio-group v-model="createForm.permission">
            <el-radio value="view">仅查看</el-radio>
            <el-radio value="download">可下载</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="访问密码">
          <el-input name="field" v-model="createForm.password" placeholder="留空则无需密码" show-password />
        </el-form-item>
        <el-form-item label="访问次数限制">
          <el-input name="field"-number v-model="createForm.maxAccessCount" :min="0" :max="99999" />
          <span class="form-tip">0 表示不限制</span>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="createVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="handleCreate">创建</el-button>
      </template>
    </el-dialog>

    <!-- Extend dialog -->
    <el-dialog v-model="extendVisible" title="延长有效期" width="400px" destroy-on-close>
      <el-form :model="extendForm" label-width="80px">
        <el-form-item label="当前过期">
          <span>{{ extendForm.currentExpire }}</span>
        </el-form-item>
        <el-form-item label="延长时长">
          <el-select name="additionalHours" v-model="extendForm.additionalHours" style="width: 100%">
            <el-option label="1 小时" :value="1" />
            <el-option label="6 小时" :value="6" />
            <el-option label="12 小时" :value="12" />
            <el-option label="1 天" :value="24" />
            <el-option label="3 天" :value="72" />
            <el-option label="7 天" :value="168" />
            <el-option label="30 天" :value="720" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="extendVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="handleExtend">确认延期</el-button>
      </template>
    </el-dialog>

    <!-- Access log dialog -->
    <el-dialog v-model="accessLogVisible" title="访问日志" width="700px" destroy-on-close>
      <el-table :data="accessLogs" v-loading="accessLogLoading" border stripe>
        <el-table-column prop="accessTime" label="访问时间" width="160" />
        <el-table-column prop="ip" label="IP 地址" width="130" />
        <el-table-column prop="userAgent" label="设备/浏览器" min-width="200" show-overflow-tooltip />
        <el-table-column prop="action" label="操作" width="80">
          <template #default="{ row }">
            <el-tag :type="row.action === 'download' ? 'success' : 'info'" size="small">
              {{ row.action === "download" ? "下载" : "查看" }}
            </el-tag>
          </template>
        </el-table-column>
      </el-table>
    </el-dialog>

    <!-- Expiring links dialog -->
    <el-dialog v-model="showExpiringDialog" title="即将过期的链接" width="600px">
      <el-table :data="expiringLinks" border stripe>
        <el-table-column prop="materialName" label="素材" min-width="150" />
        <el-table-column prop="expireTime" label="过期时间" width="160" />
        <el-table-column label="操作" width="120">
          <template #default="{ row }">
            <el-button type="primary" size="small" @click="openExtendDialog(row)">延期</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from "vue"
import { ElMessage, ElMessageBox, type FormInstance } from "element-plus"
import { Plus } from "@element-plus/icons-vue"
import {
  createShareLink,
  getShareLinks,
  revokeShareLink,
  extendShareLink,
  getShareLinkAccessLogs,
  batchRevokeShareLinks,
  getExpiringLinks,
  type ShareLink
} from "@/api/share-links"
import { getMaterialList } from "@/api/material"
import { safeTagType } from "@/utils/tag"

const loading = ref(false)
const submitting = ref(false)
const linkList = ref<ShareLink[]>([])
const total = ref(0)
const selectedIds = ref<string[]>([])

const createVisible = ref(false)
const extendVisible = ref(false)
const accessLogVisible = ref(false)
const showExpiringDialog = ref(false)

const accessLogLoading = ref(false)
const accessLogs = ref<any[]>([])

const expiringLinks = ref<ShareLink[]>([])

const materialOptions = ref<{ id: string; title: string }[]>([])

const createFormRef = ref<FormInstance>()

const queryParams = reactive({
  status: "",
  materialName: "",
  page: 1,
  pageSize: 10
})

const stats = reactive({
  total: 0,
  active: 0,
  expired: 0,
  revoked: 0
})

const createForm = reactive({
  materialId: "",
  expireHours: 168,
  permission: "view" as "view" | "download",
  password: "",
  maxAccessCount: 0
})

const createRules = {
  materialId: [{ required: true, message: "请选择素材", trigger: "change" }],
  expireHours: [{ required: true, message: "请选择过期时间", trigger: "change" }]
}

const extendForm = reactive({
  linkId: "",
  currentExpire: "",
  additionalHours: 24
})

const currentExtendRow = ref<ShareLink | null>(null)

const fetchList = async () => {
  loading.value = true
  try {
    const res = await getShareLinks(queryParams)
    const data = (res as any)?.data || (res as any)?.list || res || []
    const list = Array.isArray(data) ? data : []
    linkList.value = list
    total.value = (res as any)?.total || list.length

    // Calculate stats
    stats.total = list.length
    stats.active = list.filter((l: ShareLink) => l.status === "active").length
    stats.expired = list.filter((l: ShareLink) => l.status === "expired").length
    stats.revoked = list.filter((l: ShareLink) => l.status === "revoked").length
  } catch {
    linkList.value = []
  } finally {
    loading.value = false
  }
}

const fetchExpiring = async () => {
  try {
    const res = await getExpiringLinks(24)
    const data = (res as any)?.data || (res as any)?.list || res || []
    expiringLinks.value = Array.isArray(data) ? data : []
  } catch {
    expiringLinks.value = []
  }
}

const handleQuery = () => {
  queryParams.page = 1
  fetchList()
}

const handleReset = () => {
  queryParams.status = ""
  queryParams.materialName = ""
  queryParams.page = 1
  fetchList()
}

const handlePageChange = (page: number) => {
  queryParams.page = page
  fetchList()
}

const handleSelectionChange = (rows: ShareLink[]) => {
  selectedIds.value = rows.map(r => r.id)
}

const searchMaterials = async (query: string) => {
  if (!query) return
  try {
    const res = await getMaterialList({ keyword: query, page: 1, pageSize: 20 })
    const data = (res as any)?.data || (res as any)?.list || res || []
    materialOptions.value = Array.isArray(data) ? data.map((m: any) => ({
      id: m._id || m.id,
      title: m.title || m.name
    })) : []
  } catch {
    materialOptions.value = []
  }
}

const openCreateDialog = () => {
  createForm.materialId = ""
  createForm.expireHours = 168
  createForm.permission = "view"
  createForm.password = ""
  createForm.maxAccessCount = 0
  createVisible.value = true
}

const handleCreate = async () => {
  if (!createForm.materialId) return ElMessage.warning("请选择素材")
  submitting.value = true
  try {
    await createShareLink({
      materialId: createForm.materialId,
      expireHours: createForm.expireHours,
      maxAccessCount: createForm.maxAccessCount > 0 ? createForm.maxAccessCount : undefined,
      password: createForm.password || undefined,
      permission: createForm.permission
    })
    ElMessage.success("分享链接已创建")
    createVisible.value = false
    fetchList()
    fetchExpiring()
  } catch {
    ElMessage.error("创建失败")
  } finally {
    submitting.value = false
  }
}

const openExtendDialog = (row: ShareLink) => {
  currentExtendRow.value = row
  extendForm.linkId = row.id
  extendForm.currentExpire = row.expireTime
  extendForm.additionalHours = 24
  extendVisible.value = true
}

const handleExtend = async () => {
  submitting.value = true
  try {
    await extendShareLink(extendForm.linkId, extendForm.additionalHours)
    ElMessage.success("已延期")
    extendVisible.value = false
    showExpiringDialog.value = false
    fetchList()
    fetchExpiring()
  } catch {
    ElMessage.error("延期失败")
  } finally {
    submitting.value = false
  }
}

const revokeLink = async (row: ShareLink) => {
  try {
    await ElMessageBox.confirm(`确定撤销素材「${row.materialName}」的分享链接？撤销后将无法访问。`, "撤销确认", { type: "warning" })
    await revokeShareLink(row.id)
    ElMessage.success("已撤销")
    fetchList()
  } catch {
    // cancelled
  }
}

const batchRevoke = async () => {
  try {
    await ElMessageBox.confirm(`确定撤销选中的 ${selectedIds.value.length} 个分享链接？`, "批量撤销", { type: "warning" })
    await batchRevokeShareLinks(selectedIds.value)
    ElMessage.success("批量撤销成功")
    fetchList()
  } catch {
    // cancelled
  }
}

const viewAccessLog = async (row: ShareLink) => {
  accessLogVisible.value = true
  accessLogLoading.value = true
  try {
    const res = await getShareLinkAccessLogs(row.id)
    const data = (res as any)?.data || (res as any)?.list || res || []
    accessLogs.value = Array.isArray(data) ? data : []
  } catch {
    accessLogs.value = []
  } finally {
    accessLogLoading.value = false
  }
}

const copyLink = (link: string) => {
  navigator.clipboard.writeText(link).then(() => {
    ElMessage.success("链接已复制")
  }).catch(() => {
    ElMessage.error("复制失败，请手动复制")
  })
}

const isExpiringSoon = (expireTime: string) => {
  const expire = new Date(expireTime).getTime()
  const now = Date.now()
  return expire - now < 24 * 60 * 60 * 1000
}

const statusTagType = (status: string) => {
  const map: Record<string, string> = { active: "success", expired: "danger", revoked: "info" }
  return safeTagType(map[status])
}

const statusLabel = (status: string) => {
  const map: Record<string, string> = { active: "有效", expired: "已过期", revoked: "已撤销" }
  return map[status] || status
}

onMounted(() => {
  fetchList()
  fetchExpiring()
})
</script>

<style scoped>
.share-links-page {
  padding: 16px;
}
.header-card {
  margin-bottom: 16px;
}
.page-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}
.page-header h2 {
  margin: 0 0 8px;
  font-size: 20px;
}
.desc {
  margin: 0;
  color: #909399;
  font-size: 14px;
}
.expiring-alert {
  margin-bottom: 16px;
}
.stats-row {
  margin-bottom: 16px;
}
.stat-card {
  text-align: center;
  padding: 8px 0;
}
.stat-value {
  font-size: 28px;
  font-weight: 700;
  color: #303133;
}
.stat-active .stat-value { color: #67c23a; }
.stat-expired .stat-value { color: #f56c6c; }
.stat-revoked .stat-value { color: #909399; }
.stat-label {
  font-size: 13px;
  color: #909399;
  margin-top: 4px;
}
.filter-card {
  margin-bottom: 16px;
}
.table-card {
  margin-bottom: 16px;
}
.table-toolbar {
  margin-bottom: 12px;
}
.pagination {
  margin-top: 16px;
  display: flex;
  justify-content: flex-end;
}
.link-cell {
  display: flex;
  align-items: center;
  gap: 4px;
}
.form-tip {
  font-size: 12px;
  color: #909399;
  margin-left: 8px;
}
</style>
