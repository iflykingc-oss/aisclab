<script setup lang="ts">
import { computed } from "vue";
import { useRenderIcon } from "@/components/ReIcon/src/hooks";
import DataAnalysis from "~icons/ep/data-analysis";
import Grid from "~icons/ep/grid";
import Rank from "~icons/ep/rank";
import type { ViewType } from "@/stores/workbench";

defineOptions({ name: "ViewSwitcher" });

const props = defineProps<{
  modelValue: ViewType;
}>();

const emit = defineEmits<{
  (e: "update:modelValue", value: ViewType): void;
  (e: "view-change", value: ViewType): void;
}>();

interface ViewOption {
  key: ViewType;
  label: string;
  icon: unknown;
}

const viewOptions: ViewOption[] = [
  { key: "pivot", label: "透视视图", icon: DataAnalysis },
  { key: "table", label: "表格视图", icon: Grid },
  { key: "kanban", label: "看板视图", icon: Rank }
];

function handleSelect(view: ViewType) {
  emit("update:modelValue", view);
  emit("view-change", view);
}
</script>

<template>
  <div class="flex items-center gap-1">
    <el-button
      v-for="opt in viewOptions"
      :key="opt.key"
      :type="modelValue === opt.key ? 'primary' : 'default'"
      :icon="useRenderIcon(opt.icon)"
      size="default"
      @click="handleSelect(opt.key)"
    >
      {{ opt.label }}
    </el-button>
  </div>
</template>
