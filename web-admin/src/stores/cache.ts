import { defineStore } from "pinia";
import { store } from "@/store";

interface CacheState {
  /**缓存页面组件name列表（用于keepAlive） */
  cachedViews: Set<string>;
  /**已缓存的组件name列表（include属性） */
  includedViews: Set<string>;
}

/**
 * 路由缓存 Store
 * 统一管理 keepAlive 缓存页面
 */
export const useCacheStore = defineStore("cache", {
  state: (): CacheState => ({
    cachedViews: new Set(),
    includedViews: new Set()
  }),

  getters: {
    /**获取所有缓存的视图名称 */
    getCachedViews: (state): string[] => {
      return Array.from(state.cachedViews);
    },

    /**获取include属性所需的视图名称数组 */
    getIncludedViews: (state): string[] => {
      return Array.from(state.includedViews);
    }
  },

  actions: {
    /**添加缓存视图 */
    addCachedView(name: string) {
      if (name) {
        this.cachedViews.add(name);
        this.includedViews.add(name);
      }
    },

    /**删除缓存视图 */
    removeCachedView(name: string) {
      this.cachedViews.delete(name);
      this.includedViews.delete(name);
    },

    /**刷新缓存视图（先删后加） */
    refreshCachedView(name: string) {
      this.removeCachedView(name);
      // 使用 nextTick 确保组件已卸载后再重新添加
      setTimeout(() => {
        this.addCachedView(name);
      }, 100);
    },

    /**清空所有缓存 */
    clearAllCachedViews() {
      this.cachedViews.clear();
      this.includedViews.clear();
    },

    /**批量添加缓存视图 */
    batchAddCachedViews(names: string[]) {
      names.forEach(name => {
        if (name) {
          this.cachedViews.add(name);
          this.includedViews.add(name);
        }
      });
    }
  }
});

export function useCacheStoreHook() {
  return useCacheStore(store);
}
