<script setup lang="ts">
defineOptions({ name: "SiteConfig" });
import { ref, onMounted } from "vue";
import { getConfig, updateConfig } from "@/api/sys-config";
import { ElMessage } from "element-plus";

const loading = ref(false);
const saving = ref(false);

// Brand config
const systemName = ref("AI 素材管家");
const logoUrl = ref("");
const faviconUrl = ref("");

// AI defaults
const defaultModel = ref("gpt-4");
const temperature = ref(0.7);
const topP = ref(0.9);
const maxTokens = ref(2048);

// Announcement
const announcementEnabled = ref(false);
const announcementContent = ref("");
const announcementType = ref<"info" | "success" | "warning" | "error">("info");

async function loadConfig() {
  loading.value = true;
  try {
    const res: any = await getConfig();
    if (res && typeof res === "object") {
      const cfg = res.data || res;
      if (cfg.site_brand) {
        systemName.value = cfg.site_brand.systemName || systemName.value;
        logoUrl.value = cfg.site_brand.logoUrl || "";
        faviconUrl.value = cfg.site_brand.faviconUrl || "";
      }
      if (cfg.ai_defaults) {
        defaultModel.value = cfg.ai_defaults.model || defaultModel.value;
        temperature.value = cfg.ai_defaults.temperature ?? temperature.value;
        topP.value = cfg.ai_defaults.topP ?? topP.value;
        maxTokens.value = cfg.ai_defaults.maxTokens ?? maxTokens.value;
      }
      if (cfg.announcement) {
        announcementEnabled.value = cfg.announcement.enabled ?? false;
        announcementContent.value = cfg.announcement.content || "";
        announcementType.value = cfg.announcement.type || "info";
      }
    }
  } catch (e: any) {
    ElMessage.error("加载配置失败: " + e.message);
  } finally {
    loading.value = false;
  }
}

async function saveBrand() {
  saving.value = true;
  try {
    await updateConfig("site_brand", {
      systemName: systemName.value,
      logoUrl: logoUrl.value,
      faviconUrl: faviconUrl.value
    });
    ElMessage.success("品牌配置已保存");
    // Apply system name immediately
    document.title = systemName.value;
    const platformTitle = document.querySelector(".sidebar-title");
    if (platformTitle) platformTitle.textContent = systemName.value;
  } catch (e: any) {
    ElMessage.error("保存失败: " + e.message);
  } finally {
    saving.value = false;
  }
}

async function saveAiDefaults() {
  saving.value = true;
  try {
    await updateConfig("ai_defaults", {
      model: defaultModel.value,
      temperature: temperature.value,
      topP: topP.value,
      maxTokens: maxTokens.value
    });
    ElMessage.success("AI 参数已保存");
  } catch (e: any) {
    ElMessage.error("保存失败: " + e.message);
  } finally {
    saving.value = false;
  }
}

async function saveAnnouncement() {
  saving.value = true;
  try {
    await updateConfig("announcement", {
      enabled: announcementEnabled.value,
      content: announcementContent.value,
      type: announcementType.value
    });
    ElMessage.success("公告配置已保存");
  } catch (e: any) {
    ElMessage.error("保存失败: " + e.message);
  } finally {
    saving.value = false;
  }
}

onMounted(loadConfig);
</script>

<template>
  <div class="p-4" v-loading="loading">
    <!-- Brand Config -->
    <el-card shadow="never" class="mb-4">
      <template #header>
        <span class="font-medium">自定义品牌</span>
      </template>
      <el-form label-width="120px" label-position="left">
        <el-form-item label="系统名称">
          <el-input name="field" v-model="systemName" placeholder="AI 素材管家" style="max-width: 400px" />
        </el-form-item>
        <el-form-item label="登录页 Logo">
          <el-input name="field" v-model="logoUrl" placeholder="Logo 图片 URL" style="max-width: 400px" />
          <el-image v-if="logoUrl" :src="logoUrl" style="width: 80px; height: 80px; margin-left: 12px" fit="contain" />
        </el-form-item>
        <el-form-item label="Favicon">
          <el-input name="field" v-model="faviconUrl" placeholder="Favicon 图片 URL" style="max-width: 400px" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :loading="saving" @click="saveBrand">保存品牌配置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- AI Defaults -->
    <el-card shadow="never" class="mb-4">
      <template #header>
        <span class="font-medium">AI 默认参数</span>
      </template>
      <el-form label-width="120px" label-position="left">
        <el-form-item label="默认模型">
          <el-select name="defaultModel" v-model="defaultModel" style="max-width: 300px">
            <el-option label="GPT-4" value="gpt-4" />
            <el-option label="GPT-4o" value="gpt-4o" />
            <el-option label="Claude 3.5" value="claude-3.5-sonnet" />
            <el-option label="DeepSeek" value="deepseek" />
          </el-select>
        </el-form-item>
        <el-form-item label="Temperature">
          <el-slider v-model="temperature" :min="0" :max="2" :step="0.1" show-input style="max-width: 400px" />
        </el-form-item>
        <el-form-item label="Top P">
          <el-slider v-model="topP" :min="0" :max="1" :step="0.05" show-input style="max-width: 400px" />
        </el-form-item>
        <el-form-item label="Max Tokens">
          <el-input name="field"-number v-model="maxTokens" :min="256" :max="8192" :step="256" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :loading="saving" @click="saveAiDefaults">保存 AI 参数</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- Announcement -->
    <el-card shadow="never">
      <template #header>
        <span class="font-medium">全局公告弹窗</span>
      </template>
      <el-form label-width="120px" label-position="left">
        <el-form-item label="启用公告">
          <el-switch v-model="announcementEnabled" />
        </el-form-item>
        <el-form-item label="公告类型">
          <el-radio-group v-model="announcementType">
            <el-radio value="info">信息</el-radio>
            <el-radio value="success">成功</el-radio>
            <el-radio value="warning">警告</el-radio>
            <el-radio value="error">错误</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="公告内容">
          <el-input name="field" v-model="announcementContent" type="textarea" :rows="4" placeholder="输入公告内容，支持换行" style="max-width: 600px" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :loading="saving" @click="saveAnnouncement">保存公告配置</el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>
