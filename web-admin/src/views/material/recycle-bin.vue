<script setup lang="ts">
defineOptions({ name: "RecycleBin" });
import { ref, onMounted } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import { Refresh, Delete, RefreshRight } from "@element-plus/icons-vue";
import { getRecycleBin, restoreMaterial, permanentDelete, batchRestore, batchPermanentDelete, emptyRecycleBin } from "@/api/material-ops";
import type { Material } from "@/types/material";

const loading = ref(false);
const tableData = ref<Material[]>([]);
const selectedRows = ref<Material[]>([]);
const total = ref(0);
const searchForm = ref({ keyword: "", page: 1, pageSize: 20 });

function getUserName() {
  try { return JSON.parse(localStorage.getItem("user-info") || "{}"); } catch { return {}; }
}

async function fetchData() {
  loading.value = true;
  try {
    const res: any = await getRecycleBin({ page: searchForm.value.page, pageSize: searchForm.value.pageSize, keyword: searchForm.value.keyword });
    tableData.value = res?.data?.items || [];
    total.value = res?.data?.total || 0;
  } catch (e: any) {
    ElMessage.error(e?.message || "获取回收站失败");
  } finally {
    loading.value = false;
  }
}

function formatTime(ts: number) {
  if (!ts) return "-";
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

async function handleRestore(row: Material) {
  try {
    const user = getUserName();
    await restoreMaterial(row._id, user?._id || "", user?.name || "");
    ElMessage.success("已恢复: " + row.name);
    fetchData();
  } catch (e: any) {
    ElMessage.error(e?.message || "恢复失败");
  }
}

async function handlePermanentDelete(row: Material) {
  try {
    await ElMessageBox.confirm(`确定永久删除「${row.name}」？此操作不可撤销！`, "永久删除", { type: "error", confirmButtonText: "永久删除", cancelButtonText: "取消" });
    const user = getUserName();
    await permanentDelete(row._id, user?._id || "", user?.name || "");
    ElMessage.success("已永久删除");
    fetchData();
  } catch (e: any) {
    if (e !== "cancel") ElMessage.error(e?.message || "删除失败");
  }
}

async function handleBatchRestore() {
  if (!selectedRows.value.length) return ElMessage.warning("请选择要恢复的素材");
  try {
    const user = getUserName();
    await batchRestore(selectedRows.value.map(r => r._id), user?._id || "", user?.name || "");
    ElMessage.success(`已恢复 ${selectedRows.value.length} 条`);
    selectedRows.value = [];
    fetchData();
  } catch (e: any) {
    ElMessage.error(e?.message || "批量恢复失败");
  }
}

async function handleBatchPermanentDelete() {
  if (!selectedRows.value.length) return ElMessage.warning("请选择要删除的素材");
  try {
    await ElMessageBox.confirm(`确定永久删除选中的 ${selectedRows.value.length} 条素材？此操作不可撤销！`, "批量永久删除", { type: "error" });
    const user = getUserName();
    await batchPermanentDelete(selectedRows.value.map(r => r._id), user?._id || "", user?.name || "");
    ElMessage.success("批量永久删除完成");
    selectedRows.value = [];
    fetchData();
  } catch (e: any) {
    if (e !== "cancel") ElMessage.error(e?.message || "批量删除失败");
  }
}

async function handleEmpty() {
  try {
    await ElMessageBox.confirm("确定清空回收站？所有已删除素材将被永久移除，此操作不可撤销！", "清空回收站", { type: "error" });
    const user = getUserName();
    await emptyRecycleBin(user?._id || "", user?.name || "");
    ElMessage.success("回收站已清空");
    fetchData();
  } catch (e: any) {
    if (e !== "cancel") ElMessage.error(e?.message || "清空失败");
  }
}

function handlePageChange(pg: number) { searchForm.value.page = pg; fetchData(); }
function handleSizeChange(sz: number) { searchForm.value.pageSize = sz; searchForm.value.page = 1; fetchData(); }

onMounted(fetchData);
</script>

<template>
  <div class="p-4">
    <el-card shadow="never" class="mb-4">
      <div class="flex items-center justify-between mb-4">
        <div>
          <h2 class="text-lg font-semibold">回收站</h2>
          <p class="text-sm text-gray-400 mt-1">已删除素材保留30天后自动清理</p>
        </div>
        <el-button type="danger" plain :icon="Delete" @click="handleEmpty">清空回收站</el-button>
      </div>
      <el-form inline>
        <el-form-item label="搜索">
          <el-input name="field" v-model="searchForm.keyword" placeholder="素材名称" clearable style="width: 200px" @keyup.enter="fetchData" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="fetchData">搜索</el-button>
          <el-button :icon="Refresh" @click="searchForm.keyword = ''; fetchData()">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <div v-if="selectedRows.length > 0" class="batch-bar">
      <span class="batch-info">已选择 {{ selectedRows.length }} 项</span>
      <el-button type="success" size="small" :icon="RefreshRight" @click="handleBatchRestore">批量恢复</el-button>
      <el-button type="danger" size="small" :icon="Delete" @click="handleBatchPermanentDelete">批量永久删除</el-button>
      <el-button size="small" @click="selectedRows = []">取消选择</el-button>
    </div>

    <el-card shadow="never">
      <el-table :data="tableData" v-loading="loading" @selection-change="(rows: Material[]) => selectedRows = rows" border stripe>
        <el-table-column type="selection" width="55" />
        <el-table-column prop="name" label="素材名称" min-width="200" show-overflow-tooltip />
        <el-table-column prop="category" label="分类" width="120" />
        <el-table-column label="标签" width="200">
          <template #default="{ row }">
            <el-tag v-for="tag in (row.tags || [])" :key="tag" size="small" class="mr-1 mb-1">{{ tag }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="删除时间" width="170">
          <template #default="{ row }">{{ formatTime(row.deletedAt) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button type="success" link :icon="RefreshRight" @click="handleRestore(row)">恢复</el-button>
            <el-button type="danger" link :icon="Delete" @click="handlePermanentDelete(row)">永久删除</el-button>
          </template>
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

<style scoped>
.batch-bar {
  display: flex; align-items: center; gap: 12px;
  padding: 12px 16px; background: #f5f7fa;
  border-radius: 8px; margin-bottom: 16px; flex-wrap: wrap;
}
.batch-info { font-weight: bold; color: #409EFF; }
</style>
