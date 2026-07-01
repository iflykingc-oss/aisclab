import { defineStore } from "pinia";
import { store } from "@/store";

export interface DictItem {
  label: string;
  value: string | number;
  children?: DictItem[];
}

interface DictState {
  /**字典缓存 key为dictType */
  dictMap: Map<string, DictItem[]>;
}

/**
 * 全局字典数据 Store
 * 避免重复请求字典接口，提供统一的字典数据管理
 */
export const useDictStore = defineStore("dict", {
  state: (): DictState => ({
    dictMap: new Map()
  }),

  getters: {
    /**获取指定类型的字典数据 */
    getDict:
      (state) =>
      (dictType: string): DictItem[] => {
        return state.dictMap.get(dictType) ?? [];
      }
  },

  actions: {
    /**设置字典数据 */
    setDict(dictType: string, dictList: DictItem[]) {
      this.dictMap.set(dictType, dictList);
    },

    /**删除字典数据 */
    removeDict(dictType: string) {
      this.dictMap.delete(dictType);
    },

    /**清空所有字典数据 */
    clearDict() {
      this.dictMap.clear();
    },

    /**
     * 加载字典数据（带缓存）
     * 如果已缓存则直接返回，否则从接口获取
     */
    async loadDict(dictType: string): Promise<DictItem[]> {
      const cached = this.dictMap.get(dictType);
      if (cached && cached.length > 0) {
        return cached;
      }

      try {
        const { callFunction } = await import("@/utils/cloudbase");
        const res = await callFunction("system-service", {
          action: "getDictByType",
          data: { dictType }
        });
        const list = res?.list ?? res?.data?.list ?? [];
        this.setDict(dictType, list);
        return list;
      } catch {
        return [];
      }
    }
  }
});

export function useDictStoreHook() {
  return useDictStore(store);
}
