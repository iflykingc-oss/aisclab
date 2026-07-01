<script setup lang="ts">
defineOptions({ name: "VersionHistory" });
import { ref, onMounted, computed } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import { RefreshRight, View } from "@element-plus/icons-vue";
import { getVersionHistory, rollbackVersion, getVersionDiff } from "@/api/material-ops";
import { useRoute } from "vue-router";

const route = useRoute();
const materialId = computed(() => (route.query.materialId as string) || "");
const materialName = computed(() => (route.query.materialName as string) || "");

const loading = ref(false);
const versions = ref<any[]>([]);
const total = ref(0);
const page = ref(1);
const pageSize = ref(20);

// Diff dialog
const diffDialogVisible = ref(false);
const diffData = ref<Record<string, { v1: any; v2: any }>>({});
const diffVersion1 = ref<any>(null);
const diffVersion2 = ref<any>(null);

function getUserName() {
  try { return JSON.parse(localStorage.getItem("user-info") || "{}"); } catch { return {}; }
}

async function fetchData() {
  if (!materialId.value) return;
  loading.value = true;
  try {
    const res: any = await getVersionHistory(materialId.value, page.value, pageSize.value);
    versions.value = res?.data?.items || [];
    total.value = res?.data?.total || 0;
  } catch (e: any) {
    ElMessage.error(e?.message || "获取版本历史失败");
  } finally {
    loading.value = false;
  }
}

function formatTime(ts: number) {
  if (!ts) return "-";
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function formatChanges(changes: Record<string, { old: any; new: any }>) {
  if (!changes) return [];
  return Object.entries(changes).map(([field, { old: oldVal, new: newVal }]) => ({
    field,
    old: typeof oldVal === "object" ? JSON.stringify(oldVal) : String(oldVal ?? "-"),
    new: typeof newVal === "object" ? JSON.stringify(newVal) : String(newVal ?? "-")
  }));
}

async function handleRollback(version: any) {
  try {
    await ElMessageBox.confirm(
      `确定回滚到版本 v${version.version}？当前版本将被保存为新版本。`,
      "版本回滚",
      { type: "warning", confirmButtonText: "确认回滚", cancelButtonText: "取消" }
    );
    const user = getUserName();
    await rollbackVersion(version._id, user?._id || "", user?.name || "");
    ElMessage.success(`已回滚到版本 v${version.version}`);
    fetchData();
  } catch (e: any) {
    if (e !== "cancel") ElMessage.error(e?.message || "回滚失败");
  }
}

async function handleViewDiff(v1: any, v2: any) {
  try {
    const res: any = await getVersionDiff(v1._id, v2._id);
    diffData.value = res?.data?.diff || {};
    diffVersion1.value = v1;
    diffVersion2.value = v2;
    diffDialogVisible.value = true;
  } catch (e: any) {
    ElMessage.error(e?.message || "获取差异失败");
  }
}

function handlePageChange(pg: number) { page.value = pg; fetchData(); }
function handleSizeChange(sz: number) { pageSize.value = sz; page.value = 1; fetchData(); }

onMounted(fetchData);
</script>

<template>
  <div class="p-4">
    <el-card shadow="never" class="mb-4">
      <div class="flex items-center justify-between">
        <div>
          <h2 class="text-lg font-semibold">版本历史</h2>
          <p class="text-sm text-gray-400 mt-1">
            素材: <el-tag type="info" effect="plain">{{ materialName || materialId || "未指定" }}</el-tag>
          </p>
        </div>
        <el-button :icon="RefreshRight" @click="fetchData">刷新</el-button>
      </div>
    </el-card>

    <el-card shadow="never">
      <el-timeline v-if="versions.length > 0">
        <el-timeline-item
          v-for="(ver, idx) in versions" :key="ver._id"
          :timestamp="formatTime(ver.createdAt)"
          placement="top"
          :type="idx === 0 ? 'primary' : ''"
        >
          <el-card shadow="hover" class="version-card">
            <div class="flex items-center justify-between mb-2">
              <div class="flex items-center gap-2">
                <el-tag :type="idx === 0 ? 'primary' : 'info'" effect="plain">v{{ ver.version }}</el-tag>
                <span v-if="idx === 0" class="text-xs text-green-600 font-semibold">最新版本</span>
              </div>
              <div class="flex gap-2">
                <el-button v-if="idx > 0" type="warning" size="small" plain :icon="RefreshRight" @click="handleRollback(ver)">
                  回滚到此版本
                </el-button>
                <el-button v-if="idx < versions.length - 1" size="small" plain :icon="View" @click="handleViewDiff(ver, versions[idx + 1])">
                  查看差异
                </el-button>
              </div>
            </div>
            <div v-if="ver.comment" class="text-sm text-gray-500 mb-2">{{ ver.comment }}</div>
            <div class="text-xs text-gray-400 mb-2">
              操作人: {{ ver.createdByName || ver.createdBy || "系统" }}
            </div>
            <div v-if="ver.changes && Object.keys(ver.changes).length > 0">
              <el-collapse>
                <el-collapse-item title="变更详情">
                  <el-table :data="formatChanges(ver.changes)" size="small" border>
                    <el-table-column prop="field" label="字段" width="140" />
                    <el-table-column prop="old" label="旧值" min-width="200" show-overflow-tooltip />
                    <el-table-column prop="new" label="新值" min-width="200" show-overflow-tooltip />
                  </el-table>
                </el-collapse-item>
              </el-collapse>
            </div>
          </el-card>
        </el-timeline-item>
      </el-timeline>
      <el-empty v-else description="暂无版本历史" />
      <el-pagination
        v-model:current-page="page" v-model:page-size="pageSize"
        :total="total" :page-sizes="[10, 20, 50]"
        layout="total, sizes, prev, pager, next, jumper"
        class="mt-4 justify-end"
        @current-change="handlePageChange" @size-change="handleSizeChange"
      />
    </el-card>

    <!-- Diff Dialog -->
    <el-dialog v-model="diffDialogVisible" title="版本差异对比" width="800px" destroy-on-close>
      <div class="mb-3">
        <el-tag type="primary" class="mr-2">v{{ diffVersion1?.version }}</el-tag>
        <span class="text-gray-400 mx-2">vs</span>
        <el-tag type="info">v{{ diffVersion2?.version }}</el-tag>
      </div>
      <el-table :data="Object.entries(diffData).map(([field, diff]) => ({ field, ...(diff as any) }))" border size="small">
        <el-table-column prop="field" label="字段" width="140" />
        <el-table-column label="v1 值" min-width="250">
          <template #default="{ row }">
            <span class="text-red-600">{{ typeof row.v1 === 'object' ? JSON.stringify(row.v1) : String(row.v1 ?? '-') }}</span>
          </template>
        </el-table-column>
        <el-table-column label="v2 值" min-width="250">
          <template #default="{ row }">
            <span class="text-green-600">{{ typeof row.v2 === 'object' ? JSON.stringify(row.v2) : String(row.v2 ?? '-') }}</span>
          </template>
        </el-table-column>
      </el-table>
    </el-dialog>
  </div>
</template>

<style scoped>
.version-card { margin-bottom: 0; }
.version-card :deep(.el-card__body) { padding: 16px; }
</style>
