import { defineStore } from "pinia";
import { store } from "@/store";
import { deviceDetection, storageLocal } from "@pureadmin/utils";
import { getConfig, responsiveStorageNameSpace } from "@/config";

export type DeviceType = "desktop" | "mobile";
export type ThemeMode = "light" | "dark";

interface SidebarState {
  opened: boolean;
  withoutAnimation: boolean;
  isClickCollapse: boolean;
}

interface AppState {
  sidebar: SidebarState;
  device: DeviceType;
  layout: string;
  viewportSize: { width: number; height: number };
  themeMode: ThemeMode;
  language: string;
  sortSwap: boolean;
}

export const useAppStore = defineStore("stores-app", {
  state: (): AppState => ({
    sidebar: {
      opened:
        storageLocal().getItem<StorageConfigs>(
          `${responsiveStorageNameSpace()}layout`
        )?.sidebarStatus ?? getConfig().SidebarStatus,
      withoutAnimation: false,
      isClickCollapse: false
    },
    layout:
      storageLocal().getItem<StorageConfigs>(
        `${responsiveStorageNameSpace()}layout`
      )?.layout ?? getConfig().Layout,
    device: deviceDetection() ? "mobile" : "desktop",
    viewportSize: {
      width: document.documentElement.clientWidth,
      height: document.documentElement.clientHeight
    },
    themeMode: (storageLocal().getItem<any>("themeMode") as ThemeMode) || "light",
    language: storageLocal().getItem<any>("language") || "zh",
    sortSwap: false
  }),

  getters: {
    sidebarOpened: (state) => state.sidebar.opened,
    isMobile: (state) => state.device === "mobile",
    isDesktop: (state) => state.device === "desktop",
    isDark: (state) => state.themeMode === "dark",
    currentLanguage: (state) => state.language,
    viewportWidth: (state) => state.viewportSize.width,
    viewportHeight: (state) => state.viewportSize.height
  },

  actions: {
    /** 切换侧边栏折叠状态 */
    toggleSidebar(opened?: boolean, resize?: string) {
      const layoutConfig = storageLocal().getItem<StorageConfigs>(
        `${responsiveStorageNameSpace()}layout`
      );
      if (opened && resize) {
        this.sidebar.withoutAnimation = true;
        this.sidebar.opened = true;
        if (layoutConfig) layoutConfig.sidebarStatus = true;
      } else if (!opened && resize) {
        this.sidebar.withoutAnimation = true;
        this.sidebar.opened = false;
        if (layoutConfig) layoutConfig.sidebarStatus = false;
      } else {
        this.sidebar.withoutAnimation = false;
        this.sidebar.opened = !this.sidebar.opened;
        this.sidebar.isClickCollapse = !this.sidebar.opened;
        if (layoutConfig) layoutConfig.sidebarStatus = this.sidebar.opened;
      }
      if (layoutConfig) {
        storageLocal().setItem(`${responsiveStorageNameSpace()}layout`, layoutConfig);
      }
    },

    /** 设置设备类型 */
    setDevice(device: DeviceType) {
      this.device = device;
    },

    /** 检测并更新当前设备类型 */
    detectDevice() {
      this.device = deviceDetection() ? "mobile" : "desktop";
    },

    /** 切换主题模式 */
    setThemeMode(mode: ThemeMode) {
      this.themeMode = mode;
      try {
        storageLocal().setItem("themeMode", mode);
      } catch {
        // ignore
      }
    },

    /** 切换语言 */
    setLanguage(lang: string) {
      this.language = lang;
      try {
        storageLocal().setItem("language", lang);
      } catch {
        // ignore
      }
    },

    /** 设置布局 */
    setLayout(layout: string) {
      this.layout = layout;
    },

    /** 更新视口尺寸 */
    setViewportSize(size: { width: number; height: number }) {
      this.viewportSize = size;
    },

    setSortSwap(val: boolean) {
      this.sortSwap = val;
    }
  }
});

export function useAppStoreLocal() {
  return useAppStore(store);
}
