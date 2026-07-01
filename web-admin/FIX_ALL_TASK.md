# Web 端全量修复任务

## 背景
全量审计发现 48 个问题（P0:4, P1:17, P2:20, P3:7）。本次要求**全部修复**，不再分波次。

## 项目路径
`C:\ai-material-manager-web\web-admin`

## P0 修复（4个 — 白屏/崩溃风险）

1. **`src/router/index.ts` L174**: `JSON.parse(localStorage.getItem("user-info"))` 包裹 try-catch，失败返回 null
2. **`src/router/utils.ts` L225, L238**: `getAsyncRoutes().then(...)` 链添加 `.catch()` 处理，失败时 fallback 到空数组或错误页面
3. **`src/layout/hooks/useNav.ts` L113**: `router.push({ name: "AccountSettings" })` — 添加 AccountSettings 路由或改为已有路由（如 `/system/user`）
4. **`src/layout/components/lay-setting/index.vue` L327**: `onUnmounted(() => removeMatchMedia)` 改为 `onUnmounted(() => { removeMatchMedia() })`

## P1 修复（17个 — 安全/数据丢失/功能不可用）

5. **提取 getUserInfo() 工具函数**: 统一处理 6 处 unsafe JSON.parse（`router/index.ts` + `stores/notification.ts` x4 + `utils/auth.ts`），全部加 try-catch
6-9. **5处删除操作添加 ElMessageBox.confirm**:
   - `src/views/system/user/utils/hook.tsx` L248 — 用户删除
   - `src/views/system/role/utils/hook.tsx` L145 — 角色删除
   - `src/views/notifications/index.vue` L112, L119 — 通知批量/单条删除
   - `src/views/material/favorites.vue` L73 — 批量取消收藏
   - `src/views/compliance/settings.vue` L93 — 敏感词删除
10. **`src/views/training/stats.vue`**: 添加 `onUnmounted` 钩子，dispose ECharts 实例（overallChart, barChart）
11. **`src/views/system/ai-practice.vue` L802**: resize 监听器改用具名函数，onUnmounted 中 removeEventListener
12-13. **`src/views/ai-toolbox/upscale.vue` L61, `remove-bg.vue` L87**: 添加 try-catch 包裹 async 函数
14-17. **其他 P1 问题**: 扫描审计报告中的 P1 清单，逐一修复

## P2 修复（20个 — 功能缺陷/代码质量）

18-21. **定时器泄漏修复** — 在对应组件添加 onUnmounted 清理:
   - `src/views/material/upload.vue` L115 — clearInterval
   - `src/views/system/security-settings.vue` L300 — clearTimeout
   - `src/layout/frame.vue` L73 — clearTimeout
   - `src/views/login/utils/verifyCode.ts` L22 — 确保消费组件 onUnmounted 调用 end()
22. **`src/components/ReSeamlessScroll/src/index.vue` L260, L319**: tryOnUnmounted 中清理 timer
23. **7个孤立页面处理**: 要么注册路由，要么从菜单隐藏（usage, ai/copywriting, system/audit, system/quota, system/roles, workflow-engine, workflow-monitor）
24. **11个路由模块死代码**: 要么 import 到 index.ts，要么标记为废弃
25-27. **登录组件 loading 卡死**: `LoginPhone.vue`, `LoginRegist.vue`, `LoginUpdate.vue` — 用 try/finally 保护 loading 状态
28. **`src/api/dashboard.ts`**: catch 块改为传播错误而非返回硬编码空数据
29. **clipboard API**: 添加 .catch() 处理
30. **路由路径不一致**: `404.vue` L5 `$router.push('/dashboard')` 改为 `/dashboard/index`
31-37. **其他 P2 问题**: 扫描审计报告 P2 清单修复

## P3 修复（7个 — 代码质量）

38. 删除死代码 `aiLoading` (welcome/index.vue)
39. Login 组件 setTimeout 模拟异步改为真实调用或添加注释说明
40. 审查 eslint-disable 注释是否必要
41. 空 catch 块添加注释或日志
42. console.error 的 catch 块添加 ElMessage 用户提示
43. .then() 链添加 .catch()
44. async 函数添加 try-catch

## 执行标准

1. **不引入新 Bug**: 每个修复点确保不影响其他功能
2. **生产级质量**: 所有 async 操作有 try-catch，所有 JSON.parse 有保护，所有定时器有清理
3. **不改动无关代码**: 只修复报告中的问题，不做额外重构

## 交付要求

1. 全部修复完成后，运行 `pnpm build` — 必须 0 errors
2. 运行 `npx vue-tsc --noEmit` — 报告错误数（目标：从 ~85 降到 <20）
3. 列出每个问题的修复位置
