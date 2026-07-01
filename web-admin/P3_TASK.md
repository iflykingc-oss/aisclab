# P3 功能开发任务 - Web 端

## 任务目标
在 C:\ai-material-manager-web\web-admin 目录下创建 P3 功能页面和 API。

## 新建文件
1. **src/views/material/cross-store-share.vue** - 跨店共享页面
   - 显示可共享的素材列表
   - 支持按店铺筛选、共享状态管理
   - 使用 Element Plus 组件
   - 包含搜索、筛选、表格展示、操作按钮
   - 使用 mock 数据（后续对接真实 API）

2. **src/views/material/share-market.vue** - 素材市场分享页
   - 展示热门分享素材
   - 支持点赞、收藏、下载统计
   - 卡片式网格布局
   - 包含分享功能（复制链接、生成海报）

3. **src/api/crossStoreShare.ts** - 跨店共享 API
4. **src/api/shareMarket.ts** - 素材市场分享 API

## 路由注册
在 src/router/modules/material.ts 中添加新路由：
- /material/cross-store-share
- /material/share-market

## 技术要求
- Vue 3 Composition API + TypeScript
- Element Plus UI 组件库
- 使用 <script setup lang="ts">
- scoped styles
- 中文 ui 标签
- 遵循现有代码风格

## 构建验证
完成后运行：pnpm build
确保 0 errors。

## 注意事项
- 不要修改核心配置文件
- 使用 mock 数据，不直接调用真实 API
- 保持与现有页面一致的代码风格
