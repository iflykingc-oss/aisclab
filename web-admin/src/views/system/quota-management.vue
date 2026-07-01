<script setup lang="ts">
defineOptions({ name: "QuotaManagement" });
import { ref, reactive, onMounted, computed } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import {
  getQuotaOverview,
  adjustQuotaLimit,
  resetQuota,
  type QuotaOverviewRow,
  type QuotaConfig
} from "@/api/quota";

const loading = ref(false);
const tableData = ref<QuotaOverviewRow[]>([]);
const total = ref(0);
const currentPage = ref(1);
const pageSize = ref(20);
const searchKeyword = ref("");

// 调整配额对话框
const adjustVisible = ref(false);
const adjustLoading = ref(false);
const adjustingUser = ref<QuotaOverviewRow | null>(null);
const adjustForm = reactive<QuotaConfig>({
  daily_limit: 100,
  monthly_limit: 2000,
  image_recognition_limit: 50,
  copywriting_limit: 100
});

async function fetchData() {
  loading.value = true;
  try {
    const res: any = await getQuotaOverview({
      page: currentPage.value,
      pageSize: pageSize.value,
      keyword: searchKeyword.value || undefined
    });
    if (res?.code === 0) {
      tableData.value = res.data?.list || [];
      total.value = res.data?.total || 0;
    } else {
      tableData.value = [];
    }
  } catch (e: any) {
    ElMessage.error("加载失败: " + e.message);
  } finally {
    loading.value = false;
  }
}

function getUsagePercent(used: number, limit: number): number {
  if (!limit || limit <= 0) return 0;
  return Math.min(100, Math.round((used / limit) * 100));
}

function getProgressColor(percent: number): string {
  if (percent >= 100) return "#f56c6c";
  if (percent >= 90) return "#e6a23c";
  if (percent >= 80) return "#409eff";
  return "#67c23a";
}

function openAdjust(row: QuotaOverviewRow) {
  adjustingUser.value = row;
  const cfg: Partial<QuotaConfig> = row.quota_config || {};
  adjustForm.daily_limit = cfg.daily_limit ?? 100;
  adjustForm.monthly_limit = cfg.monthly_limit ?? 2000;
  adjustForm.image_recognition_limit = cfg.image_recognition_limit ?? 50;
  adjustForm.copywriting_limit = cfg.copywriting_limit ?? 100;
  adjustVisible.value = true;
}

async function handleAdjust() {
  if (!adjustingUser.value) return;
  adjustLoading.value = true;
  try {
    const res: any = await adjustQuotaLimit({
      user_id: adjustingUser.value.user_id,
      quota_config: { ...adjustForm }
    });
    if (res?.code === 0) {
      ElMessage.success("配额调整成功");
      adjustVisible.value = false;
      fetchData();
    } else {
      ElMessage.error(res?.message || "调整失败");
    }
  } catch (e: any) {
    ElMessage.error("调整失败: " + e.message);
  } finally {
    adjustLoading.value = false;
  }
}

async function handleReset(row: QuotaOverviewRow, type: string) {
  const label = type === "daily" ? "今日" : "本月";
  try {
    await ElMessageBox.confirm(
      `确定要重置 ${row.username} 的${label}配额吗？`,
      "重置确认",
      { type: "warning" }
    );
    const res: any = await resetQuota({ user_id: row.user_id, type });
    if (res?.code === 0) {
      ElMessage.success("重置成功");
      fetchData();
    } else {
      ElMessage.error(res?.message || "重置失败");
    }
  } catch {
    // 用户取消
  }
}

function handleSearch() {
  currentPage.value = 1;
  fetchData();
}

function handlePageChange(page: number) {
  currentPage.value = page;
  fetchData();
}

function handleSizeChange(size: number) {
  pageSize.value = size;
  currentPage.value = 1;
  fetchData();
}

onMounted(fetchData);
</script>

<template>
  <div class="p-4">
    <el-card shadow="never">
      <template #header>
        <div class="flex items-center justify-between">
          <span class="font-medium text-base">AI配额管理</span>
          <div class="flex gap-2">
            <el-input name="field"
              v-model="searchKeyword"
              placeholder="搜索用户名"
              clearable
              size="small"
              style="width: 220px"
              @clear="handleSearch"
              @keyup.enter="handleSearch"
            />
            <el-button size="small" type="primary" @click="handleSearch">
              查询
            </el-button>
          </div>
        </div>
      </template>

      <el-table :data="tableData" v-loading="loading" stripe border>
        <el-table-column prop="username" label="用户名" min-width="100" fixed />
        <el-table-column prop="role" label="角色" width="100">
          <template #default="{ row }">
            <el-tag :type="row.role === 'admin' ? 'danger' : row.role === 'boss' ? 'warning' : 'info'" size="small">
              {{ row.role === 'admin' ? '管理员' : row.role === 'boss' ? '店主' : row.role === 'shop_admin' ? '店长' : '员工' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="shop_id" label="店铺ID" width="120" />

        <!-- 日配额 -->
        <el-table-column label="日AI调用" min-width="180">
          <template #default="{ row }">
            <div class="space-y-1">
              <div class="flex items-center gap-2">
                <span class="text-xs w-16">总调用</span>
                <el-progress
                  :percentage="getUsagePercent(row.daily_used.calls, row.quota_config.daily_limit)"
                  :color="getProgressColor(getUsagePercent(row.daily_used.calls, row.quota_config.daily_limit))"
                  :stroke-width="14"
                  :text-inside="true"
                  style="flex:1"
                />
              </div>
              <div class="text-xs text-gray-400 pl-18">
                {{ row.daily_used.calls }} / {{ row.quota_config.daily_limit }}
              </div>
            </div>
          </template>
        </el-table-column>

        <el-table-column label="日文案生成" min-width="180">
          <template #default="{ row }">
            <div class="space-y-1">
              <div class="flex items-center gap-2">
                <el-progress
                  :percentage="getUsagePercent(row.daily_used.copywriting, row.quota_config.copywriting_limit)"
                  :color="getProgressColor(getUsagePercent(row.daily_used.copywriting, row.quota_config.copywriting_limit))"
                  :stroke-width="14"
                  :text-inside="true"
                  style="flex:1"
                />
              </div>
              <div class="text-xs text-gray-400">
                {{ row.daily_used.copywriting }} / {{ row.quota_config.copywriting_limit }}
              </div>
            </div>
          </template>
        </el-table-column>

        <el-table-column label="日图像识别" min-width="180">
          <template #default="{ row }">
            <div class="space-y-1">
              <div class="flex items-center gap-2">
                <el-progress
                  :percentage="getUsagePercent(row.daily_used.image_recognition, row.quota_config.image_recognition_limit)"
                  :color="getProgressColor(getUsagePercent(row.daily_used.image_recognition, row.quota_config.image_recognition_limit))"
                  :stroke-width="14"
                  :text-inside="true"
                  style="flex:1"
                />
              </div>
              <div class="text-xs text-gray-400">
                {{ row.daily_used.image_recognition }} / {{ row.quota_config.image_recognition_limit }}
              </div>
            </div>
          </template>
        </el-table-column>

        <!-- 月配额 -->
        <el-table-column label="月总调用" min-width="150">
          <template #default="{ row }">
            <div class="text-sm">
              <span class="font-medium">{{ row.monthly_used.calls }}</span>
              <span class="text-gray-400"> / {{ row.quota_config.monthly_limit }}</span>
            </div>
          </template>
        </el-table-column>

        <el-table-column label="操作" width="240" align="center" fixed="right">
          <template #default="{ row }">
            <el-button text type="primary" size="small" @click="openAdjust(row)">
              调整配额
            </el-button>
            <el-dropdown trigger="click">
              <el-button text type="warning" size="small">
                重置 <el-icon class="el-icon--right"><arrow-down /></el-icon>
              </el-button>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item @click="handleReset(row, 'daily')">
                    重置今日配额
                  </el-dropdown-item>
                  <el-dropdown-item @click="handleReset(row, 'monthly')">
                    重置本月配额
                  </el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </template>
        </el-table-column>
      </el-table>

      <div class="mt-4 flex justify-end">
        <el-pagination
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          :total="total"
          :page-sizes="[10, 20, 50]"
          layout="total, sizes, prev, pager, next"
          @current-change="handlePageChange"
          @size-change="handleSizeChange"
        />
      </div>
    </el-card>

    <!-- 调整配额对话框 -->
    <el-dialog v-model="adjustVisible" title="调整配额" width="500px">
      <div v-if="adjustingUser" class="mb-4 text-sm text-gray-500">
        用户: {{ adjustingUser.username }} ({{ adjustingUser.role }})
      </div>
      <el-form label-width="140px">
        <el-form-item label="日调用上限">
          <el-input name="field"-number v-model="adjustForm.daily_limit" :min="0" :max="99999" :step="10" />
        </el-form-item>
        <el-form-item label="月调用上限">
          <el-input name="field"-number v-model="adjustForm.monthly_limit" :min="0" :max="999999" :step="100" />
        </el-form-item>
        <el-form-item label="图像识别上限(日)">
          <el-input name="field"-number v-model="adjustForm.image_recognition_limit" :min="0" :max="99999" :step="10" />
        </el-form-item>
        <el-form-item label="文案生成上限(日)">
          <el-input name="field"-number v-model="adjustForm.copywriting_limit" :min="0" :max="99999" :step="10" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="adjustVisible = false">取消</el-button>
        <el-button type="primary" :loading="adjustLoading" @click="handleAdjust">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style lang="scss" scoped>
:deep(.el-progress__text) {
  font-size: 11px !important;
}
</style>
