<script setup lang="ts">
defineOptions({ name: "MaterialFavorites" });
import { ref, reactive, onMounted, computed } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import { Plus, Delete, Folder, FolderAdd, Star } from "@element-plus/icons-vue";
import { getFavorites, removeFavorite, batchRemoveFavorites, getFolders, createFolder, deleteFolder, moveToFavorites } from "@/api/material-ops";
import type { MaterialFavorite, FavoriteFolder } from "@/types/material";

const loading = ref(false);
const favorites = ref<(MaterialFavorite & { material?: any })[]>([]);
const folders = ref<FavoriteFolder[]>([]);
const selectedRows = ref<(MaterialFavorite & { material?: any })[]>([]);
const activeFolderId = ref("");
const total = ref(0);
const page = ref(1);
const pageSize = ref(50);

// Folder dialog
const folderDialogVisible = ref(false);
const folderForm = reactive({ name: "", description: "", color: "#409EFF" });

// Move dialog
const moveDialogVisible = ref(false);
const moveTargetFolder = ref("");

function getUserName() {
  try { return JSON.parse(localStorage.getItem("user-info") || "{}"); } catch { return {}; }
}

function getUserId() {
  return getUserName()?._id || "";
}

async function fetchFolders() {
  try {
    const res: any = await getFolders(getUserId());
    folders.value = res?.data || [];
  } catch { /* ignore */ }
}

async function fetchFavorites() {
  loading.value = true;
  try {
    const params: any = { userId: getUserId(), page: page.value, pageSize: pageSize.value };
    if (activeFolderId.value) params.folderId = activeFolderId.value;
    const res: any = await getFavorites(params);
    favorites.value = res?.data?.items || [];
    total.value = res?.data?.total || 0;
  } catch (e: any) {
    ElMessage.error(e?.message || "获取收藏失败");
  } finally {
    loading.value = false;
  }
}

function formatTime(ts: number) {
  if (!ts) return "-";
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

async function handleRemove(fav: MaterialFavorite & { material?: any }) {
  try {
    await ElMessageBox.confirm("确定取消收藏？", "取消收藏", { type: "warning" });
    await removeFavorite(getUserId(), fav.materialId, fav.folderId);
    ElMessage.success("已取消收藏");
    fetchFavorites();
  } catch (e: any) {
    if (e !== "cancel") ElMessage.error(e?.message || "操作失败");
  }
}

async function handleBatchRemove() {
  if (!selectedRows.value.length) return ElMessage.warning("请选择素材");
  try {
    await ElMessageBox.confirm(`确定取消 ${selectedRows.value.length} 条收藏？`, "批量取消收藏", { type: "warning" });
    await batchRemoveFavorites(getUserId(), selectedRows.value.map(r => r.materialId));
    ElMessage.success(`已取消 ${selectedRows.value.length} 条收藏`);
    selectedRows.value = [];
    fetchFavorites();
  } catch (e: any) {
    if (e !== "cancel") ElMessage.error(e?.message || "批量取消失败");
  }
}

async function handleCreateFolder() {
  if (!folderForm.name.trim()) return ElMessage.warning("请输入文件夹名称");
  try {
    await createFolder(getUserId(), folderForm.name, folderForm.description, folderForm.color);
    ElMessage.success("文件夹创建成功");
    folderDialogVisible.value = false;
    folderForm.name = "";
    folderForm.description = "";
    fetchFolders();
  } catch (e: any) {
    ElMessage.error(e?.message || "创建失败");
  }
}

async function handleDeleteFolder(folder: FavoriteFolder) {
  try {
    await ElMessageBox.confirm(`删除文件夹「${folder.name}」？其中的收藏将移至未分组。`, "删除文件夹", { type: "warning" });
    await deleteFolder(folder._id, getUserId());
    ElMessage.success("文件夹已删除");
    if (activeFolderId.value === folder._id) activeFolderId.value = "";
    fetchFolders();
    fetchFavorites();
  } catch (e: any) {
    if (e !== "cancel") ElMessage.error(e?.message || "删除失败");
  }
}

function selectFolder(folderId: string) {
  activeFolderId.value = folderId;
  page.value = 1;
  fetchFavorites();
}

async function handleMove() {
  if (!selectedRows.value.length || !moveTargetFolder.value) return ElMessage.warning("请选择素材和目标文件夹");
  try {
    await moveToFavorites(getUserId(), selectedRows.value.map(r => r.materialId), moveTargetFolder.value);
    ElMessage.success("移动成功");
    moveDialogVisible.value = false;
    selectedRows.value = [];
    fetchFavorites();
  } catch (e: any) {
    ElMessage.error(e?.message || "移动失败");
  }
}

function handlePageChange(pg: number) { page.value = pg; fetchFavorites(); }
function handleSizeChange(sz: number) { pageSize.value = sz; page.value = 1; fetchFavorites(); }

onMounted(() => {
  fetchFolders();
  fetchFavorites();
});
</script>

<template>
  <div class="p-4">
    <el-row :gutter="16">
      <!-- Folder Sidebar -->
      <el-col :span="6">
        <el-card shadow="never">
          <template #header>
            <div class="flex items-center justify-between">
              <span class="font-semibold">收藏夹</span>
              <el-button :icon="FolderAdd" size="small" circle @click="folderDialogVisible = true" />
            </div>
          </template>
          <div class="folder-list">
            <div
              class="folder-item" :class="{ active: activeFolderId === '' }"
              @click="selectFolder('')"
            >
              <el-icon><Star /></el-icon>
              <span>全部收藏</span>
            </div>
            <div
              v-for="folder in folders" :key="folder._id"
              class="folder-item" :class="{ active: activeFolderId === folder._id }"
              @click="selectFolder(folder._id)"
            >
              <el-icon :style="{ color: folder.color || '#409EFF' }"><Folder /></el-icon>
              <span class="flex-1">{{ folder.name }}</span>
              <el-button text size="small" :icon="Delete" @click.stop="handleDeleteFolder(folder)" />
            </div>
          </div>
        </el-card>
      </el-col>

      <!-- Favorites Content -->
      <el-col :span="18">
        <el-card shadow="never">
          <template #header>
            <div class="flex items-center justify-between">
              <span class="font-semibold">
                {{ activeFolderId ? folders.find(f => f._id === activeFolderId)?.name || '收藏夹' : '全部收藏' }}
                <el-tag type="info" size="small" class="ml-2">{{ total }} 项</el-tag>
              </span>
            </div>
          </template>

          <div v-if="selectedRows.length > 0" class="batch-bar">
            <span class="batch-info">已选择 {{ selectedRows.length }} 项</span>
            <el-button type="primary" size="small" @click="moveDialogVisible = true">移动到文件夹</el-button>
            <el-button type="danger" size="small" @click="handleBatchRemove">批量取消收藏</el-button>
            <el-button size="small" @click="selectedRows = []">取消选择</el-button>
          </div>

          <el-table :data="favorites" v-loading="loading" @selection-change="(rows: any) => selectedRows = rows" border>
            <el-table-column type="selection" width="55" />
            <el-table-column label="素材名称" min-width="200">
              <template #default="{ row }">
                <span class="font-semibold">{{ row.material?.name || "未知素材" }}</span>
              </template>
            </el-table-column>
            <el-table-column label="分类" width="120">
              <template #default="{ row }">{{ row.material?.category || "-" }}</template>
            </el-table-column>
            <el-table-column label="标签" width="200">
              <template #default="{ row }">
                <el-tag v-for="tag in (row.material?.tags || [])" :key="tag" size="small" class="mr-1 mb-1">{{ tag }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="收藏时间" width="170">
              <template #default="{ row }">{{ formatTime(row.createdAt) }}</template>
            </el-table-column>
            <el-table-column label="操作" width="100" fixed="right">
              <template #default="{ row }">
                <el-button type="danger" link @click="handleRemove(row)">取消收藏</el-button>
              </template>
            </el-table-column>
          </el-table>
          <el-pagination
            v-model:current-page="page" v-model:page-size="pageSize"
            :total="total" :page-sizes="[20, 50, 100]"
            layout="total, sizes, prev, pager, next, jumper"
            class="mt-4 justify-end"
            @current-change="handlePageChange" @size-change="handleSizeChange"
          />
        </el-card>
      </el-col>
    </el-row>

    <!-- Create Folder Dialog -->
    <el-dialog v-model="folderDialogVisible" title="新建收藏夹" width="420px" destroy-on-close>
      <el-form :model="folderForm" label-width="80px">
        <el-form-item label="名称" required>
          <el-input name="field" v-model="folderForm.name" placeholder="收藏夹名称" />
        </el-form-item>
        <el-form-item label="描述">
          <el-input name="field" v-model="folderForm.description" placeholder="可选描述" type="textarea" :rows="2" />
        </el-form-item>
        <el-form-item label="颜色">
          <el-color-picker v-model="folderForm.color" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="folderDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleCreateFolder">创建</el-button>
      </template>
    </el-dialog>

    <!-- Move to Folder Dialog -->
    <el-dialog v-model="moveDialogVisible" title="移动到文件夹" width="420px" destroy-on-close>
      <el-form label-width="80px">
        <el-form-item label="目标文件夹">
          <el-select name="moveTargetFolder" v-model="moveTargetFolder" placeholder="选择文件夹" style="width: 100%">
            <el-option label="未分组" value="" />
            <el-option v-for="f in folders" :key="f._id" :label="f.name" :value="f._id" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="moveDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleMove">移动</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.folder-list { display: flex; flex-direction: column; gap: 4px; }
.folder-item {
  display: flex; align-items: center; gap: 8px;
  padding: 8px 12px; border-radius: 6px;
  cursor: pointer; transition: background 0.15s;
  font-size: 14px;
}
.folder-item:hover { background: #f5f7fa; }
.folder-item.active { background: #ecf5ff; color: #409eff; font-weight: 600; }
.batch-bar {
  display: flex; align-items: center; gap: 12px;
  padding: 12px 16px; background: #f5f7fa;
  border-radius: 8px; margin-bottom: 16px; flex-wrap: wrap;
}
.batch-info { font-weight: bold; color: #409EFF; }
</style>
