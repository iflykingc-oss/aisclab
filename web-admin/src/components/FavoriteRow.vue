<script setup lang="ts">
import { computed } from "vue";
import { useRouter } from "vue-router";
import { Star, StarFilled, MoreFilled } from "@element-plus/icons-vue";
import { useFavoritesStoreHook, type FavoriteItem } from "@/stores/favorites";

defineOptions({ name: "FavoriteRow" });

const router = useRouter();
const favStore = useFavoritesStoreHook();

const favorites = computed(() => favStore.getFavorites);

function handleClick(item: FavoriteItem) {
  if (item.route) {
    router.push(item.route);
  }
}

function handleRemove(id: string, e: Event) {
  e.stopPropagation();
  favStore.remove(id);
}
</script>

<template>
  <div class="favorite-row" v-if="favorites.length > 0">
    <div class="fav-header">
      <el-icon :size="16" class="fav-star-icon"><StarFilled /></el-icon>
      <span class="fav-title">我的收藏</span>
      <span class="fav-count">{{ favorites.length }}</span>
    </div>
    <div class="fav-scroll-container">
      <div
        v-for="item in favorites"
        :key="item.id"
        class="fav-card"
        @click="handleClick(item)"
      >
        <div class="fav-card-icon">
          <el-icon :size="20"><StarFilled /></el-icon>
        </div>
        <div class="fav-card-info">
          <span class="fav-card-name">{{ item.name }}</span>
          <span class="fav-card-type">{{ item.type === "template" ? "模板" : item.type === "material" ? "素材" : "分类" }}</span>
        </div>
        <el-icon
          class="fav-card-remove"
          :size="14"
          @click="handleRemove(item.id, $event)"
        >
          <MoreFilled />
        </el-icon>
      </div>
    </div>
  </div>
</template>

<style scoped>
.favorite-row {
  margin-bottom: 20px;
  padding: 16px 20px;
  background: var(--el-bg-color, #fff);
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
}

.fav-header {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 12px;
}

.fav-star-icon {
  color: #e6a23c;
}

.fav-title {
  font-size: 15px;
  font-weight: 600;
  color: var(--el-text-color-primary, #303133);
}

.fav-count {
  font-size: 12px;
  color: var(--el-text-color-placeholder, #c0c4cc);
  background: var(--el-fill-color-light, #f5f7fa);
  padding: 1px 8px;
  border-radius: 10px;
}

.fav-scroll-container {
  display: flex;
  gap: 12px;
  overflow-x: auto;
  padding-bottom: 4px;
  scroll-behavior: smooth;
  -webkit-overflow-scrolling: touch;
}

.fav-scroll-container::-webkit-scrollbar {
  height: 4px;
}

.fav-scroll-container::-webkit-scrollbar-thumb {
  background: var(--el-border-color, #dcdfe6);
  border-radius: 2px;
}

.fav-card {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 16px;
  background: var(--el-fill-color-lighter, #fafafa);
  border: 1px solid var(--el-border-color-lighter, #e4e7ed);
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.2s;
  min-width: 160px;
}

.fav-card:hover {
  border-color: var(--el-color-primary, #409eff);
  box-shadow: 0 2px 8px rgba(64, 158, 255, 0.15);
  transform: translateY(-2px);
}

.fav-card-icon {
  color: #e6a23c;
  flex-shrink: 0;
}

.fav-card-info {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.fav-card-name {
  font-size: 13px;
  font-weight: 500;
  color: var(--el-text-color-primary, #303133);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100px;
}

.fav-card-type {
  font-size: 11px;
  color: var(--el-text-color-placeholder, #c0c4cc);
}

.fav-card-remove {
  color: var(--el-text-color-placeholder, #c0c4cc);
  cursor: pointer;
  flex-shrink: 0;
  opacity: 0;
  transition: opacity 0.15s;
}

.fav-card:hover .fav-card-remove {
  opacity: 1;
}

.fav-card-remove:hover {
  color: var(--el-color-danger, #f56c6c);
}
</style>
