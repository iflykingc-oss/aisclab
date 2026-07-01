<script setup lang="ts">
import { onMounted } from "vue";
import ViewSwitcher from "./ViewSwitcher.vue";
import { useWorkbenchStoreHook } from "@/stores/workbench";

defineOptions({ name: "WorkbenchLayout" });

defineProps<{
  title?: string;
}>();

const store = useWorkbenchStoreHook();

onMounted(() => {
  store.loadViewPreference();
});
</script>

<template>
  <div class="p-4 flex flex-col gap-4">
    <!-- Header -->
    <div class="flex items-center justify-between">
      <span class="text-lg font-semibold">{{ title }}</span>
      <ViewSwitcher
        v-model="store.currentView"
        @view-change="store.saveViewPreference"
      />
    </div>

    <!-- Stats Bar -->
    <el-card shadow="never">
      <el-row :gutter="24">
        <el-col :span="6">
          <el-statistic title="订单总数" :value="store.stats.totalOrders" />
        </el-col>
        <el-col :span="6">
          <el-statistic title="待支付" :value="store.stats.pendingOrders" />
        </el-col>
        <el-col :span="6">
          <el-statistic title="已完成" :value="store.stats.completedOrders" />
        </el-col>
        <el-col :span="6">
          <el-statistic
            title="总收入"
            :value="store.stats.totalRevenue"
            :precision="2"
            prefix="¥"
          />
        </el-col>
      </el-row>
    </el-card>

    <!-- Content Slot -->
    <slot :current-view="store.currentView" />
  </div>
</template>
