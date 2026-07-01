<script>
// ── Global store for network/offline state ──────────────────────────────────
const globalState = {
  isOnline: true,
  pendingCount: 0,  // materials pending upload (offline mode)

  pendingQueue: [], // offline operation queue
}

import { fetchAndCacheIndustryPrompts } from '@/utils/hkr-engine.js'

export default {
  globalData: {
    envId: '',
    isOnline: true,
    tabBadges: { 0: 0, 1: 0, 2: 0, 3: 0 }  // index => badge count
  },

  onLaunch() {
    // ── 1. Load cloud config (ALWAYS init cloud SDK, even before login) ────
    this._initCloudConfig()

    // ── 2. Auth check ──────────────────────────────────────────────────────
    const token = uni.getStorageSync('auth_token')
    if (!token) {
      uni.reLaunch({ url: '/pages/login/login' })
      return
    }

    // ── 3. Network monitoring ─────────────────────────────────────────────
    this._initNetworkMonitor()

    // ── 4. Global error handler ───────────────────────────────────────────
    this._setupGlobalErrorHandler()

    // ── 5. Prefetch industry prompts (non-blocking) ───────────────────────
    fetchAndCacheIndustryPrompts()
// Load cloud favorites and search history (async, non-blocking)
this._loadCloudUserData()
  },

  onShow() {
    // Refresh badge counts when app comes to foreground
    this._refreshBadges()
  },

  methods: {
    // ── Cloud config init ────────────────────────────────────────────────
    _initCloudConfig() {
      try {
        // #ifdef MP-WEIXIN
        const envId = uni.getStorageSync('cloudbase_env_id') || this.globalData.envId
        if (uni.cloud && uni.cloud.init) {
          uni.cloud.init({
            env: envId,
            traceUser: true,
          })        }
        // #endif

        // Load persisted API keys into globalData for quick access
        const dashscopeKey = uni.getStorageSync('dashscope_api_key') || uni.getStorageSync('dashscope_key') || ''
        if (dashscopeKey) {
          this.globalData.dashscopeKey = dashscopeKey        }

        // Load pro member status
        this.globalData.isPro = uni.getStorageSync('is_pro_member') || false
      } catch (e) {
        console.error('[App] _initCloudConfig error:', e)
      }
    },

    // ── Network monitoring ───────────────────────────────────────────────
    _initNetworkMonitor() {
      // Check initial network state
      uni.getNetworkType({
        success: (res) => {
          const online = res.networkType !== 'none'
          this._setOnlineState(online)        }
      })

      // Monitor changes
      uni.onNetworkStatusChange((res) => {
        const online = res.isConnected
        const prev = this.globalData.isOnline
        this._setOnlineState(online)

        if (prev && !online) {
          // Went offline
          uni.showToast({
            title: '📴 已离线，数据将本地保存',
            icon: 'none',
            duration: 3000
          })
          console.warn('[App] network offline')
        } else if (!prev && online) {
          // Came back online
          uni.showToast({
            title: '🌐 网络已恢复',
            icon: 'none',
            duration: 2000
          })          // Trigger sync via event
          uni.$emit('network_restored')
        }
      })
    },

    _setOnlineState(online) {
      const wasOffline = !this.globalData.isOnline
      this.globalData.isOnline = online
      uni.$emit('network_status_change', { isOnline: online })
      if (online && wasOffline) {
        this._syncPendingQueue()
      }
    },

    _syncPendingQueue() {
      const queue = globalState.pendingQueue || []
      if (queue.length === 0) return
      console.log('[App] Syncing', queue.length, 'pending items...')
      const remaining = []
      queue.forEach(async (op, idx) => {
        try {
          if (op.type === 'cloud_call') {
            await uni.cloud.callFunction({ name: op.name, data: op.data })
          }
        } catch (e) {
          if (op.retries < 3) remaining.push({ ...op, retries: op.retries + 1 })
        }
      })
      setTimeout(() => {
        globalState.pendingQueue = remaining
        globalState.pendingCount = remaining.length
        uni.setStorageSync('pending_sync_queue', JSON.stringify(remaining))
      }, 3000)
    },

    // ── Global CF error handler ──────────────────────────────────────────
    
_restorePendingQueue() {
      try {
        const saved = uni.getStorageSync('pending_sync_queue')
        if (saved) {
          globalState.pendingQueue = JSON.parse(saved)
          globalState.pendingCount = globalState.pendingQueue.length
        }
      } catch (e) { console.error('[App] restore queue failed:', e) }
    },

    _loadCloudUserData() {
  // Load cloud favorites
  import('@/utils/cloud.js').then(({ loadCloudFavorites, loadCloudSearchHistory }) => {
    loadCloudFavorites().catch(() => {})
    loadCloudSearchHistory().catch(() => {})
  }).catch(() => {})
},

_setupGlobalErrorHandler() {
      // Listen for CF error events from cloud.js
      uni.$off('cf_error');
      uni.$on('cf_error', (payload) => {
        const { action, code, message } = payload || {}
        console.error(`[App] CF error: ${action} => code=${code} msg=${message}`)

        // Show user-friendly messages for specific codes
        if (code === 401) {
          // Clear auth token before redirecting to login
          uni.removeStorageSync('auth_token')
          uni.removeStorageSync('user_info')
          uni.removeStorageSync('is_pro_member')
          uni.showModal({
            title: '登录已过期',
            content: '您的登录状态已失效，请重新登录',
            showCancel: false,
            success() {
              uni.reLaunch({ url: '/pages/login/login' })
            }
          })
        } else if (code === 429) {
          uni.showToast({
            title: '操作频繁，稍后再试',
            icon: 'none',
            duration: 2500
          })
        } else if (code === -1 || (message && message.includes('network'))) {
          // Network error => handled gracefully by cloud.js fallback
          console.warn('[App] CF network error, cloud.js should fallback to local')
        }
      })
    },

    // ── Badge refresh ────────────────────────────────────────────────────
    _refreshBadges() {
      try {
        // Count materials in 'pending' status for kanban badge
        const cache = uni.getStorageSync('materials_cache') || []
        const pendingCount = Array.isArray(cache)
          ? cache.filter(m => m.status === 'pending').length
          : 0

        // Update tabBar badge via uni API (native tabbar)
        // Only call on tabBar pages to avoid "not TabBar page" error
        const pages = getCurrentPages()
        if (pages.length === 0) return

        const currentPage = pages[pages.length - 1]
        const route = currentPage ? currentPage.route : ''
        const tabBarPages = ['pages/index/index', 'pages/kanban/index', 'pages/library/index', 'pages/poster/index']

        // Only update badge if we're on a tabBar page
        if (tabBarPages.includes(route)) {
          if (pendingCount > 0) {
            uni.setTabBarBadge({ index: 1, text: String(pendingCount > 99 ? '99+' : pendingCount) })
          } else {
            uni.removeTabBarBadge({ index: 1 })
          }
        }

        // Store for custom-tabbar component
        this.globalData.tabBadges[1] = pendingCount

        // Emit to custom tabbar
        uni.$emit('tab_badges_update', this.globalData.tabBadges)
      } catch (e) {
        // Non-critical
        console.warn('[App] _refreshBadges error:', e)
      }
    }
  }
}
</script>
<style>
page {
  background-color: #f5f6fa;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
}

/* Global offline banner => shown via conditional in pages that import this class */
.offline-banner {
  background: #ff9800;
  color: #fff;
  font-size: 12px;
  text-align: center;
  padding: 4px 0;
}
</style>
