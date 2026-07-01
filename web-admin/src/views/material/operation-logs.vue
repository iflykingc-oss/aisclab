<script setup lang="ts">
defineOptions({ name: "OperationLogs" });
import { ref, onMounted } from "vue";
import { ElMessage } from "element-plus";
import { Refresh, Search } from "@element-plus/icons-vue";
import { getOperationLogs } from "@/api/material-ops";

const loading = ref(false);
const logs = ref<any[]>([]);
const total = ref(0);
const searchForm = ref({ materialId: "", action: "", page: 1, pageSize: 20 });

const actionLabels: Record<string, string> = {
  upload: "上传", edit: "编辑", delete: "删除", restore: "恢复",
  share: "共享", review: "审核", batch_op: "批量操作", favorite: "收藏", version_rollback: "版本回滚"
};
const actionColors: Record<string, string> = {
  upload: "success", edit: "primary", delete: "danger", restore: "warning",
  share: "", review: "info", batch_op: "warning", favorite: "danger", version_rollback: "primary"
};

async function fetchData() {
  loading.value = true;
  try {
    const params: any = { page: searchForm.value.page, pageSize: searchForm.value.pageSize };
    if (searchForm.value.materialId) params.materialId = searchForm.value.materialId;
    if (searchForm.value.action) params.action = searchForm.value.action;
    const res: any = await getOperationLogs(params);
    logs.value = res?.data?.items || [];
    total.value = res?.data?.total || 0;
  } catch (e: any) {
    ElMessage.error(e?.message || "获取日志失败");
  } finally {
    loading.value = false;
  }
}

function formatTime(ts: number) {
  if (!ts) return "-";
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}:${String(d.getSeconds()).padStart(2, "0")}`;
}

function handlePageChange(pg: number) { searchForm.value.page = pg; fetchData(); }
function handleSizeChange(sz: number) { searchForm.value.pageSize = sz; searchForm.value.page = 1; fetchData(); }
function handleReset() { searchForm.value = { materialId: "", action: "", page: 1, pageSize: 20 }; fetchData(); }

onMounted(fetchData);
</script>

<template>
  <div class="p-4">
    <el-card shadow="never" class="mb-4">
      <div class="flex items-center justify-between mb-4">
        <h2 class="text-lg font-semibold">素材操作日志</h2>
        <el-button :icon="Refresh" @click="fetchData">刷新</el-button>
      </div>
      <el-form inline>
        <el-form-item label="素材ID">
          <el-input name="field" v-model="searchForm.materialId" placeholder="素材ID" clearable style="width: 200px" />
        </el-form-item>
        <el-form-item label="操作类型">
          <el-select name="action" v-model="searchForm.action" placeholder="全部" clearable style="width: 140px">
            <el-option v-for="(label, key) in actionLabels" :key="key" :label="label" :value="key" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :icon="Search" @click="searchForm.page = 1; fetchData()">搜索</el-button>
          <el-button @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card shadow="never">
      <el-table :data="logs" v-loading="loading" border stripe>
        <el-table-column prop="materialName" label="素材名称" min-width="180" show-overflow-tooltip />
        <el-table-column label="操作类型" width="120">
          <template #default="{ row }">
            <el-tag :type="(actionColors[row.action] as any) || 'info'" size="small">
              {{ actionLabels[row.action] || row.action }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="detail" label="操作详情" min-width="250" show-overflow-tooltip />
        <el-table-column prop="operatorName" label="操作人" width="120" />
        <el-table-column label="操作时间" width="180">
          <template #default="{ row }">{{ formatTime(row.createdAt) }}</template>
        </el-table-column>
      </el-table>
      <el-pagination
        v-model:current-page="searchForm.page" v-model:page-size="searchForm.pageSize"
        :total="total" :page-sizes="[10, 20, 50]"
        layout="total, sizes, prev, pager, next, jumper"
        class="mt-4 justify-end"
        @current-change="handlePageChange" @size-change="handleSizeChange"
      />
    </el-card>
  </div>
</template>
