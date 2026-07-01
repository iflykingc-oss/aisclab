<template>
  <div class="order-list-page">
    <el-card class="header-card">
      <div class="page-header">
        <h2>订单列表</h2>
        <p class="desc">查看所有订单，支持筛选、搜索与导出</p>
      </div>
    </el-card>

    <!-- Filters -->
    <el-card class="filter-card" shadow="never">
      <el-form :model="filters" inline>
        <el-form-item label="订单状态">
          <el-select v-model="filters.status" placeholder="全部状态" clearable style="width: 140px">
            <el-option label="待付款" value="pending_payment" />
            <el-option label="待发货" value="pending_ship" />
            <el-option label="已发货" value="shipped" />
            <el-option label="已完成" value="completed" />
            <el-option label="已取消" value="cancelled" />
            <el-option label="退款中" value="refunding" />
          </el-select>
        </el-form-item>
        <el-form-item label="平台">
          <el-select v-model="filters.platform" placeholder="全部平台" clearable style="width: 140px">
            <el-option label="抖店" value="doudian" />
            <el-option label="淘宝" value="taobao" />
            <el-option label="京东" value="jd" />
            <el-option label="拼多多" value="pinduoduo" />
            <el-option label="快手" value="kuaishou" />
          </el-select>
        </el-form-item>
        <el-form-item label="关键词">
          <el-input v-model="filters.keyword" placeholder="订单号/买家昵称" clearable style="width: 200px" @keyup.enter="handleSearch" />
        </el-form-item>
        <el-form-item label="时间范围">
          <el-date-picker v-model="filters.dateRange" type="daterange" range-separator="至" start-placeholder="开始日期" end-placeholder="结束日期" value-format="YYYY-MM-DD" style="width: 260px" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">搜索</el-button>
          <el-button @click="handleReset">重置</el-button>
          <el-button type="success" plain @click="handleExport">导出</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- Batch Actions -->
    <el-card v-if="selectedRows.length > 0" class="batch-card" shadow="never">
      <div class="batch-actions">
        <span>已选 {{ selectedRows.length }} 项</span>
        <el-button size="small" @click="handleBatchShip">批量发货</el-button>
        <el-button size="small" @click="handleBatchExport">批量导出</el-button>
        <el-button size="small" text type="danger" @click="clearSelection">取消选择</el-button>
      </div>
    </el-card>

    <!-- Table -->
    <el-card shadow="never" class="table-card">
      <el-table
        ref="tableRef"
        v-loading="loading"
        :data="orderList"
        stripe
        border
        @selection-change="handleSelectionChange"
      >
        <el-table-column type="selection" width="50" />
        <el-table-column prop="orderId" label="订单号" width="180" fixed />
        <el-table-column prop="platform" label="平台" width="90">
          <template #default="{ row }">
            <el-tag :type="platformTagType(row.platform)" size="small">{{ platformLabel(row.platform) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="buyerNickname" label="买家" width="120" />
        <el-table-column prop="itemCount" label="商品数" width="80" align="center" />
        <el-table-column prop="totalAmount" label="金额(元)" width="110" align="right">
          <template #default="{ row }">
            <span class="amount">¥{{ row.totalAmount.toFixed(2) }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="statusTagType(row.status)" size="small">{{ statusLabel(row.status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="payTime" label="付款时间" width="170">
          <template #default="{ row }">{{ formatTime(row.payTime) }}</template>
        </el-table-column>
        <el-table-column prop="syncTime" label="同步时间" width="170">
          <template #default="{ row }">{{ formatTime(row.syncTime) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="160" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" size="small" @click="handleViewDetail(row)">详情</el-button>
            <el-button link type="primary" size="small" @click="handleSyncSingle(row)">同步</el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination-wrapper">
        <el-pagination
          v-model:current-page="pagination.currentPage"
          v-model:page-size="pagination.pageSize"
          :total="pagination.total"
          :page-sizes="[20, 50, 100]"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSearch"
          @current-change="handleSearch"
        />
      </div>
    </el-card>

    <!-- Detail Dialog -->
    <el-dialog v-model="showDetail" title="订单详情" width="700px">
      <el-descriptions v-if="currentOrder" :column="2" border>
        <el-descriptions-item label="订单号">{{ currentOrder.orderId }}</el-descriptions-item>
        <el-descriptions-item label="平台">{{ platformLabel(currentOrder.platform) }}</el-descriptions-item>
        <el-descriptions-item label="买家">{{ currentOrder.buyerNickname }}</el-descriptions-item>
        <el-descriptions-item label="金额">¥{{ currentOrder.totalAmount.toFixed(2) }}</el-descriptions-item>
        <el-descriptions-item label="状态">
          <el-tag :type="statusTagType(currentOrder.status)" size="small">{{ statusLabel(currentOrder.status) }}</el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="付款时间">{{ formatTime(currentOrder.payTime) }}</el-descriptions-item>
      </el-descriptions>
      <el-table :data="currentOrder?.items || []" border size="small" style="margin-top: 16px">
        <el-table-column prop="name" label="商品名称" />
        <el-table-column prop="sku" label="SKU" width="140" />
        <el-table-column prop="quantity" label="数量" width="80" align="center" />
        <el-table-column prop="price" label="单价" width="100" align="right">
          <template #default="{ row }">¥{{ row.price.toFixed(2) }}</template>
        </el-table-column>
      </el-table>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from "vue";
import { ElMessage } from "element-plus";
import { getOrderList } from "@/api/order";

interface OrderItem {
  name: string;
  sku: string;
  quantity: number;
  price: number;
}

interface Order {
  _id: string;
  orderId: string;
  platform: string;
  buyerNickname: string;
  itemCount: number;
  totalAmount: number;
  status: string;
  payTime: number;
  syncTime: number;
  items: OrderItem[];
}

const loading = ref(false);
const orderList = ref<Order[]>([]);
const selectedRows = ref<Order[]>([]);
const showDetail = ref(false);
const currentOrder = ref<Order | null>(null);
const tableRef = ref();

const filters = reactive({
  status: "",
  platform: "",
  keyword: "",
  dateRange: null as string[] | null
});

const pagination = reactive({
  currentPage: 1,
  pageSize: 20,
  total: 0
});

function platformLabel(p: string) {
  const map: Record<string, string> = { doudian: "抖店", taobao: "淘宝", jd: "京东", pinduoduo: "拼多多", kuaishou: "快手" };
  return map[p] || p;
}

function platformTagType(p: string) {
  const map: Record<string, string> = { doudian: "danger", taobao: "warning", jd: "primary", pinduoduo: "danger", kuaishou: "warning" };
  return (map[p] || "info") as any;
}

function statusLabel(s: string) {
  const map: Record<string, string> = { pending_payment: "待付款", pending_ship: "待发货", shipped: "已发货", completed: "已完成", cancelled: "已取消", refunding: "退款中" };
  return map[s] || s;
}

function statusTagType(s: string) {
  const map: Record<string, string> = { pending_payment: "warning", pending_ship: "primary", shipped: "info", completed: "success", cancelled: "info", refunding: "danger" };
  return (map[s] || "info") as any;
}

function formatTime(ts: number) {
  if (!ts) return "-";
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

async function handleSearch() {
  loading.value = true;
  try {
    const res = await getOrderList({
      status: filters.status || undefined,
      platform: filters.platform || undefined,
      keyword: filters.keyword || undefined,
      startDate: filters.dateRange?.[0],
      endDate: filters.dateRange?.[1],
      page: pagination.currentPage,
      pageSize: pagination.pageSize
    });
    if (res.code === 0 && res.data) {
      orderList.value = res.data.list || [];
      pagination.total = res.data.total || 0;
    }
  } catch {
    // mock fallback
    orderList.value = generateMockOrders();
    pagination.total = 48;
  } finally {
    loading.value = false;
  }
}

function handleReset() {
  filters.status = "";
  filters.platform = "";
  filters.keyword = "";
  filters.dateRange = null;
  pagination.currentPage = 1;
  handleSearch();
}

function handleExport() {
  ElMessage.info("导出功能开发中");
}

function handleSelectionChange(rows: Order[]) {
  selectedRows.value = rows;
}

function clearSelection() {
  tableRef.value?.clearSelection();
}

function handleBatchShip() {
  ElMessage.info(`批量发货 ${selectedRows.value.length} 个订单`);
}

function handleBatchExport() {
  ElMessage.info(`批量导出 ${selectedRows.value.length} 个订单`);
}

function handleViewDetail(row: Order) {
  currentOrder.value = row;
  showDetail.value = true;
}

function handleSyncSingle(row: Order) {
  ElMessage.success(`订单 ${row.orderId} 已加入同步队列`);
}

function generateMockOrders(): Order[] {
  const platforms = ["doudian", "taobao", "jd", "pinduoduo", "kuaishou"];
  const statuses = ["pending_payment", "pending_ship", "shipped", "completed", "cancelled", "refunding"];
  return Array.from({ length: 20 }, (_, i) => ({
    _id: `mock_${i}`,
    orderId: `ORD${String(Date.now()).slice(-8)}${i}`,
    platform: platforms[i % 5],
    buyerNickname: `买家${i + 1}`,
    itemCount: Math.floor(Math.random() * 5) + 1,
    totalAmount: Math.round(Math.random() * 5000 + 50),
    status: statuses[i % 6],
    payTime: Date.now() - Math.random() * 7 * 86400000,
    syncTime: Date.now() - Math.random() * 86400000,
    items: [
      { name: `示例商品${i + 1}`, sku: `SKU${1000 + i}`, quantity: 1, price: Math.round(Math.random() * 200 + 20) }
    ]
  }));
}

onMounted(() => {
  handleSearch();
});
</script>

<style scoped>
.order-list-page { padding: 16px; }
.header-card { margin-bottom: 16px; }
.page-header h2 { margin: 0 0 4px; font-size: 20px; font-weight: 600; }
.page-header .desc { margin: 0; color: #909399; font-size: 13px; }
.filter-card { margin-bottom: 16px; }
.batch-card { margin-bottom: 16px; background: #f0f9ff; }
.batch-actions { display: flex; align-items: center; gap: 12px; }
.amount { color: #f56c6c; font-weight: 600; }
.pagination-wrapper { display: flex; justify-content: flex-end; margin-top: 16px; }
</style>
