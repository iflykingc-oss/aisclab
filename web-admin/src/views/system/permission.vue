<template>
  <div class="permission-page">
    <el-card class="header-card">
      <div class="page-header">
        <h2>权限管理</h2>
        <p class="desc">管理各功能模块的开关与子权限分配</p>
      </div>
    </el-card>

    <!-- Module Permission Switches -->
    <el-card shadow="never" class="module-card">
      <template #header>
        <div class="card-header">
          <span>功能模块开关</span>
          <el-tag type="info" size="small">管理员可开通或关闭各模块</el-tag>
        </div>
      </template>

      <el-table :data="modulePermissions" stripe>
        <el-table-column prop="name" label="模块名称" width="160">
          <template #default="{ row }">
            <div class="module-name">
              <span class="module-icon">{{ row.icon }}</span>
              <span>{{ row.name }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="description" label="说明" />
        <el-table-column label="状态" width="100" align="center">
          <template #default="{ row }">
            <el-switch
              v-model="row.enabled"
              @change="(val: boolean) => handleModuleToggle(row.key, val)"
            />
          </template>
        </el-table-column>
        <el-table-column label="授权角色" width="280">
          <template #default="{ row }">
            <el-checkbox-group v-model="row.roles" :disabled="!row.enabled" size="small">
              <el-checkbox label="boss">老板</el-checkbox>
              <el-checkbox label="shop_admin">店长</el-checkbox>
              <el-checkbox label="employee">员工</el-checkbox>
            </el-checkbox-group>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="100" align="center">
          <template #default="{ row }">
            <el-button link type="primary" size="small" :disabled="!row.enabled" @click="handleDetail(row)">
              详情
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <div style="margin-top: 16px; text-align: right">
        <el-button type="primary" :loading="saving" @click="handleSaveAll">保存配置</el-button>
      </div>
    </el-card>

    <!-- Permission Detail Dialog -->
    <el-dialog v-model="showDetail" :title="`${currentModule?.name} - 子权限配置`" width="600px">
      <div v-if="currentModule" class="permission-detail">
        <el-alert type="info" :closable="false" style="margin-bottom: 16px">
          开通模块后，可进一步控制子功能的访问权限
        </el-alert>

        <el-table :data="currentModule.children || []" stripe size="small">
          <el-table-column prop="name" label="功能" width="160" />
          <el-table-column prop="description" label="说明" />
          <el-table-column label="角色" width="260">
            <template #default="{ row }">
              <el-checkbox-group v-model="row.roles" size="small">
                <el-checkbox label="boss">老板</el-checkbox>
                <el-checkbox label="shop_admin">店长</el-checkbox>
                <el-checkbox label="employee">员工</el-checkbox>
              </el-checkbox-group>
            </template>
          </el-table-column>
        </el-table>
      </div>
      <template #footer>
        <el-button @click="showDetail = false">取消</el-button>
        <el-button type="primary" @click="handleSaveDetail">保存</el-button>
      </template>
    </el-dialog>

    <!-- Role Permission Matrix -->
    <el-card shadow="never" style="margin-top: 16px">
      <template #header>
        <span>角色权限矩阵</span>
      </template>
      <el-table :data="roleMatrix" border size="small">
        <el-table-column prop="module" label="模块" width="140" fixed />
        <el-table-column v-for="role in roleColumns" :key="role.key" :label="role.label" align="center" width="120">
          <template #default="{ row }">
            <el-tag :type="row[role.key] ? 'success' : 'info'" size="small">
              {{ row[role.key] ? '有' : '无' }}
            </el-tag>
          </template>
        </el-table-column>
      </el-table>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from "vue";
import { ElMessage } from "element-plus";

interface ModulePermission {
  key: string;
  name: string;
  icon: string;
  description: string;
  enabled: boolean;
  roles: string[];
  children?: SubPermission[];
}

interface SubPermission {
  key: string;
  name: string;
  description: string;
  roles: string[];
}

const saving = ref(false);
const showDetail = ref(false);
const currentModule = ref<ModulePermission | null>(null);

const modulePermissions = ref<ModulePermission[]>([
  {
    key: "order", name: "订单中心", icon: "📦", description: "订单管理、同步、分析",
    enabled: true, roles: ["boss", "shop_admin"],
    children: [
      { key: "order_list", name: "订单列表", description: "查看所有订单", roles: ["boss", "shop_admin"] },
      { key: "order_sync", name: "订单同步", description: "手动/自动同步", roles: ["boss", "shop_admin"] },
      { key: "order_config", name: "平台配置", description: "配置 API Key", roles: ["boss"] },
      { key: "order_analytics", name: "订单分析", description: "趋势与转化分析", roles: ["boss", "shop_admin"] }
    ]
  },
  {
    key: "ai", name: "AI 中心", icon: "🤖", description: "AI 助手、工具箱、文案生成",
    enabled: true, roles: ["boss", "shop_admin", "employee"],
    children: [
      { key: "ai_chat", name: "AI 助手", description: "智能对话", roles: ["boss", "shop_admin"] },
      { key: "ai_toolbox", name: "AI 工具箱", description: "抠图、放大等工具", roles: ["boss", "shop_admin", "employee"] },
      { key: "ai_copywriting", name: "AI 文案", description: "智能文案生成", roles: ["boss", "shop_admin"] },
      { key: "ai_compliance", name: "合规检测", description: "AI 内容合规检测", roles: ["boss", "shop_admin"] }
    ]
  },
  {
    key: "training", name: "培训中心", icon: "🎓", description: "员工培训、知识库、课程",
    enabled: true, roles: ["boss", "shop_admin", "employee"],
    children: [
      { key: "training_course", name: "课程学习", description: "在线学习", roles: ["boss", "shop_admin", "employee"] },
      { key: "training_assign", name: "任务指派", description: "培训任务管理", roles: ["boss", "shop_admin"] },
      { key: "training_cert", name: "认证中心", description: "技能认证", roles: ["boss", "shop_admin", "employee"] }
    ]
  },
  {
    key: "data", name: "数据中心", icon: "📊", description: "报表、分析、预警",
    enabled: true, roles: ["boss", "shop_admin"],
    children: [
      { key: "data_report", name: "报表中心", description: "查看报表", roles: ["boss", "shop_admin"] },
      { key: "data_export", name: "导出中心", description: "数据导出", roles: ["boss", "shop_admin"] },
      { key: "data_anomaly", name: "异常预警", description: "数据异常提醒", roles: ["boss", "shop_admin"] }
    ]
  }
]);

const roleColumns = [
  { key: "admin", label: "管理员" },
  { key: "boss", label: "老板" },
  { key: "shop_admin", label: "店长" },
  { key: "employee", label: "员工" }
];

const roleMatrix = ref([
  { module: "订单中心", admin: true, boss: true, shop_admin: true, employee: false },
  { module: "AI 中心", admin: true, boss: true, shop_admin: true, employee: true },
  { module: "培训中心", admin: true, boss: true, shop_admin: true, employee: true },
  { module: "数据中心", admin: true, boss: true, shop_admin: true, employee: false },
  { module: "素材中心", admin: true, boss: true, shop_admin: true, employee: true },
  { module: "系统设置", admin: true, boss: false, shop_admin: false, employee: false }
]);

function handleModuleToggle(key: string, enabled: boolean) {
  ElMessage.info(`${key} 模块已${enabled ? "开启" : "关闭"}`);
}

function handleDetail(module: ModulePermission) {
  currentModule.value = module;
  showDetail.value = true;
}

function handleSaveDetail() {
  showDetail.value = false;
  ElMessage.success("子权限配置已保存");
}

async function handleSaveAll() {
  saving.value = true;
  try {
    await new Promise(resolve => setTimeout(resolve, 800));
    ElMessage.success("权限配置已保存");
  } finally {
    saving.value = false;
  }
}

onMounted(() => {
  // Load permission config from API
});
</script>

<style scoped>
.permission-page { padding: 16px; }
.header-card { margin-bottom: 16px; }
.page-header h2 { margin: 0 0 4px; font-size: 20px; font-weight: 600; }
.page-header .desc { margin: 0; color: #909399; font-size: 13px; }
.card-header { display: flex; align-items: center; gap: 8px; }
.module-name { display: flex; align-items: center; gap: 8px; }
.module-icon { font-size: 18px; }
</style>
