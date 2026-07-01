<template>
  <view class="cross-store-share-page">
    <view class="header">
      <text class="title">跨店共享</text>
      <text class="desc">管理与其他店铺共享的素材资源</text>
    </view>

    <view class="filter-section">
      <u-form :model="queryParams" labelWidth="60">
        <u-form-item label="店铺">
          <u-picker
            :columns="storeOptions"
            v-model="queryParams.storeId"
            placeholder="选择店铺"
            @confirm="onStoreConfirm"
          ></u-picker>
        </u-form-item>
        <u-form-item label="状态">
          <u-picker
            :columns="statusOptions"
            v-model="queryParams.shareStatus"
            placeholder="全部"
            @confirm="onStatusConfirm"
          ></u-picker>
        </u-form-item>
      </u-form>
      <u-button type="primary" @click="fetchList">查询</u-button>
    </view>

    <view class="share-list">
      <view v-if="loading" class="loading-wrap"><u-loading-icon size="36" color="#1677ff" /><text class="loading-text">加载中...</text></view>
      <view
        v-for="item in shareList"
        :key="item.id"
        class="share-item"
        @click="handleView(item)"
      >
        <view class="item-header">
          <text class="item-name">{{ item.materialName }}</text>
          <u-tag :type="statusTag(item.shareStatus)" size="mini">
            {{ statusLabel(item.shareStatus) }}
          </u-tag>
        </view>
        <view class="item-info">
          <text class="info-text">类型: {{ item.materialType }}</text>
          <text class="info-text">来源: {{ item.fromStore }}</text>
          <text class="info-text">目标: {{ item.toStore }}</text>
        </view>
        <view class="item-time">
          <text class="time-text">{{ item.createTime }}</text>
        </view>
        <view class="item-actions">
          <u-button
            v-if="item.shareStatus === 'pending'"
            type="primary"
            size="mini"
            @click.stop="handleApprove(item)"
          >审核</u-button>
          <u-button
            v-if="item.shareStatus === 'shared'"
            type="warning"
            size="mini"
            @click.stop="handleCancel(item)"
          >取消共享</u-button>
        </view>
      </view>
      <u-empty v-if="shareList.length === 0 && !loading" description="暂无共享记录"></u-empty>
    </view>

    <u-modal
      v-model:show="dialogVisible"
      title="共享审核"
      @confirm="submitReview"
      @cancel="dialogVisible = false"
    >
      <view class="review-form">
        <u-radio-group v-model="reviewForm.result">
          <u-radio name="approve" label="通过"></u-radio>
          <u-radio name="reject" label="拒绝"></u-radio>
        </u-radio-group>
        <u-textarea v-model="reviewForm.remark" placeholder="备注" :maxlength="200"></u-textarea>
      </view>
    </u-modal>
  </view>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'

interface ShareItem {
  id: string
  materialName: string
  materialType: string
  fromStore: string
  toStore: string
  shareStatus: 'shared' | 'pending' | 'rejected'
  createTime: string
}

const loading = ref(false)
const shareList = ref<ShareItem[]>([])
const dialogVisible = ref(false)
const currentRow = ref<ShareItem | null>(null)

const storeOptions = ref([
  { text: '旗舰店', value: '1' },
  { text: '朝阳门店', value: '2' },
  { text: '海淀门店', value: '3' },
])

const statusOptions = ref([
  { text: '已共享', value: 'shared' },
  { text: '待审核', value: 'pending' },
  { text: '已拒绝', value: 'rejected' },
])

const queryParams = reactive({
  storeId: '',
  shareStatus: '',
})

const reviewForm = reactive({
  result: 'approve',
  remark: '',
})

const mockData: ShareItem[] = [
  { id: '1', materialName: '春季促销海报', materialType: '海报', fromStore: '旗舰店', toStore: '朝阳门店', shareStatus: 'shared', createTime: '2026-05-01 10:30' },
  { id: '2', materialName: '产品详情页模板', materialType: '模板', fromStore: '朝阳门店', toStore: '海淀门店', shareStatus: 'pending', createTime: '2026-05-02 14:20' },
  { id: '3', materialName: '品牌Logo合集', materialType: '图片', fromStore: '旗舰店', toStore: '朝阳门店', shareStatus: 'shared', createTime: '2026-05-03 09:00' },
]

const fetchList = () => {
  loading.value = true
  setTimeout(() => {
    shareList.value = mockData
    loading.value = false
  }, 500)
}

const onStoreConfirm = (e: any) => {
  queryParams.storeId = e.value[0]
}

const onStatusConfirm = (e: any) => {
  queryParams.shareStatus = e.value[0]
}

const handleApprove = (row: ShareItem) => {
  currentRow.value = row
  reviewForm.result = 'approve'
  reviewForm.remark = ''
  dialogVisible.value = true
}

const handleCancel = (row: ShareItem) => {
  uni.showToast({ title: '已取消共享', icon: 'success' })
  fetchList()
}

const handleView = (row: ShareItem) => {
  uni.showToast({ title: row.materialName, icon: 'none' })
}

const submitReview = () => {
  uni.showToast({ title: '审核完成', icon: 'success' })
  dialogVisible.value = false
  fetchList()
}

const statusTag = (status: string) => {
  const map: Record<string, string> = { shared: 'success', pending: 'warning', rejected: 'error' }
  return map[status] || 'info'
}

const statusLabel = (status: string) => {
  const map: Record<string, string> = { shared: '已共享', pending: '待审核', rejected: '已拒绝' }
  return map[status] || status
}

onMounted(() => fetchList())
</script>

<style scoped>
.cross-store-share-page {
  padding: 24rpx;
  background-color: #f5f7fa;
  min-height: 100vh;
}
.header {
  background: #fff;
  padding: 32rpx;
  border-radius: 16rpx;
  margin-bottom: 24rpx;
}
.title {
  font-size: 36rpx;
  font-weight: bold;
  display: block;
  margin-bottom: 12rpx;
}
.desc {
  font-size: 24rpx;
  color: #909399;
}
.filter-section {
  background: #fff;
  padding: 24rpx;
  border-radius: 16rpx;
  margin-bottom: 24rpx;
}
.share-item {
  background: #fff;
  padding: 24rpx;
  border-radius: 16rpx;
  margin-bottom: 16rpx;
}
.item-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16rpx;
}
.item-name {
  font-size: 30rpx;
  font-weight: 600;
}
.item-info {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
  margin-bottom: 12rpx;
}
.info-text {
  font-size: 24rpx;
  color: #606266;
}
.item-time {
  margin-bottom: 16rpx;
}
.time-text {
  font-size: 22rpx;
  color: #909399;
}
.item-actions {
  display: flex;
  gap: 16rpx;
}
.review-form {
  padding: 24rpx 0;
}
.loading-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 120rpx 0;
}
.loading-text {
  font-size: 24rpx;
  color: #909399;
  margin-top: 16rpx;
}
</style>
