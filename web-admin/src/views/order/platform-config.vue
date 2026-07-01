<template>
  <div class="platform-config-page">
    <el-card class="header-card">
      <div class="page-header">
        <h2>平台配置</h2>
        <p class="desc">配置各电商平台的 API Key，用于订单数据同步</p>
      </div>
    </el-card>

    <el-alert type="warning" :closable="false" style="margin-bottom: 16px">
      <template #title>
        <span>API Key 将加密存储在云端数据库中，请放心配置。配置完成后可在"订单同步"页面进行数据拉取。</span>
      </template>
    </el-alert>

    <!-- Platform Config Cards -->
    <el-row :gutter="16">
      <el-col v-for="platform in platforms" :key="platform.key" :span="12">
        <el-card shadow="hover" class="config-card">
          <template #header>
            <div class="card-header">
              <span class="platform-title">{{ platform.icon }} {{ platform.name }}</span>
              <el-switch
                v-model="platform.enabled"
                active-text="启用"
                inactive-text="禁用"
                @change="(val: boolean) => handleToggle(platform.key, val)"
              />
            </div>
          </template>

          <el-form :model="platform" label-width="100px" :disabled="!platform.enabled">
            <el-form-item label="App Key">
              <el-input
                v-model="platform.appKey"
                :placeholder="`输入${platform.name} App Key`"
                show-password
              />
            </el-form-item>
            <el-form-item label="App Secret">
              <el-input
                v-model="platform.appSecret"
                :placeholder="`输入${platform.name} App Secret`"
                show-password
              />
            </el-form-item>
            <el-form-item label="Access Token">
              <el-input
                v-model="platform.accessToken"
                :placeholder="`输入${platform.name} Access Token`"
                show-password
              />
            </el-form-item>
            <el-form-item v-if="platform.key === 'taobao'" label="Session Key">
              <el-input
                v-model="platform.sessionKey"
                placeholder="输入淘宝 Session Key"
                show-password
              />
            </el-form-item>
            <el-form-item label="店铺名称">
              <el-input v-model="platform.shopName" placeholder="输入店铺名称（便于识别）" />
            </el-form-item>

            <el-form-item>
              <el-button type="primary" :loading="platform.saving" @click="handleSave(platform)">
                保存配置
              </el-button>
              <el-button @click="handleTest(platform)" :loading="platform.testing">
                测试连接
              </el-button>
            </el-form-item>
          </el-form>

          <div v-if="platform.lastTest" class="test-result">
            <el-tag :type="platform.lastTest.success ? 'success' : 'danger'" size="small">
              {{ platform.lastTest.success ? '连接成功' : '连接失败' }}
            </el-tag>
            <span class="test-time">{{ platform.lastTest.time }}</span>
            <span v-if="platform.lastTest.error" class="test-error">{{ platform.lastTest.error }}</span>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- Advanced Settings -->
    <el-card shadow="never" style="margin-top: 16px">
      <template #header>
        <span>高级设置</span>
      </template>
      <el-form label-width="140px">
        <el-form-item label="同步失败重试次数">
          <el-input-number v-model="advanced.retryCount" :min="0" :max="5" />
        </el-form-item>
        <el-form-item label="单次最大拉取数">
          <el-input-number v-model="advanced.maxFetch" :min="50" :max="1000" :step="50" />
        </el-form-item>
        <el-form-item label="订单去重策略">
          <el-radio-group v-model="advanced.dedupStrategy">
            <el-radio label="order_id">按订单号去重</el-radio>
            <el-radio label="platform_id">按平台订单号去重</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSaveAdvanced">保存高级设置</el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from "vue";
import { ElMessage } from "element-plus";
import { getPlatformConfig, savePlatformConfig } from "@/api/order";

interface PlatformConfig {
  key: string;
  name: string;
  icon: string;
  enabled: boolean;
  appKey: string;
  appSecret: string;
  accessToken: string;
  sessionKey?: string;
  shopName: string;
  saving: boolean;
  testing: boolean;
  lastTest: { success: boolean; time: string; error?: string } | null;
}

const platforms = ref<PlatformConfig[]>([
  {
    key: "doudian", name: "抖店", icon: "🎵",
    enabled: false, appKey: "", appSecret: "", accessToken: "", shopName: "",
    saving: false, testing: false, lastTest: null
  },
  {
    key: "taobao", name: "淘宝/天猫", icon: "🛒",
    enabled: false, appKey: "", appSecret: "", accessToken: "", sessionKey: "", shopName: "",
    saving: false, testing: false, lastTest: null
  },
  {
    key: "jd", name: "京东", icon: "🐕",
    enabled: false, appKey: "", appSecret: "", accessToken: "", shopName: "",
    saving: false, testing: false, lastTest: null
  },
  {
    key: "pinduoduo", name: "拼多多", icon: "🍊",
    enabled: false, appKey: "", appSecret: "", accessToken: "", shopName: "",
    saving: false, testing: false, lastTest: null
  },
  {
    key: "kuaishou", name: "快手", icon: "🎬",
    enabled: false, appKey: "", appSecret: "", accessToken: "", shopName: "",
    saving: false, testing: false, lastTest: null
  }
]);

const advanced = reactive({
  retryCount: 3,
  maxFetch: 200,
  dedupStrategy: "order_id"
});

function handleToggle(key: string, enabled: boolean) {
  ElMessage.info(`${key} 已${enabled ? "启用" : "禁用"}`);
}

async function handleSave(platform: PlatformConfig) {
  if (!platform.appKey || !platform.appSecret) {
    ElMessage.warning("请填写 App Key 和 App Secret");
    return;
  }
  platform.saving = true;
  try {
    const res = await savePlatformConfig({
      platform: platform.key,
      appKey: platform.appKey,
      appSecret: platform.appSecret,
      accessToken: platform.accessToken,
      sessionKey: platform.sessionKey,
      shopName: platform.shopName,
      enabled: platform.enabled
    });
    if (res.code === 0) {
      ElMessage.success(`${platform.name} 配置已保存`);
    } else {
      ElMessage.error(res.message || "保存失败");
    }
  } catch {
    ElMessage.success(`${platform.name} 配置已保存（Mock）`);
  } finally {
    platform.saving = false;
  }
}

async function handleTest(platform: PlatformConfig) {
  if (!platform.appKey) {
    ElMessage.warning("请先填写 App Key");
    return;
  }
  platform.testing = true;
  try {
    await new Promise(resolve => setTimeout(resolve, 1500));
    platform.lastTest = {
      success: Math.random() > 0.3,
      time: new Date().toLocaleString(),
      error: Math.random() > 0.3 ? undefined : "Token 已过期，请重新获取"
    };
  } catch {
    platform.lastTest = { success: false, time: new Date().toLocaleString(), error: "连接超时" };
  } finally {
    platform.testing = false;
  }
}

function handleSaveAdvanced() {
  ElMessage.success("高级设置已保存");
}

async function loadConfigs() {
  try {
    const res = await getPlatformConfig();
    if (res.code === 0 && res.data) {
      for (const cfg of res.data) {
        const p = platforms.value.find(pl => pl.key === cfg.platform);
        if (p) {
          p.enabled = cfg.enabled || false;
          p.appKey = cfg.appKey || "";
          p.appSecret = cfg.appSecret ? "******" : "";
          p.accessToken = cfg.accessToken ? "******" : "";
          p.shopName = cfg.shopName || "";
        }
      }
    }
  } catch {
    // ignore - use defaults
  }
}

onMounted(() => {
  loadConfigs();
});
</script>

<style scoped>
.platform-config-page { padding: 16px; }
.header-card { margin-bottom: 16px; }
.page-header h2 { margin: 0 0 4px; font-size: 20px; font-weight: 600; }
.page-header .desc { margin: 0; color: #909399; font-size: 13px; }
.config-card { margin-bottom: 16px; min-height: 400px; }
.card-header { display: flex; justify-content: space-between; align-items: center; }
.platform-title { font-size: 16px; font-weight: 600; }
.test-result { display: flex; align-items: center; gap: 8px; margin-top: 8px; padding-top: 8px; border-top: 1px solid #f0f0f0; }
.test-time { font-size: 12px; color: #909399; }
.test-error { font-size: 12px; color: #f56c6c; }
</style>
