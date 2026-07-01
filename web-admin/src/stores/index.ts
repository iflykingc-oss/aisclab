/**
 * Stores barrel export
 * Central export point for all Pinia stores
 */

// Core stores (from legacy store/modules - vue-pure-admin pattern)
export { useUserStore } from "./user";
export { useUserStoreHook } from "./user";
export { usePermissionStore, usePermissionStoreLocal } from "./permission";
export { useAppStore, useAppStoreLocal } from "./app";
export { useWorkbenchStore, useWorkbenchStoreHook } from "./workbench";

// New stores
export { useDictStore, useDictStoreHook } from "./dict";
export { useCacheStore, useCacheStoreHook } from "./cache";
export { useNotificationStore, useNotificationStoreHook } from "./notification";
export { useFavoritesStore, useFavoritesStoreHook } from "./favorites";
export { usePendingUploadStore, usePendingUploadStoreHook } from "./pending-upload";

// Re-export legacy stores that are still needed by vue-pure-admin internals
export { useMultiTagsStoreHook } from "@/store/modules/multiTags";
export { useSettingStoreHook } from "@/store/modules/settings";
export { useEpThemeStoreHook } from "@/store/modules/epTheme";
export { useAppStoreHook } from "@/store/modules/app";
export { useAuthStore, useAuthStoreHook } from "@/store/modules/auth";
