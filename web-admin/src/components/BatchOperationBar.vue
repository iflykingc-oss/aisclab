<script setup lang="ts">
import { ref, computed } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import { batchChangeCategory, batchAddTags, batchRemoveTags, batchChangeStatus, batchSetSharePermission, batchAddFavorites } from "@/api/material-ops";

interface Props {
  selectedIds: string[];
  selectedRows?: any[];
  categories?: string[];
  existingTags?: string[];
}

const props = withDefaults(defineProps<Props>(), {
  selectedRows: () => [],
  categories: () => [],
  existingTags: () => []
});

const emit = defineEmits<{
  (e: "refresh"): void;
  (e: "clear"): void;
}>();

const selectedCount = computed(() => props.selectedIds.length);

function getUserName() {
  try { return JSON.parse(localStorage.getItem("user-info") || "{}"); } catch { return {}; }
}

// Batch category dialog
const categoryDialogVisible = ref(false);
const batchCategory = ref("");

// Batch tag dialog
const tagDialogVisible = ref(false);
const tagMode = ref<"add" | "remove">("add");
const batchTags = ref<string[]>([]);

// Batch status dialog
const statusDialogVisible = ref(false);
const batchStatus = ref("");

// Batch share permission dialog
const shareDialogVisible = ref(false);
const sharePermission = ref("private");

const statusOptions = [
  { label: "在售", value: "active" },
  { label: "待上架", value: "pending" },
  { label: "停售", value: "archived" }
];

const shareOptions = [
  { label: "私有", value: "private" },
  { label: "团队可见", value: "team" },
  { label: "公开共享", value: "public" }
];

async function handleChangeCategory() {
  if (!batchCategory.value) return ElMessage.warning("请选择分类");
  try {
    const user = getUserName();
    await batchChangeCategory(props.selectedIds, batchCategory.value, user?._id || "", user?.name || "");
    ElMessage.success(`已修改 ${selectedCount.value} 条素材分类`);
    categoryDialogVisible.value = false;
    emit("refresh");
    emit("clear");
  } catch (e: any) {
    ElMessage.error(e?.message || "修改分类失败");
  }
}

async function handleBatchTags() {
  if (!batchTags.value.length) return ElMessage.warning("请输入标签");
  try {
    const user = getUserName();
    if (tagMode.value === "add") {
      await batchAddTags(props.selectedIds, batchTags.value, user?._id || "", user?.name || "");
    } else {
      await batchRemoveTags(props.selectedIds, batchTags.value, user?._id || "", user?.name || "");
    }
    ElMessage.success(`批量${tagMode.value === "add" ? "添加" : "移除"}标签成功`);
    tagDialogVisible.value = false;
    batchTags.value = [];
    emit("refresh");
    emit("clear");
  } catch (e: any) {
    ElMessage.error(e?.message || "操作失败");
  }
}

async function handleChangeStatus() {
  if (!batchStatus.value) return ElMessage.warning("请选择状态");
  try {
    const user = getUserName();
    await batchChangeStatus(props.selectedIds, batchStatus.value, user?._id || "", user?.name || "");
    ElMessage.success(`已修改 ${selectedCount.value} 条素材状态`);
    statusDialogVisible.value = false;
    emit("refresh");
    emit("clear");
  } catch (e: any) {
    ElMessage.error(e?.message || "修改状态失败");
  }
}

async function handleSetSharePermission() {
  try {
    const user = getUserName();
    await batchSetSharePermission(props.selectedIds, sharePermission.value, user?._id || "", user?.name || "");
    ElMessage.success(`已设置 ${selectedCount.value} 条素材共享权限`);
    shareDialogVisible.value = false;
    emit("refresh");
    emit("clear");
  } catch (e: any) {
    ElMessage.error(e?.message || "设置权限失败");
  }
}

async function handleBatchFavorite() {
  try {
    const user = getUserName();
    await batchAddFavorites(user?._id || "", props.selectedIds);
    ElMessage.success(`已收藏 ${selectedCount.value} 条素材`);
    emit("clear");
  } catch (e: any) {
    ElMessage.error(e?.message || "收藏失败");
  }
}
</script>

<template>
  <div v-if="selectedCount > 0" class="batch-operation-bar">
    <span class="batch-count">已选择 {{ selectedCount }} 项</span>
    <el-divider direction="vertical" />
    <el-dropdown trigger="click" @command="(cmd: string) => { batchStatus = ''; statusDialogVisible = true }">
      <el-button size="small" type="primary" plain>批量状态</el-button>
      <template #dropdown>
        <el-dropdown-menu>
          <el-dropdown-item v-for="opt in statusOptions" :key="opt.value" @click="batchStatus = opt.value; handleChangeStatus()">
            {{ opt.label }}
          </el-dropdown-item>
        </el-dropdown-menu>
      </template>
    </el-dropdown>
    <el-button size="small" type="success" plain @click="categoryDialogVisible = true">批量分类</el-button>
    <el-button size="small" type="warning" plain @click="tagMode = 'add'; tagDialogVisible = true">添加标签</el-button>
    <el-button size="small" type="info" plain @click="tagMode = 'remove'; tagDialogVisible = true">移除标签</el-button>
    <el-button size="small" plain @click="shareDialogVisible = true">共享权限</el-button>
    <el-button size="small" plain @click="handleBatchFavorite">批量收藏</el-button>
    <el-button size="small" @click="emit('clear')">取消选择</el-button>
  </div>

  <!-- Batch Category Dialog -->
  <el-dialog v-model="categoryDialogVisible" title="批量修改分类" width="420px" destroy-on-close>
    <el-form label-width="80px">
      <el-form-item label="目标分类">
        <el-select v-model="batchCategory" placeholder="选择分类" style="width: 100%">
          <el-option v-for="cat in categories" :key="cat" :label="cat" :value="cat" />
        </el-select>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="categoryDialogVisible = false">取消</el-button>
      <el-button type="primary" @click="handleChangeCategory">确认</el-button>
    </template>
  </el-dialog>

  <!-- Batch Tag Dialog -->
  <el-dialog v-model="tagDialogVisible" :title="tagMode === 'add' ? '批量添加标签' : '批量移除标签'" width="420px" destroy-on-close>
    <el-form label-width="80px">
      <el-form-item label="标签">
        <el-select v-model="batchTags" multiple filterable allow-create placeholder="选择或输入标签" style="width: 100%">
          <el-option v-for="t in existingTags" :key="t" :label="t" :value="t" />
        </el-select>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="tagDialogVisible = false">取消</el-button>
      <el-button type="primary" @click="handleBatchTags">确认</el-button>
    </template>
  </el-dialog>

  <!-- Batch Share Permission Dialog -->
  <el-dialog v-model="shareDialogVisible" title="批量设置共享权限" width="420px" destroy-on-close>
    <el-form label-width="80px">
      <el-form-item label="权限">
        <el-radio-group v-model="sharePermission">
          <el-radio v-for="opt in shareOptions" :key="opt.value" :value="opt.value">{{ opt.label }}</el-radio>
        </el-radio-group>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="shareDialogVisible = false">取消</el-button>
      <el-button type="primary" @click="handleSetSharePermission">确认</el-button>
    </template>
  </el-dialog>
</template>

<style scoped>
.batch-operation-bar {
  display: flex; align-items: center; gap: 8px;
  padding: 10px 16px; background: #f0f7ff;
  border: 1px solid #d9ecff; border-radius: 8px;
  margin-bottom: 16px; flex-wrap: wrap;
}
.batch-count { font-weight: 600; color: #409EFF; font-size: 13px; white-space: nowrap; }
</style>
