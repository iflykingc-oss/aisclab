<script setup lang="ts">
defineOptions({ name: "QuotaLogs" });
import { ref, onMounted } from "vue";
import { ElMessage } from "element-plus";
import { getQuotaLogs, type QuotaLogRow } from "@/api/quota";
import { safeTagType } from "@/utils/tag";

const loading = ref(false);
const tableData = ref<QuotaLogRow[]>([]);
const total = ref(0);
const currentPage = ref(1);
const pageSize = ref(20);

// 筛选条件
const filterUserId = ref("");
const filterType = ref("");
const filterStartDate = ref("");
const filterEndDate = ref("");

const typeOptions = [
  { label: "全部", value: "" },
  { label: "总调用", value: "default" },
  { label: "文案生成", value: "copywriting" },
  { label: "图像识别", value: "image_recognition" }
];

async function fetchData() {
  loading.value = true;
  try {
    const res: any = await getQuotaLogs({
      user_id: filterUserId.value || undefined,
      type: filterType.value || undefined,
      start_date: filterStartDate.value || undefined,
      end_date: filterEndDate.value || undefined,
      page: currentPage.value,
      pageSize: pageSize.value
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

function getTypeLabel(type: string): string {
  const map: Record<string, string> = {
    default: "总调用",
    copywriting: "文案生成",
    image_recognition: "图像识别",
    reset: "配额重置"
  };
  return map[type] || type;
}

function getTypeTagType(type: string) {
  const map: Record<string, string> = {
    default: "",
    copywriting: "success",
    image_recognition: "warning",
    reset: "danger"
  };
  return safeTagType(map[type] || "info");
}

function formatTime(ts: number): string {
  if (!ts) return "-";
  return new Date(ts).toLocaleString("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit"
  });
}

function handleSearch() {
  currentPage.value = 1;
  fetchData();
}

function handleReset() {
  filterUserId.value = "";
  filterType.value = "";
  filterStartDate.value = "";
  filterEndDate.value = "";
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
          <span class="font-medium text-base">AI配额消耗日志</span>
        </div>
      </template>

      <!-- 筛选栏 -->
      <div class="mb-4 flex flex-wrap gap-3 items-end">
        <el-input name="field"
          v-model="filterUserId"
          placeholder="用户ID"
          clearable
          size="small"
          style="width: 180px"
          @clear="handleSearch"
        />
        <el-select name="filterType" v-model="filterType" placeholder="消耗类型" size="small" style="width: 140px" @change="handleSearch">
          <el-option v-for="opt in typeOptions" :key="opt.value" :label="opt.label" :value="opt.value" />
        </el-select>
        <el-date-picker
          v-model="filterStartDate"
          type="date"
          placeholder="开始日期"
          size="small"
          value-format="YYYY-MM-DD"
          style="width: 150px"
          @change="handleSearch"
        />
        <el-date-picker
          v-model="filterEndDate"
          type="date"
          placeholder="结束日期"
          size="small"
          value-format="YYYY-MM-DD"
          style="width: 150px"
          @change="handleSearch"
        />
        <el-button size="small" type="primary" @click="handleSearch">查询</el-button>
        <el-button size="small" @click="handleReset">重置</el-button>
      </div>

      <el-table :data="tableData" v-loading="loading" stripe border>
        <el-table-column prop="username" label="用户" min-width="100" />
        <el-table-column prop="user_id" label="用户ID" min-width="200" show-overflow-tooltip />
        <el-table-column prop="shop_id" label="店铺ID" width="120" />

        <el-table-column label="消耗类型" width="120">
          <template #default="{ row }">
            <el-tag :type="getTypeTagType(row.quota_type || row.type)" size="small">
              {{ getTypeLabel(row.quota_type || row.type) }}
            </el-tag>
          </template>
        </el-table-column>

        <el-table-column label="消耗量" width="100" align="center">
          <template #default="{ row }">
            <span class="font-medium text-orange-500">
              +{{ row.amount || 1 }}
            </span>
          </template>
        </el-table-column>

        <el-table-column label="累计调用" min-width="120">
          <template #default="{ row }">
            <div class="text-xs space-y-0.5" v-if="row.used_calls !== undefined">
              <div>调用: {{ row.used_calls || 0 }}</div>
              <div>文案: {{ row.used_copywriting || 0 }}</div>
              <div>识图: {{ row.used_image_recognition || 0 }}</div>
            </div>
            <span v-else class="text-gray-400">-</span>
          </template>
        </el-table-column>

        <el-table-column prop="period" label="统计周期" width="120" />

        <el-table-column label="时间" min-width="160">
          <template #default="{ row }">
            {{ formatTime(row.created_at) }}
          </template>
        </el-table-column>
      </el-table>

      <div class="mt-4 flex justify-end">
        <el-pagination
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          :total="total"
          :page-sizes="[20, 50, 100]"
          layout="total, sizes, prev, pager, next"
          @current-change="handlePageChange"
          @size-change="handleSizeChange"
        />
      </div>
    </el-card>
  </div>
</template>

<style lang="scss" scoped>
</style>
