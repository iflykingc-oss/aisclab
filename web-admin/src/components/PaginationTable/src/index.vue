<script setup lang="ts">
/**
 * PaginationTable - 集成查询、分页、加载、空状态的表格封装
 *
 * Props:
 *   - fetchApi: 获取数据的API函数
 *   - columns: 表格列配置
 *   - searchForm: 搜索表单数据
 *   - immediate: 是否立即加载（默认true）
 *   - pageSize: 每页条数（默认20）
 *   - pageSizes: 每页条数选项
 *   - showSearch: 是否显示搜索区域（默认true）
 *   - showIndex: 是否显示序号列（默认false）
 *   - showSelection: 是否显示选择列（默认false）
 *   - rowKey: 行数据的Key（默认"id"）
 *
 * Slots:
 *   - search: 搜索表单区域
 *   - toolbar: 工具栏区域（搜索右侧）
 *   - default: 表格列定义
 *   - empty: 自定义空状态
 *   - append: 表格底部追加内容
 *
 * Exposed:
 *   - refresh(): 刷新数据
 *   - resetAndSearch(): 重置搜索并刷新
 *   - getTableData(): 获取当前表格数据
 *   - getSelectedRows(): 获取选中行
 */

defineOptions({ name: "PaginationTable" });

import { ref, reactive, onMounted, watch } from "vue";
import type { TableColumnCtx } from "element-plus";

export interface PaginationTableProps {
  /**获取数据的API函数 */
  fetchApi: (params: any) => Promise<any>;
  /**搜索表单数据 */
  searchForm?: Record<string, any>;
  /**是否立即加载 */
  immediate?: boolean;
  /**每页条数 */
  pageSize?: number;
  /**每页条数选项 */
  pageSizes?: number[];
  /**是否显示搜索区域 */
  showSearch?: boolean;
  /**是否显示序号列 */
  showIndex?: boolean;
  /**是否显示选择列 */
  showSelection?: boolean;
  /**行数据Key */
  rowKey?: string;
  /**数据映射函数（从响应中提取list和total） */
  dataMapper?: (res: any) => { list: any[]; total: number };
}

const props = withDefaults(defineProps<PaginationTableProps>(), {
  immediate: true,
  pageSize: 20,
  pageSizes: () => [10, 20, 50, 100],
  showSearch: true,
  showIndex: false,
  showSelection: false,
  rowKey: "id",
  searchForm: () => ({})
});

const emit = defineEmits<{
  (e: "search", form: Record<string, any>): void;
  (e: "reset"): void;
  (e: "selection-change", rows: any[]): void;
  (e: "load-success", data: { list: any[]; total: number }): void;
  (e: "load-error", error: any): void;
}>();

// ── State ──

const loading = ref(false);
const tableData = ref<any[]>([]);
const total = ref(0);
const currentPage = ref(1);
const currentPageSize = ref(props.pageSize);
const selectedRows = ref<any[]>([]);

// ── Methods ──

const defaultDataMapper = (res: any) => {
  const list = res?.data?.list ?? res?.list ?? [];
  const total = res?.data?.total ?? res?.total ?? list.length;
  return { list, total };
};

async function loadData() {
  loading.value = true;
  try {
    const params = {
      ...props.searchForm,
      page: currentPage.value,
      pageSize: currentPageSize.value
    };

    // 移除空值
    Object.keys(params).forEach(key => {
      if (params[key] === "" || params[key] === null || params[key] === undefined) {
        delete params[key];
      }
    });

    const res = await props.fetchApi(params);
    const mapper = props.dataMapper || defaultDataMapper;
    const { list, total: totalCount } = mapper(res);

    tableData.value = list;
    total.value = totalCount;
    selectedRows.value = [];

    emit("load-success", { list, total: totalCount });
  } catch (err: any) {
    tableData.value = [];
    total.value = 0;
    emit("load-error", err);
  } finally {
    loading.value = false;
  }
}

function handleSearch() {
  currentPage.value = 1;
  loadData();
  emit("search", { ...props.searchForm });
}

function handleReset() {
  currentPage.value = 1;
  // 重置搜索表单
  if (props.searchForm) {
    Object.keys(props.searchForm).forEach(key => {
      const val = props.searchForm[key];
      if (Array.isArray(val)) {
        props.searchForm[key] = [];
      } else if (typeof val === "number") {
        props.searchForm[key] = 0;
      } else {
        props.searchForm[key] = "";
      }
    });
  }
  loadData();
  emit("reset");
}

function handlePageChange(page: number) {
  currentPage.value = page;
  loadData();
}

function handleSizeChange(size: number) {
  currentPageSize.value = size;
  currentPage.value = 1;
  loadData();
}

function handleSelectionChange(rows: any[]) {
  selectedRows.value = rows;
  emit("selection-change", rows);
}

function refresh() {
  loadData();
}

function resetAndSearch() {
  handleReset();
}

function getTableData() {
  return tableData.value;
}

function getSelectedRows() {
  return selectedRows.value;
}

// ── Lifecycle ──

if (props.immediate) {
  onMounted(() => {
    loadData();
  });
}

// 监听搜索表单变化（可选）
// watch(() => props.searchForm, () => {
//   handleSearch();
// }, { deep: true });

// ── Expose ──

defineExpose({
  refresh,
  resetAndSearch,
  getTableData,
  getSelectedRows,
  loading,
  tableData,
  total,
  currentPage,
  currentPageSize,
  selectedRows
});
</script>

<template>
  <div class="pagination-table">
    <!-- 搜索区域 -->
    <el-card v-if="showSearch" shadow="never" class="mb-4">
      <slot name="search">
        <el-form :model="searchForm" inline @submit.prevent="handleSearch">
          <slot name="search-fields"></slot>
          <el-form-item>
            <el-button type="primary" @click="handleSearch">搜索</el-button>
            <el-button @click="handleReset">重置</el-button>
          </el-form-item>
        </el-form>
      </slot>
      <slot name="toolbar"></slot>
    </el-card>

    <!-- 表格 -->
    <el-card shadow="never">
      <el-table
        v-loading="loading"
        :data="tableData"
        :row-key="rowKey"
        border
        stripe
        @selection-change="handleSelectionChange"
      >
        <el-table-column v-if="showSelection" type="selection" width="55" />
        <el-table-column v-if="showIndex" type="index" label="序号" width="60" />
        <slot></slot>

        <!-- 自定义空状态 -->
        <template #empty>
          <slot name="empty">
            <el-empty description="暂无数据" />
          </slot>
        </template>

        <template #append>
          <slot name="append"></slot>
        </template>
      </el-table>

      <!-- 分页 -->
      <div class="mt-4 flex justify-end">
        <el-pagination
          v-model:current-page="currentPage"
          v-model:page-size="currentPageSize"
          :total="total"
          :page-sizes="pageSizes"
          layout="total, sizes, prev, pager, next, jumper"
          @current-change="handlePageChange"
          @size-change="handleSizeChange"
        />
      </div>
    </el-card>
  </div>
</template>

<style scoped>
.pagination-table {
  width: 100%;
}
</style>
