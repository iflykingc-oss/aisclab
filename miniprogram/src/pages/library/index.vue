<template>
  <view class="library-page">
    <u-navbar title="素材库" :safe-area-inset-top="true" bgColor="#fff" />

    <!-- Search bar -->
    <view class="search-bar">
      <u-search
        v-model="searchText"
        placeholder="搜索名称/标签"
        :show-action="false"
        bg-color="#f5f5f5"
        @search="onSearchConfirmed" @focus="onFocusSearch" @confirm="onSearchConfirmed"
        @change="onSearch"
      />
    </view>

    <!-- Tag filter pills -->
    <scroll-view scroll-x class="tag-scroll" :show-scrollbar="false">
      <view class="tag-pills">
        <view
          v-for="tag in categoryList"
          :key="tag"
          class="pill"
          :class="{ active: selectedCategory === tag }"
          @tap="onSelectCategory(tag)"
        >{{ tag }}</view>
      </view>
    </scroll-view>

    <!-- Quick filter chips -->
    <scroll-view scroll-x class="quick-filter-scroll" :show-scrollbar="false">
      <view class="quick-chips">
        <view
          v-for="chip in QUICK_CHIPS"
          :key="chip.key"
          class="quick-chip"
          :class="{ 'quick-chip--active': activeQuickFilter === chip.key }"
          @tap="onQuickFilter(chip.key)"
        >
          <text class="quick-chip-icon">{{ chip.icon }}</text>
          <text class="quick-chip-label">{{ chip.label }}</text>
        </view>
      </view>
    </scroll-view>

    <!--  Custom Filter Bar  -->
    <view class="filter-bar-header" @tap="filterExpanded = !filterExpanded">
      <view class="filter-bar-title">
        <text class="filter-bar-icon">🔍</text>
        <text class="filter-bar-text">高级筛选</text>
        <view v-if="customFilters.length > 0" class="filter-active-dot" />
      </view>
      <view class="filter-bar-right">
        <text v-if="customFilters.length > 0" class="filter-count">{{ customFilters.length }} </text>
        <text class="filter-chevron">{{ filterExpanded ? '▼' : '›' }}</text>
      </view>
    </view>

    <view v-if="filterExpanded" class="filter-panel">
      <!-- AND / OR toggle -->
      <view v-if="customFilters.length > 1" class="logic-toggle">
        <view
          class="logic-btn"
          :class="{ 'logic-btn--active': filterLogic === 'AND' }"
          @tap="filterLogic = 'AND'"
        >AND(全部匹配)</view>
        <view
          class="logic-btn"
          :class="{ 'logic-btn--active': filterLogic === 'OR' }"
          @tap="filterLogic = 'OR'"
        >OR(任一匹配)</view>
      </view>

      <!-- Filter rows -->
      <view
        v-for="(f, idx) in customFilters"
        :key="f.id"
        class="filter-row"
      >
        <!-- Field selector -->
        <picker
          class="filter-picker filter-picker--field"
          mode="selector"
          :range="filterFieldOptions"
          :value="filterFieldOptions.indexOf(f.field)"
          @change="onFilterFieldChange(idx, $event)"
        >
          <view class="picker-val">{{ f.field || '选择字段' }}</view>
        </picker>

        <!-- Operator selector -->
        <picker
          class="filter-picker filter-picker--op"
          mode="selector"
          :range="getOperatorsForField(f.field)"
          :value="getOperatorsForField(f.field).indexOf(f.operator)"
          @change="onFilterOpChange(idx, $event)"
        >
          <view class="picker-val">{{ f.operator || '=' }}</view>
        </picker>

        <!-- Value input -->
        <view class="filter-value-wrap">
          <template v-if="f.operator === '范围'">
            <picker
              class="filter-picker filter-picker--daterange"
              mode="selector"
              :range="DATE_RANGE_OPTIONS"
              :value="DATE_RANGE_OPTIONS.indexOf(f.value)"
              @change="onFilterDateRange(idx, $event)"
            >
              <view class="picker-val">{{ f.value || '选择范围' }}</view>
            </picker>
            <template v-if="f.value === '自定义'">
              <picker mode="date" :value="f.dateFrom" @change="e => f.dateFrom = e.detail.value">
                <view class="picker-val picker-val--sm">{{ f.dateFrom || '开始日期' }}</view>
              </picker>
              <text class="date-sep">~</text>
              <picker mode="date" :value="f.dateTo" @change="e => f.dateTo = e.detail.value">
                <view class="picker-val picker-val--sm">{{ f.dateTo || '结束日期' }}</view>
              </picker>
            </template>
          </template>
          <template v-else-if="f.operator === '范围'">
            <input
              class="filter-input filter-input--sm"
              type="digit"
              placeholder="最小值"
              :value="f.valueMin"
              @input="e => f.valueMin = e.detail.value"
            />
            <text class="date-sep">~</text>
            <input
              class="filter-input filter-input--sm"
              type="digit"
              placeholder="最大值"
              :value="f.valueMax"
              @input="e => f.valueMax = e.detail.value"
            />
          </template>
          <template v-else>
            <input
              class="filter-input"
              :type="f.field === 'price' ? 'digit' : 'text'"
              placeholder="值"
              :value="f.value"
              @input="e => f.value = e.detail.value"
            />
          </template>
        </view>

        <!-- Remove row -->
        <view class="filter-remove" @tap="removeFilter(idx)">✕</view>
      </view>

      <!-- Add filter + apply row -->
      <view class="filter-actions">
        <view class="filter-add-btn" @tap="addFilter">
          <text>+ 添加条件</text>
        </view>
        <view class="filter-apply-btn" @tap="applyCustomFilters">
          <text>应用筛选</text>
        </view>
        <view v-if="customFilters.length > 0" class="filter-clear-btn" @tap="clearCustomFilters">
          <text>清除</text>
        </view>
      </view>
    </view>
    <!--  End Custom Filter Bar  -->

    <!-- Stats + view toggle + multi-select toggle -->
    <view class="stats-row">
      <text class="stats-text">共 {{ filteredList.length }} 条</text>
      <view class="stats-right">
        <!-- 视图切换 -->
        <view class="view-toggle" @tap="toggleViewMode">
          <text class="view-toggle-icon">{{ viewMode === 'grid' ? '☷' : '⊞' }}</text>
        </view>
        <text v-if="selectedIds.length > 0" class="selected-hint">已选 {{ selectedIds.length }} 项</text>
        <u-button size="mini" type="primary" plain @tap="toggleSelectMode">
          {{ selectMode ? '取消选择' : '多选' }}
        </u-button>
      </view>
    </view>

    <!-- Masonry waterfall (CSS columns) -->
    <scroll-view
      scroll-y
      class="masonry-scroll"
      :refresher-enabled="true"
      :refresher-triggered="refreshing"
      @refresherrefresh="onPullRefresh"
      @scrolltolower="onLoadMore"
      refresher-background="#f5f5f5"
    >
      <view v-if="loading && displayList.length === 0" class="loading-center">
        <u-loading-icon size="36" color="#1677ff" />
        <text class="loading-text">加载中...</text>
      </view>

      <view v-else-if="!loading && filteredList.length === 0" class="empty-state">
        <u-empty mode="data" text="暂无素材" :icon-size="80" />
        <u-button type="primary" size="small" @tap="goCapture" style="margin-top:16rpx">去录入</u-button>
      </view>

      <!-- 列表视图 -->
      <view v-else-if="viewMode === 'list'" class="list-view">
        <view
          v-for="item in displayList"
          :key="item._id || item.id"
          class="list-item"
          :class="{ 'list-item--selected': isSelected(item) }"
          @tap="onCardTap(item)"
          @longpress="onCardLongPress(item)"
        >
          <view v-if="selectMode" class="list-select-badge">
            <view class="check-circle" :class="{ checked: isSelected(item) }">
              <text v-if="isSelected(item)" class="check-icon">?</text>
            </view>
          </view>
          <view class="list-item-img-wrap">
            <image v-if="item.image_urls && item.image_urls.thumbnail || item.image_url" :src="(item.image_urls && item.image_urls.thumbnail) || item.image_url" class="list-item-img" mode="aspectFill" lazy-load />
            <view v-else class="list-item-img-placeholder">
              <text class="placeholder-icon">📷</text>
            </view>
          </view>
          <view class="list-item-body">
            <text class="list-item-name">{{ item.name }}</text>
            <text class="list-item-price">¥{{ Number(item.price || 0).toFixed(2) }}</text>
            <view class="list-item-tags">
              <text v-for="tag in (item.tags || []).slice(0, 3)" :key="tag" class="tag-chip">{{ tag }}</text>
            </view>
            <view class="list-item-status">
              <view class="status-dot" :class="'status-dot--' + (item.status || 'pending')" />
              <text class="status-text">{{ statusLabel(item.status) }}</text>
            </view>
          </view>
          <view class="list-item-actions">
            <view class="fav-btn-sm" :class="{ 'fav-btn-sm--active': isFavorite(item._id || item.id) }" @tap.stop="onFavorite(item)">
              <text class="fav-icon-sm">{{ isFavorite(item._id || item.id) ? '★' : '☆' }}</text>
            </view>
          </view>
        </view>
      </view>

      <!-- 2-column masonry (网格视图) -->
      <view v-else class="masonry-wrap">
        <!-- Left column -->
        <view class="masonry-col">
          <view
            v-for="item in leftCol"
            :key="item._id || item.id"
            class="material-card"
            :class="{ 'material-card--selected': isSelected(item) }"
            @tap="onCardTap(item)"
            @longpress="onCardLongPress(item)"
          >
            <view v-if="selectMode" class="select-badge">
              <view class="check-circle" :class="{ checked: isSelected(item) }">
                <text v-if="isSelected(item)" class="check-icon">✓</text>
              </view>
            </view>
            <!-- Favorite button -->
            <view class="fav-btn" :class="{ 'fav-btn--active': isFavorite(item._id || item.id) }" @tap.stop="onFavorite(item)">
              <text class="fav-icon">{{ isFavorite(item._id || item.id) ? '★' : '☆' }}</text>
            </view>

            <!-- Expiry badge -->
            <view v-if="expiryBadge(item)" class="expiry-badge" :class="expiryBadgeClass(item)">
              {{ expiryBadge(item) }}
            </view>

            <view v-if="item.image_urls && item.image_urls.thumbnail || item.image_url" class="card-img-wrap">
              <image :src="(item.image_urls && item.image_urls.thumbnail) || item.image_url" class="card-img" mode="widthFix" lazy-load />
            </view>
            <view v-else class="card-img-placeholder">
              <text class="placeholder-icon">📷</text>
            </view>

            <view class="card-body">
              <text class="card-name">{{ item.name }}</text>
              <text class="card-price">¥{{ Number(item.price || 0).toFixed(2) }}</text>
              <view class="card-tags">
                <text
                  v-for="tag in (item.tags || []).slice(0, 2)"
                  :key="tag"
                  class="tag-chip"
                >{{ tag }}</text>
              </view>
              <view class="card-status-row">
                <view class="status-dot" :class="'status-dot--' + (item.status || 'pending')" />
                <text class="status-text">{{ statusLabel(item.status) }}</text>
              </view>
            </view>
          </view>
        </view>

        <!-- Right column -->
        <view class="masonry-col">
          <view
            v-for="item in rightCol"
            :key="item._id || item.id"
            class="material-card"
            :class="{ 'material-card--selected': isSelected(item) }"
            @tap="onCardTap(item)"
            @longpress="onCardLongPress(item)"
          >
            <view v-if="selectMode" class="select-badge">
              <view class="check-circle" :class="{ checked: isSelected(item) }">
                <text v-if="isSelected(item)" class="check-icon">✓</text>
              </view>
            </view>
            <!-- Favorite button -->
            <view class="fav-btn" :class="{ 'fav-btn--active': isFavorite(item._id || item.id) }" @tap.stop="onFavorite(item)">
              <text class="fav-icon">{{ isFavorite(item._id || item.id) ? '★' : '☆' }}</text>
            </view>

            <!-- Expiry badge -->
            <view v-if="expiryBadge(item)" class="expiry-badge" :class="expiryBadgeClass(item)">
              {{ expiryBadge(item) }}
            </view>

            <view v-if="item.image_urls && item.image_urls.thumbnail || item.image_url" class="card-img-wrap">
              <image :src="(item.image_urls && item.image_urls.thumbnail) || item.image_url" class="card-img" mode="widthFix" lazy-load />
            </view>
            <view v-else class="card-img-placeholder">
              <text class="placeholder-icon">📷</text>
            </view>

            <view class="card-body">
              <text class="card-name">{{ item.name }}</text>
              <text class="card-price">¥{{ Number(item.price || 0).toFixed(2) }}</text>
              <view class="card-tags">
                <text
                  v-for="tag in (item.tags || []).slice(0, 2)"
                  :key="tag"
                  class="tag-chip"
                >{{ tag }}</text>
              </view>
              <view class="card-status-row">
                <view class="status-dot" :class="'status-dot--' + (item.status || 'pending')" />
                <text class="status-text">{{ statusLabel(item.status) }}</text>
              </view>
            </view>
          </view>
        </view>
      </view>

      <view v-if="hasMore && displayList.length > 0" class="load-more">
        <u-loading-icon v-if="loadingMore" size="24" />
        <text v-else class="load-more-text" @tap="onLoadMore">加载更多</text>
      </view>
      <view v-else-if="!hasMore && displayList.length >= PAGE_SIZE" class="load-more">
        <text class="no-more-text">已显示全部</text>
      </view>
    </scroll-view>

    <!-- Bottom action bar (normal mode) -->
    <view v-if="!selectMode" class="action-bar action-bar--normal">
      <u-button size="small" type="primary"  icon="photo"     @tap="goCapture">录入</u-button>
      <u-button size="small" type="success"  icon="file-text" @tap="onExportExcel">Excel</u-button>
      <u-button size="small" type="warning"  icon="download"  @tap="onImportExcel"></u-button>
      <u-button size="small" type="info"     icon="grid"      @tap="goDashboard">看板</u-button>
    </view>

    <!-- Bottom action bar (batch mode) -->
    <view v-else class="action-bar action-bar--batch">
      <u-button size="small" type="error"   @tap="onBatchDelete"       :disabled="selectedIds.length === 0">删除({{ selectedIds.length }})</u-button>
      <u-button size="small" type="warning" @tap="onBatchChangeStatus"  :disabled="selectedIds.length === 0">状态</u-button>
      <u-button size="small" type="success" @tap="onBatchExport"        :disabled="selectedIds.length === 0">导出</u-button>
      <u-button size="small" type="primary" @tap="onBatchPublish"       :disabled="selectedIds.length === 0">发布</u-button>
    </view>

    <!-- Import progress -->
    <view v-if="importProgress > 0 && importProgress < 100" class="import-progress">
      <text class="progress-label">导入进度 {{ importProgress }}%</text>
      <u-line-progress :percentage="importProgress" height="8" active-color="#1677ff" />
    </view>

    <!-- Detail popup (bottom sheet) -->
    <u-popup v-model:show="detailShow" mode="bottom" border-radius="20" safe-area-inset-bottom>
      <view v-if="detailItem" class="detail-popup">
        <view class="detail-header">
          <text class="detail-name">{{ detailItem.name }}</text>
          <u-icon name="close" size="22" @tap="detailShow = false" />
        </view>
        <text class="detail-price">¥{{ Number(detailItem.price || 0).toFixed(2) }}</text>

        <!-- Expiry badge in detail -->
        <view v-if="expiryBadge(detailItem)" class="detail-expiry-badge" :class="expiryBadgeClass(detailItem)">
          {{ expiryBadge(detailItem) }}
        </view>

        <view class="detail-tags">
          <u-tag
            v-for="tag in (detailItem.tags || [])"
            :key="tag"
            :text="tag"
            type="primary"
            plain
            size="mini"
            style="margin: 4rpx"
          />
        </view>

        <view class="detail-status">
          状态<u-tag :text="statusLabel(detailItem.status)" :type="statusType(detailItem.status)" size="mini" />
        </view>

        <view v-if="(detailItem.custom_fields || []).length > 0" class="detail-custom">
          <view v-for="cf in detailItem.custom_fields" :key="cf.key" class="cf-row">
            <text class="cf-key">{{ cf.key }}</text>
            <text class="cf-val">{{ cf.value }}</text>
          </view>
        </view>

        <view v-if="relatedProducts.length > 0" class="related-section">
          <text class="section-title">商品</text>
          <scroll-view scroll-x>
            <view class="related-list">
              <view
                v-for="rel in relatedProducts"
                :key="rel._id || rel.id"
                class="related-card"
                @tap="viewItem(rel)"
              >
                <text class="related-name">{{ rel.name }}</text>
                <text class="related-price">¥{{ Number(rel.price || 0).toFixed(2) }}</text>
              </view>
            </view>
          </scroll-view>
        </view>

        <view class="detail-actions">
          <u-button size="small" type="primary" @tap="goCopywriting(detailItem)">文案</u-button>
          <u-button size="small" type="warning" @tap="goPoster(detailItem)">海报</u-button>
          <u-button size="small" type="info"    @tap="goNineGrid(detailItem)">九宫格</u-button>
          <u-button size="small" type="success" @tap="goPublish(detailItem)">发布</u-button>
          <u-button size="small" type="info"    @tap="goQuoteSheet(detailItem)">报价单</u-button>
          <u-button size="small" type="error"   plain @tap="deleteItem(detailItem)">删除</u-button>
        </view>
      </view>
    </u-popup>

    <custom-tabbar :current="2" />
  
<!-- Hidden canvas for image export -->
<canvas canvas-id="exportCanvas" style="width:750px;height:2000px;position:fixed;left:-9999px;top:-9999px" />
</view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { onShow, onShareAppMessage, onShareTimeline } from '@dcloudio/uni-app'
import { getMaterials, deleteMaterial, updateMaterial, batchUpdate , toggleFavorite, isFavorite, getSearchHistory, addToSearchHistory, clearSearchHistory } from '@/utils/cloud.js'
import { exportReport, importFromExcel, exportAsImage } from '@/utils/excel.js'
import { findRelatedProducts } from '@/utils/product-graph.js'
import { checkPermission, getCurrentRole } from '@/utils/permissions.js'

//  Constants 
const PAGE_SIZE    = 20
const STATUS_MAP   = { active: '已上架', pending: '待审核', archived: '已下架' }
const STATUS_TYPES = { active: 'success', pending: 'warning', archived: 'error' }
const DAY_MS       = 86400000

const QUICK_CHIPS = [
  { key: 'expiring_soon', icon: '⏰', label: '临期(7天)' },
  { key: 'expired',       icon: '⚠️', label: '已过期' },
  { key: 'low_stock',     icon: '📦', label: '低库存' },
  { key: 'active',        icon: '✅', label: '已上架' },
  { key: 'pending',       icon: '⏳', label: '待审核' },
  { key: 'archived',      icon: '📤', label: '已下架' },
]

const TEXT_OPS         = ['包含', '不包含', '等于']
const NUMBER_OPS       = ['等于', '大于', '小于', '数值范围']
const DATE_OPS         = ['范围']
const DATE_RANGE_OPTIONS = ['今天', '近7天', '近30天', '自定义']

const BASE_FIELD_OPS = {
  'name':        TEXT_OPS,
  'price':       NUMBER_OPS,
  'tags':        TEXT_OPS,
  'status':      TEXT_OPS,
  'expiry_date': DATE_OPS,
  'created_at':  DATE_OPS,
}

//  State 
const allList           = ref([])
const loading           = ref(true)
const refreshing        = ref(false)
const loadingMore       = ref(false)
const searchText        = ref('')
const selectedCategory  = ref('全部')
const categoryList      = ref(['全部'])
const selectMode        = ref(false)
const selectedIds       = ref([])
const importProgress    = ref(0)
const page              = ref(1)
const activeQuickFilter = ref('')
const viewMode         = ref('grid')  // 'grid' | 'list'
const showFavorites    = ref(false)
const showSearchHistory = ref(false)
const searchHistory    = ref<string[]>([])

const detailShow      = ref(false)
const detailItem      = ref(null)
const relatedProducts = ref([])

//  Custom filter state 
const filterExpanded   = ref(false)
const filterLogic      = ref('AND')
const customFilters    = ref([])
const appliedFilters   = ref([])
const discoveredFields = ref([])

let _filterIdSeq = 0
function _newFilter() {
  return { id: ++_filterIdSeq, field: '', operator: '', value: '', valueMin: '', valueMax: '', dateFrom: '', dateTo: '' }
}

const filterFieldOptions = computed(() => {
  const base   = Object.keys(BASE_FIELD_OPS)
  const custom = discoveredFields.value.filter(k => !base.includes(k))
  return [...base, ...custom]
})

function getOperatorsForField(field) {
  if (!field) return TEXT_OPS
  return BASE_FIELD_OPS[field] || TEXT_OPS
}

function discoverCustomFields(list) {
  const keys = new Set()
  list.forEach(item => (item.custom_fields || []).forEach(cf => { if (cf.key) keys.add(cf.key) }))
  discoveredFields.value = [...keys]
}

//  Filter actions 
function addFilter() {
  customFilters.value.push(_newFilter())
  filterExpanded.value = true
}

function removeFilter(idx) {
  customFilters.value.splice(idx, 1)
  if (customFilters.value.length === 0) appliedFilters.value = []
}

function applyCustomFilters() {
  appliedFilters.value = JSON.parse(JSON.stringify(customFilters.value))
  filterExpanded.value = false
  page.value = 1
}

function clearCustomFilters() {
  customFilters.value  = []
  appliedFilters.value = []
  page.value = 1
}

function onFilterFieldChange(idx, e) {
  const field = filterFieldOptions.value[Number(e.detail.value)]
  customFilters.value[idx].field    = field
  customFilters.value[idx].operator = getOperatorsForField(field)[0]
  customFilters.value[idx].value    = ''
}

function onFilterOpChange(idx, e) {
  const ops = getOperatorsForField(customFilters.value[idx].field)
  customFilters.value[idx].operator = ops[Number(e.detail.value)]
  customFilters.value[idx].value    = ''
}

function onFilterDateRange(idx, e) {
  customFilters.value[idx].value = DATE_RANGE_OPTIONS[Number(e.detail.value)]
}

//  Quick filters 
function onQuickFilter(key) {
  if (key === 'favorites') {
    showFavorites.value = !showFavorites.value
    activeQuickFilter.value = showFavorites.value ? 'favorites' : 'all'
    return
  }
  activeQuickFilter.value = activeQuickFilter.value === key ? '' : key
  page.value = 1
}

//  Expiry helpers 
function _getExpiryDate(item) {
  if (item.expiry_date) return item.expiry_date
  const cf = (item.custom_fields || []).find(f =>
    ['expiry_date', '到期日', '有效期', '保质期'].includes(f.key)
  )
  return cf ? cf.value : null
}

function _daysUntilExpiry(item) {
  const raw = _getExpiryDate(item)
  if (!raw) return null
  const expMs = new Date(raw).getTime()
  if (isNaN(expMs)) return null
  return Math.ceil((expMs - Date.now()) / DAY_MS)
}

function expiryBadge(item) {
  const days = _daysUntilExpiry(item)
  if (days === null) return ''
  if (days < 0)   return '已过期'
  if (days === 0) return '今天到期'
  if (days <= 7)  return days + '天后到期'
  return ''
}

function expiryBadgeClass(item) {
  const days = _daysUntilExpiry(item)
  if (days === null) return ''
  if (days < 0)  return 'expiry-badge--expired'
  if (days <= 7) return 'expiry-badge--warning'
  return ''
}

//  Match a single custom filter row 
function _startOfDay(ms) {
  const d = new Date(ms)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

function _getItemField(item, field) {
  if (field === 'created_at') return item.createdAt || item.created_at || ''
  if (item[field] !== undefined) return item[field]
  const cf = (item.custom_fields || []).find(c => c.key === field)
  return cf ? cf.value : ''
}

function _matchFilter(item, f) {
  if (!f.field || !f.operator) return true
  const val = _getItemField(item, f.field)

  if (f.operator === '范围') {
    const ms  = val ? new Date(String(val)).getTime() : 0
    if (!ms) return false
    const now = Date.now()
    if (f.value === '今天')  return ms >= _startOfDay(now) && ms <= now
    if (f.value === '近7天') return ms >= now - 7 * DAY_MS && ms <= now
    if (f.value === '近30天') return ms >= now - 30 * DAY_MS && ms <= now
    if (f.value === '自定义') {
      const from = f.dateFrom ? new Date(f.dateFrom).getTime() : 0
      const to   = f.dateTo   ? new Date(f.dateTo).getTime() + DAY_MS - 1 : Infinity
      return ms >= from && ms <= to
    }
    return true
  }

  if (f.operator === '数值范围') {
    const n   = parseFloat(val)
    const min = parseFloat(f.valueMin)
    const max = parseFloat(f.valueMax)
    if (isNaN(n)) return false
    if (!isNaN(min) && n < min) return false
    if (!isNaN(max) && n > max) return false
    return true
  }

  const sv = String(val || '').toLowerCase()
  const sf = String(f.value || '').toLowerCase()
  const nv = parseFloat(val)
  const nf = parseFloat(f.value)

  if (f.operator === '包含') return sv.includes(sf)
  if (f.operator === '不包含') return !sv.includes(sf)
  if (f.operator === '等于') return sv === sf
  if (f.operator === '大于') return !isNaN(nv) && !isNaN(nf) && nv > nf
  if (f.operator === '小于') return !isNaN(nv) && !isNaN(nf) && nv < nf
  return true
}

//  Computed 
const filteredList = computed(() => {
  let list = allList.value

  if (selectedCategory.value && selectedCategory.value !== '全部') {
    list = list.filter(item =>
      (item.tags || []).includes(selectedCategory.value) ||
      STATUS_MAP[item.status] === selectedCategory.value
    )
  }

  const kw = searchText.value.trim().toLowerCase()
  if (kw) {
    list = list.filter(item =>
      (item.name || '').toLowerCase().includes(kw) ||
      (item.tags || []).some(t => t.toLowerCase().includes(kw))
    )
  }

  if (activeQuickFilter.value) {
    const qf = activeQuickFilter.value
    if (qf === 'expiring_soon') {
      list = list.filter(item => { const d = _daysUntilExpiry(item); return d !== null && d >= 0 && d <= 7 })
    } else if (qf === 'expired') {
      list = list.filter(item => { const d = _daysUntilExpiry(item); return d !== null && d < 0 })
    } else if (qf === 'low_stock') {
      list = list.filter(item => {
        const cf = (item.custom_fields || []).find(f =>
          ['', 'stock', 'quantity', '库存'].includes(f.key)
        )
        return cf && parseFloat(cf.value) < 10
      })
    } else if (['active', 'pending', 'archived'].includes(qf)) {
      list = list.filter(item => item.status === qf)
    }
  }

  if (appliedFilters.value.length > 0) {
    const logic = filterLogic.value
    list = list.filter(item =>
      logic === 'OR'
        ? appliedFilters.value.some(f => _matchFilter(item, f))
        : appliedFilters.value.every(f => _matchFilter(item, f))
    )
  }

  return list
})

const displayList = computed(() => filteredList.value.slice(0, page.value * PAGE_SIZE))
const hasMore     = computed(() => displayList.value.length < filteredList.value.length)
const leftCol     = computed(() => displayList.value.filter((_, i) => i % 2 === 0))
const rightCol    = computed(() => displayList.value.filter((_, i) => i % 2 === 1))

//  Lifecycle 
onMounted(async () => {
  await loadMaterials()
  uni.$on('material_updated', loadMaterials)
})

onUnmounted(() => {
  uni.$off('material_updated', loadMaterials)
})

onShow(() => loadMaterials())

//  Data 
async function loadMaterials() {
  loading.value = true
  try {
    const list = await getMaterials()
    allList.value = list || []
    buildCategoryList()
    discoverCustomFields(allList.value)
    page.value = 1
  } catch (e) {
    console.error('[library] loadMaterials error:', e)
    uni.showToast({ title: '加载失败', icon: 'none' })
  } finally {
    loading.value    = false
    refreshing.value = false
  }
}

function buildCategoryList() {
  const tagSet = new Set()
  allList.value.forEach(item => (item.tags || []).forEach(t => tagSet.add(t)))
  categoryList.value = ['全部', '已上架', '待审核', '已下架', ...tagSet]
}

async function onPullRefresh() {
  refreshing.value = true
  await loadMaterials()
}

function onLoadMore() {
  if (!hasMore.value || loadingMore.value) return
  loadingMore.value = true
  setTimeout(() => { page.value++; loadingMore.value = false }, 300)
}


function onHistoryTap(word) {
  searchText.value = word
  showSearchHistory.value = false
  onSearch()
}

function onClearHistory() {
  clearSearchHistory()
  searchHistory.value = []
  uni.showToast({ title: '已清空搜索历史', icon: 'none' })
}

function onFocusSearch() {
  searchHistory.value = getSearchHistory()
  showSearchHistory.value = true
}

function onSearchConfirmed() {
  showSearchHistory.value = false
  onSearch()
}

function onSearch()             { page.value = 1 }
function onSelectCategory(cat) { selectedCategory.value = cat; page.value = 1 }


function onFavorite(item) {
  toggleFavorite(item._id || item.id)
  uni.showToast({ title: isFavorite(item._id || item.id) ? '已收藏' : '已取消收藏', icon: 'none' })
}

function onCardTap(item) {
  if (selectMode.value) toggleSelect(item._id || item.id)
  else viewItem(item)
}

function onCardLongPress(item) {
  if (!selectMode.value) selectMode.value = true
  toggleSelect(item._id || item.id)
}

function toggleSelectMode() {
  selectMode.value = !selectMode.value
  if (!selectMode.value) selectedIds.value = []
}

function toggleViewMode() {
  viewMode.value = viewMode.value === 'grid' ? 'list' : 'grid'
}

function toggleSelect(id) {
  const idx = selectedIds.value.indexOf(id)
  if (idx >= 0) selectedIds.value.splice(idx, 1)
  else selectedIds.value.push(id)
}

function isSelected(item) { return selectedIds.value.includes(item._id || item.id) }

function viewItem(item) {
  detailItem.value      = item
  detailShow.value      = true
  relatedProducts.value = findRelatedProducts(item._id || item.id, filteredList.value, 4)
}

function statusLabel(s) { return STATUS_MAP[s] || '待审核' }
function statusType(s)  { return STATUS_TYPES[s] || 'warning' }

async function deleteItem(item) {
  const role = getCurrentRole()
  if (!checkPermission(role, 'delete_material')) {
    uni.showToast({ title: '权限不足，无法删除', icon: 'none' })
    return
  }
  const id = item._id || item.id
  const ok = await _confirm('确认删除', `确认删除「${item.name}」？`)
  if (!ok) return
  await deleteMaterial(id)
  uni.$emit('material_updated')
  detailShow.value = false
  await loadMaterials()
  uni.showToast({ title: '已删除', icon: 'success' })
}

async function onBatchDelete() {
  if (!selectedIds.value.length) return
  const role = getCurrentRole()
  if (!checkPermission(role, 'delete_material')) {
    uni.showToast({ title: '权限不足，无法删除', icon: 'none' })
    return
  }
  const ok = await _confirm('确认删除', `确认删除 ${selectedIds.value.length} 条素材`)
  if (!ok) return
  uni.showLoading({ title: '删除中...' })
  for (const id of selectedIds.value) { try { await deleteMaterial(id) } catch (_) {} }
  uni.hideLoading()
  selectedIds.value = []
  selectMode.value  = false
  uni.$emit('material_updated')
  await loadMaterials()
  uni.showToast({ title: '已删除', icon: 'success' })
}

async function onBatchChangeStatus() {
  if (!selectedIds.value.length) return
  const role = getCurrentRole()
  if (!checkPermission(role, 'batch_edit')) {
    uni.showToast({ title: '权限不足，无编辑权限', icon: 'none' })
    return
  }
  const newStatus = await _showStatusPicker()
  if (!newStatus) return
  uni.showLoading({ title: '更新中...' })
  await batchUpdate(selectedIds.value, { status: newStatus })
  uni.hideLoading()
  selectedIds.value = []
  selectMode.value  = false
  uni.$emit('material_updated')
  await loadMaterials()
  uni.showToast({ title: '已更新', icon: 'success' })
}

async function onBatchExport() {
  if (!selectedIds.value.length) return
  const role = getCurrentRole()
  if (!checkPermission(role, 'export_excel')) {
    uni.showToast({ title: '权限不足，无批量编辑权限', icon: 'none' })
    return
  }
  const selected = filteredList.value.filter(item => selectedIds.value.includes(item._id || item.id))
  await exportReport(selected)
}

function onBatchPublish() {
  if (!selectedIds.value.length) return
  const selected = filteredList.value.filter(item => selectedIds.value.includes(item._id || item.id))
  if (selected.length === 1) goPublish(selected[0])
  else uni.showToast({ title: '请选择单个商品', icon: 'none' })
}

async function onExportExcel() {
  const role = getCurrentRole()
  if (!checkPermission(role, 'export_excel')) {
    uni.showToast({ title: '权限不足，无批量编辑权限', icon: 'none' })
    return
  }
  await exportReport(filteredList.value)
}

async function onImportExcel() {
  importProgress.value = 1
  try {
    await importFromExcel((done, total) => { importProgress.value = Math.round((done / total) * 100) })
    await loadMaterials()
  } catch (e) {
    console.error('[library] import error:', e)
  } finally {
    setTimeout(() => { importProgress.value = 0 }, 1500)
  }
}

function goCapture()  { uni.navigateTo({ url: '/pages/index/index' }) }
function goDashboard(){ uni.navigateTo({ url: '/pages/dashboard/index' }) }

function goCopywriting(item) {
  uni.setStorageSync('poster_selection', item)
  uni.navigateTo({ url: '/pages/copywriting/index' })
  detailShow.value = false
}
function goPoster(item) {
  uni.setStorageSync('poster_selection', item)
  uni.navigateTo({ url: '/pages/poster/index' })
  detailShow.value = false
}
function goNineGrid(item) {
  uni.setStorageSync('poster_selection', [item])
  uni.navigateTo({ url: '/pages/nine-grid/index' })
  detailShow.value = false
}
function goPublish(item) {
  uni.setStorageSync('poster_selection', item)
  uni.navigateTo({ url: '/pages/publish-resource/index' })
  detailShow.value = false
}
function goQuoteSheet(item) {
  uni.setStorageSync('poster_selection', [item])
  uni.navigateTo({ url: '/pages/quote-sheet/index' })
  detailShow.value = false
}

function _confirm(title, content) {
  return new Promise(resolve => {
    uni.showModal({ title, content, success: r => resolve(r.confirm), fail: () => resolve(false) })
  })
}
function _showStatusPicker() {
  return new Promise(resolve => {
    uni.showActionSheet({
      itemList: ['设为已上架', '设为待审核', '设为已下架'],
      success: r => resolve({ 0: 'active', 1: 'pending', 2: 'archived' }[r.tapIndex] || null),
      fail: () => resolve(null),
    })
  })
}


onShareAppMessage(() => {
  return {
    title: '素材库 - AI 素材管家',
    path: '/pages/library/index'
  }
})


onShareTimeline(() => {
  return {
    title: 'AI 素材管家 - 智能素材管理',
    query: 'from=library'
  };
});
</script>

<style lang="scss" scoped>
.library-page {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background: #f5f5f5;
}

.search-bar {
  padding: 12rpx 20rpx;
  background: #fff;
}

.tag-scroll {
  background: #fff;
  padding: 0 20rpx 12rpx;
  white-space: nowrap;
}
.tag-pills {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 12rpx;
}
.pill {
  display: inline-block;
  padding: 8rpx 24rpx;
  border-radius: 40rpx;
  background: #f0f0f0;
  color: #666;
  font-size: 24rpx;
  white-space: nowrap;
  &.active {
    background: #1677ff;
    color: #fff;
  }
}

/* Quick chips */
.quick-filter-scroll {
  background: #fff;
  padding: 0 20rpx 14rpx;
  border-bottom: 1rpx solid #f0f0f0;
  white-space: nowrap;
}
.quick-chips {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 10rpx;
}
.quick-chip {
  display: inline-flex;
  align-items: center;
  gap: 6rpx;
  padding: 8rpx 20rpx;
  border-radius: 40rpx;
  background: #f5f5f5;
  border: 1rpx solid #e8e8e8;
  white-space: nowrap;
  &--active {
    background: #e6f0ff;
    border-color: #1677ff;
    .quick-chip-label { color: #1677ff; }
  }
}
.quick-chip-icon  { font-size: 22rpx; }
.quick-chip-label { font-size: 22rpx; color: #666; }

/* Filter bar */
.filter-bar-header {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  padding: 14rpx 24rpx;
  background: #fff;
  border-bottom: 1rpx solid #f0f0f0;
}
.filter-bar-title {
  display: flex;
  align-items: center;
  gap: 8rpx;
}
.filter-bar-icon  { font-size: 26rpx; }
.filter-bar-text  { font-size: 26rpx; color: #333; font-weight: 500; }
.filter-active-dot {
  width: 14rpx;
  height: 14rpx;
  border-radius: 50%;
  background: #1677ff;
}
.filter-bar-right {
  display: flex;
  align-items: center;
  gap: 12rpx;
}
.filter-count   { font-size: 22rpx; color: #1677ff; }
.filter-chevron { font-size: 20rpx; color: #999; }

.filter-panel {
  background: #fafafa;
  border-bottom: 1rpx solid #e8e8e8;
  padding: 16rpx 20rpx;
}

.logic-toggle {
  display: flex;
  flex-direction: row;
  gap: 12rpx;
  margin-bottom: 16rpx;
}
.logic-btn {
  padding: 8rpx 24rpx;
  border-radius: 30rpx;
  border: 1rpx solid #d9d9d9;
  font-size: 22rpx;
  color: #666;
  background: #fff;
  &--active {
    background: #1677ff;
    border-color: #1677ff;
    color: #fff;
  }
}

.filter-row {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 10rpx;
  margin-bottom: 14rpx;
}

.filter-picker {
  background: #fff;
  border: 1rpx solid #d9d9d9;
  border-radius: 8rpx;
  padding: 10rpx 14rpx;
  &--field     { flex: 2; min-width: 0; }
  &--op        { flex: 1.2; min-width: 0; }
  &--daterange { flex: 2; min-width: 0; }
}
.picker-val {
  font-size: 22rpx;
  color: #333;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  &--sm { font-size: 20rpx; }
}

.filter-value-wrap {
  flex: 2;
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 6rpx;
  min-width: 0;
}
.filter-input {
  flex: 1;
  background: #fff;
  border: 1rpx solid #d9d9d9;
  border-radius: 8rpx;
  padding: 10rpx 14rpx;
  font-size: 22rpx;
  color: #333;
  min-width: 0;
  &--sm { padding: 8rpx 10rpx; font-size: 20rpx; }
}
.date-sep { font-size: 22rpx; color: #999; flex-shrink: 0; }

.filter-remove {
  width: 44rpx;
  height: 44rpx;
  border-radius: 50%;
  background: #ffe6e6;
  color: #e53935;
  font-size: 22rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.filter-actions {
  display: flex;
  flex-direction: row;
  gap: 12rpx;
  margin-top: 4rpx;
  flex-wrap: wrap;
}
.filter-add-btn {
  padding: 12rpx 28rpx;
  border-radius: 8rpx;
  border: 1rpx dashed #1677ff;
  color: #1677ff;
  font-size: 24rpx;
  background: #fff;
}
.filter-apply-btn {
  padding: 12rpx 28rpx;
  border-radius: 8rpx;
  background: #1677ff;
  color: #fff;
  font-size: 24rpx;
}
.filter-clear-btn {
  padding: 12rpx 28rpx;
  border-radius: 8rpx;
  border: 1rpx solid #d9d9d9;
  color: #999;
  font-size: 24rpx;
  background: #fff;
}

/* Stats row */
.stats-row {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  padding: 10rpx 24rpx;
  background: #fff;
  border-bottom: 1rpx solid #f0f0f0;
  margin-bottom: 2rpx;
}
.stats-text    { font-size: 24rpx; color: #999; }
.stats-right   { display: flex; align-items: center; gap: 16rpx; }
.selected-hint { font-size: 24rpx; color: #1677ff; }

/* 视图切换按钮 */
.view-toggle {
  width: 56rpx;
  height: 56rpx;
  border-radius: 10rpx;
  background: #f0f0f0;
  display: flex;
  align-items: center;
  justify-content: center;
}
.view-toggle:active { background: #e0e0e0; }
.view-toggle-icon { font-size: 28rpx; color: #555; }

.masonry-scroll { flex: 1; overflow: hidden; }
.masonry-wrap {
  display: flex;
  flex-direction: row;
  gap: 12rpx;
  padding: 12rpx;
  align-items: flex-start;
}
.masonry-col {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 12rpx;
  min-width: 0;
}

/* 列表视图 */
.list-view {
  padding: 12rpx;
}
.list-item {
  display: flex;
  flex-direction: row;
  align-items: center;
  background: #fff;
  border-radius: 16rpx;
  padding: 16rpx;
  margin-bottom: 12rpx;
  box-shadow: 0 2rpx 10rpx rgba(0,0,0,0.06);
  position: relative;
  transition: all 0.15s;
  &--selected { box-shadow: 0 0 0 3rpx #1677ff; }
  &:active { opacity: 0.88; }
}
.list-select-badge {
  margin-right: 12rpx;
  flex-shrink: 0;
}
.list-item-img-wrap {
  width: 140rpx;
  height: 140rpx;
  border-radius: 12rpx;
  overflow: hidden;
  flex-shrink: 0;
  background: #f0f4ff;
}
.list-item-img { width: 100%; height: 100%; }
.list-item-img-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}
.list-item-body {
  flex: 1;
  padding: 0 16rpx;
  display: flex;
  flex-direction: column;
  gap: 6rpx;
  min-width: 0;
}
.list-item-name {
  font-size: 28rpx;
  font-weight: 600;
  color: #1a1a1a;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.list-item-price {
  font-size: 30rpx;
  font-weight: 700;
  color: #e4393c;
}
.list-item-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6rpx;
}
.list-item-status {
  display: flex;
  align-items: center;
  gap: 6rpx;
}
.list-item-actions {
  flex-shrink: 0;
  display: flex;
  align-items: center;
}
.fav-btn-sm {
  width: 56rpx;
  height: 56rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}
.fav-btn-sm--active .fav-icon-sm { color: #ff9800; }
.fav-icon-sm { font-size: 32rpx; color: #ccc; }

/* Material card */
.material-card {
  background: #fff;
  border-radius: 16rpx;
  overflow: hidden;
  box-shadow: 0 2rpx 10rpx rgba(0,0,0,0.06);
  position: relative;
  transition: all 0.15s;
  &--selected { box-shadow: 0 0 0 3rpx #1677ff; }
  &:active    { opacity: 0.88; }
}

/* Selection badge */
.select-badge {
  position: absolute;
  top: 10rpx;
  right: 10rpx;
  z-index: 5;
}
.check-circle {
  width: 40rpx;
  height: 40rpx;
  border-radius: 50%;
  background: rgba(255,255,255,0.9);
  border: 3rpx solid #ccc;
  display: flex;
  align-items: center;
  justify-content: center;
  &.checked { background: #1677ff; border-color: #1677ff; }
}
.check-icon { color: #fff; font-size: 22rpx; font-weight: 700; }

/* Expiry badge on card */
.expiry-badge {
  position: absolute;
  top: 10rpx;
  left: 10rpx;
  z-index: 5;
  font-size: 18rpx;
  font-weight: 700;
  padding: 4rpx 10rpx;
  border-radius: 6rpx;
  color: #fff;
  &--warning { background: #fa8c16; }
  &--expired { background: #e53935; }
}

/* Expiry badge in detail popup */
.detail-expiry-badge {
  display: inline-block;
  font-size: 22rpx;
  font-weight: 700;
  padding: 6rpx 16rpx;
  border-radius: 8rpx;
  color: #fff;
  margin-bottom: 16rpx;
  &.expiry-badge--warning { background: #fa8c16; }
  &.expiry-badge--expired { background: #e53935; }
}

.card-img-wrap  { width: 100%; }
.card-img       { width: 100%; display: block; }
.card-img-placeholder {
  width: 100%;
  height: 160rpx;
  background: #f0f4ff;
  display: flex;
  align-items: center;
  justify-content: center;
}
.placeholder-icon { font-size: 60rpx; }

.card-body   { padding: 14rpx 16rpx 16rpx; }
.card-name {
  font-size: 26rpx;
  font-weight: 600;
  color: #1a1a1a;
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  margin-bottom: 8rpx;
}
.card-price { font-size: 30rpx; font-weight: 700; color: #e4393c; display: block; margin-bottom: 8rpx; }
.card-tags  { display: flex; flex-wrap: wrap; gap: 6rpx; margin-bottom: 10rpx; }
.tag-chip   { font-size: 20rpx; color: #1677ff; background: #e6f0ff; border-radius: 6rpx; padding: 2rpx 10rpx; }
.card-status-row { display: flex; align-items: center; gap: 6rpx; }
.status-dot {
  width: 12rpx; height: 12rpx; border-radius: 50%;
  &--active   { background: #52c41a; }
  &--pending  { background: #fa8c16; }
  &--archived { background: #999; }
}
.status-text { font-size: 20rpx; color: #888; }

.load-more       { text-align: center; padding: 24rpx; }
.load-more-text  { font-size: 24rpx; color: #1677ff; }
.no-more-text    { font-size: 24rpx; color: #bbb; }

.loading-center {
  display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 80rpx 0;
}
.loading-text { font-size: 26rpx; color: #999; margin-top: 16rpx; }

.empty-state {
  display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 80rpx 0;
}

.action-bar {
  padding: 16rpx 20rpx;
  background: #fff;
  border-top: 1rpx solid #e8e8e8;
  padding-bottom: calc(16rpx + env(safe-area-inset-bottom));
}
.action-bar--normal,
.action-bar--batch {
  display: flex; flex-direction: row; gap: 12rpx; justify-content: space-around;
}

.import-progress { padding: 10rpx 24rpx; background: #fff; border-top: 1rpx solid #f0f0f0; }
.progress-label  { font-size: 22rpx; color: #666; margin-bottom: 8rpx; display: block; }

.detail-popup {
  padding: 32rpx 28rpx 40rpx;
  max-height: 80vh;
  overflow-y: auto;
}
.detail-header {
  display: flex; align-items: center; justify-content: space-between; margin-bottom: 16rpx;
}
.detail-name {
  font-size: 34rpx; font-weight: bold; color: #1a1a1a; flex: 1; margin-right: 16rpx;
}
.detail-price  { font-size: 40rpx; color: #ff4d4f; font-weight: bold; display: block; margin-bottom: 20rpx; }
.detail-tags   { display: flex; flex-wrap: wrap; margin-bottom: 16rpx; }
.detail-status { margin-bottom: 16rpx; font-size: 26rpx; color: #666; }
.detail-custom {
  background: #fafafa; border-radius: 12rpx; padding: 16rpx; margin-bottom: 20rpx;
}
.cf-row {
  display: flex; justify-content: space-between; padding: 8rpx 0; border-bottom: 1rpx solid #f0f0f0;
  &:last-child { border-bottom: none; }
}
.cf-key { font-size: 24rpx; color: #999; }
.cf-val { font-size: 24rpx; color: #333; }
.related-section { margin-bottom: 24rpx; }
.section-title {
  font-size: 26rpx; color: #666; font-weight: bold; margin-bottom: 16rpx; display: block;
}
.related-list { display: flex; flex-direction: row; gap: 16rpx; padding: 4rpx 0; }
.related-card {
  min-width: 140rpx; padding: 16rpx 20rpx; background: #f0f6ff; border-radius: 12rpx;
  display: flex; flex-direction: column; gap: 8rpx;
}
.related-name  { font-size: 24rpx; color: #333; }
.related-price { font-size: 22rpx; color: #ff4d4f; }
.detail-actions {
  display: flex; flex-direction: row; gap: 16rpx; flex-wrap: wrap;
  justify-content: space-between; margin-top: 16rpx;
}

/* Favorite button */
.fav-btn {
  position: absolute;
  top: 8rpx;
  right: 8rpx;
  width: 48rpx;
  height: 48rpx;
  background: rgba(255,255,255,0.9);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2;
}
.fav-btn--active { background: #fff3e0; }
.fav-icon { font-size: 28rpx; color: #999; }
.fav-btn--active .fav-icon { color: #ff9800; }

/* Search history */
.search-history {
  padding: 16rpx 24rpx;
  background: #fff;
  margin: 0 16rpx 12rpx;
  border-radius: 12rpx;
}
.search-history-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12rpx;
}
.search-history-title { font-size: 24rpx; color: #999; }
.search-history-clear { font-size: 24rpx; color: #1677ff; }
.search-history-tags { display: flex; flex-wrap: wrap; gap: 12rpx; }
.search-history-tag {
  padding: 8rpx 20rpx;
  background: #f5f5f5;
  border-radius: 999rpx;
  font-size: 24rpx;
  color: #666;
}
.search-history-tag:active { background: #e0e0e0; }

</style>
