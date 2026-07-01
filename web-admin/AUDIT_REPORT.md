# 全量审计报告

> 生成日期: 2026-05-08
> 项目路径: `C:\ai-material-manager-web\web-admin`

## 统计摘要

| 优先级 | 数量 | 说明 |
|--------|------|------|
| P0 阻塞性问题 | 4 | 会导致白屏、崩溃或数据丢失 |
| P1 高优先级 | 17 | 安全风险、数据丢失、功能完全不可用 |
| P2 中优先级 | 20 | 功能缺陷、代码质量、潜在泄漏 |
| P3 低优先级 | 7 | 死代码、风格、小问题 |
| **合计** | **48** | |

---

## P0 问题清单

### 问题 1: 路由守卫中 JSON.parse 无 try-catch，可导致白屏
- 文件: `src/router/index.ts`
- 行号: L174
- 描述: 在 `router.beforeEach` 导航守卫中，`localStorage.getItem("user-info")` 的值直接传入 `JSON.parse()`，没有 try-catch 包裹。如果 localStorage 数据被损坏或篡改，JSON.parse 会抛出异常，导航守卫直接失败。
- 风险: 用户被完全锁定在空白页面，无法进入任何页面，无法恢复。

### 问题 2: 路由初始化 Promise 无 .catch()，可导致应用挂起
- 文件: `src/router/utils.ts`
- 行号: L225, L238
- 描述: `getAsyncRoutes().then(...)` 链没有 `.catch()` 处理。如果路由 API 请求失败（网络错误、服务不可用），Promise 永远不会 resolve 或 reject，导致应用在初始化阶段永久挂起。
- 风险: 应用启动时白屏，无法恢复，用户必须手动刷新。

### 问题 3: "账户设置"路由名称不存在，导航必定失败
- 文件: `src/layout/hooks/useNav.ts`
- 行号: L113
- 描述: `router.push({ name: "AccountSettings" })` 引用了一个不存在的路由名称。该函数被 3 个 UI 组件调用（NavMix.vue、NavHorizontal.vue、lay-navbar/index.vue），意味着所有用户点击右上角下拉菜单中的"账户设置"都会导航失败。
- 风险: 核心 UI 功能完全不可用，可能跳转到 404 页面。

### 问题 4: onUnmounted 回调是空操作（函数引用未调用）
- 文件: `src/layout/components/lay-setting/index.vue`
- 行号: L327
- 描述: `onUnmounted(() => removeMatchMedia)` 传递的是函数引用而非调用。正确写法应为 `onUnmounted(() => { removeMatchMedia() })`。MediaQueryList 的 change 事件监听器永远不会被清理。
- 风险: 设置面板组件的媒体查询监听器泄漏；虽然该组件生命周期较长，但这是一个明确的 bug。

---

## P1 问题清单

### 问题 5-8: stores/notification.ts 中 4 处 JSON.parse 无 try-catch
- 文件: `src/stores/notification.ts`
- 行号: L68, L94, L110, L141
- 描述: `fetchNotifications()`、`fetchUnreadCount()`、`fetchTodoAggregation()`、`markAllAsRead()` 四个 action 中，各自独立解析 `localStorage.getItem("user-info")`，均无 try-catch 保护。
- 风险: localStorage 数据损坏时，所有通知相关功能崩溃。建议提取公共 `getUserInfo()` 工具函数。

### 问题 9: utils/auth.ts 中 getToken 的 JSON.parse 无 try-catch
- 文件: `src/utils/auth.ts`
- 行号: L62
- 描述: `getToken()` 函数解析 Cookie 值时使用 `JSON.parse(Cookies.get(TokenKey))`，无 try-catch。如果 Cookie 值格式错误，认证流程崩溃。
- 风险: 用户无法登录，认证系统完全失效。

### 问题 10: 用户删除操作无确认对话框
- 文件: `src/views/system/user/utils/hook.tsx`
- 行号: L248
- 描述: `handleDelete(row)` 直接调用 `deleteUser()` API 禁用/删除用户账号，没有 `ElMessageBox.confirm` 二次确认。
- 风险: 误操作可导致用户账号被不可逆地禁用。

### 问题 11: 角色删除操作无确认对话框
- 文件: `src/views/system/role/utils/hook.tsx`
- 行号: L145
- 描述: `handleDelete(row)` 直接调用 `callFunction("auth-service", { action: "deleteRole" })` 删除角色，没有确认对话框。
- 风险: 安全相关的高危操作，误删角色影响范围大。

### 问题 12-13: 通知删除操作无确认对话框
- 文件: `src/views/notifications/index.vue`
- 行号: L112 (批量删除), L119 (单条删除)
- 描述: `handleBatchDelete()` 循环调用 `removeNotification()` 删除所有选中通知；`handleDeleteSingle(id)` 直接删除单条通知。两者均无确认对话框。
- 风险: 用户一键删除所有通知且无法恢复。

### 问题 14: 批量取消收藏无确认对话框
- 文件: `src/views/material/favorites.vue`
- 行号: L73
- 描述: `handleBatchRemove()` 直接调用 `batchRemoveFavorites()` API 批量取消收藏，无确认。同文件中单条取消收藏有确认对话框，但批量操作没有。
- 风险: 误操作批量丢失收藏数据。

### 问题 15: 合规敏感词删除无确认对话框
- 文件: `src/views/compliance/settings.vue`
- 行号: L93
- 描述: `handleRemoveWord(word)` 直接调用 `removeSensitiveWord()` API 删除敏感词，无确认对话框。
- 风险: 合规配置被意外修改。

### 问题 16: ECharts 实例从不销毁，每次访问泄漏
- 文件: `src/views/training/stats.vue`
- 行号: L26, L49
- 描述: 创建了 `overallChart` 和 `barChart` 两个 ECharts 实例，但文件中没有 `onUnmounted` 或 `onBeforeUnmount` 钩子。每次导航到该页面都会创建新实例而不销毁旧实例。
- 风险: 持续导航会导致 Canvas 元素、GPU 纹理和 ECharts 内部状态不断累积，最终导致页面卡顿或崩溃。

### 问题 17: 匿名 resize 监听器无法移除
- 文件: `src/views/system/ai-practice.vue`
- 行号: L802
- 描述: `window.addEventListener('resize', () => { radarChart?.resize() })` 使用匿名箭头函数注册 resize 监听器。`onBeforeUnmount` 销毁了 chart 但无法移除该监听器。
- 风险: 每次组件挂载/卸载都累积一个 window resize 监听器。

### 问题 18-19: AI 工具函数无 try-catch
- 文件: `src/views/ai-toolbox/upscale.vue` (L61), `src/views/ai-toolbox/remove-bg.vue` (L87)
- 描述: `startUpscale()` 和 `startRemoveBg()` 是 async 函数，包含 await 调用但没有 try-catch。API 失败时产生未处理的 Promise rejection。
- 风险: 用户看不到错误提示，界面可能停留在加载状态。

### 问题 20: 高优先级 TypeScript 错误
- 文件: 多个
- 描述: vue-tsc 检查发现约 85 个 TypeScript 错误，分布在约 30 个文件中。其中包括：
  - `src/components/ReMap/src/Amap.vue` L5: 导入不存在的模块 `@/api/mock`
  - `src/stores/workbench.ts` L3: 导入不存在的模块 `@/api/order`
  - `src/modules/auth/index.ts` L13: 导入不存在的成员 `useUserStoreHook`（应为 `useUserStore`）
  - `src/stores/index.ts` L7: 同上
- 风险: 类型安全缺失，运行时可能出现未预期的类型错误。

---

## P2 问题清单

### 问题 21-24: 定时器/状态泄漏（无 onUnmounted 清理）

| # | 文件 | 行号 | 泄漏内容 |
|---|------|------|----------|
| 21 | `src/views/material/upload.vue` | L115 | setInterval 模拟上传进度，组件无任何生命周期钩子 |
| 22 | `src/views/system/security-settings.vue` | L300 | passwordCheckTimer (setTimeout 防抖)，组件无 onUnmounted |
| 23 | `src/layout/frame.vue` | L73 | fallbackTimer (1500ms setTimeout)，组件无 onUnmounted |
| 24 | `src/views/login/utils/verifyCode.ts` | L22 | 模块级 setInterval 短信倒计时，消费组件均未在 onUnmounted 中调用 end() |

### 问题 25: ReSeamlessScroll 定时器泄漏
- 文件: `src/components/ReSeamlessScroll/src/index.vue`
- 行号: L260, L319
- 描述: `timer` (setTimeout) 在 `tryOnUnmounted` 中未被清理。`scrollCancle()` 只调用 `cancelAnimationFrame`，不清理 `timer`。

### 问题 26: 7 个孤立页面无路由
- 文件:
  - `src/views/usage/index.vue` — 无任何路由
  - `src/views/ai/copywriting.vue` — 无任何路由
  - `src/views/system/audit.vue` — 无任何路由
  - `src/views/system/quota.vue` — 无任何路由
  - `src/views/system/roles.vue` — 无任何路由
  - `src/views/system/workflow-engine.vue` — 仅在已废弃的模块路由中
  - `src/views/system/workflow-monitor.vue` — 仅在已废弃的模块路由中

### 问题 27: 11 个路由模块文件为死代码
- 文件: `src/router/modules/` 下所有 11 个 .ts 文件
- 描述: 均未被 `src/router/index.ts` 导入。其中 `material.ts` 定义了 5 个不存在的 .vue 文件。

### 问题 28: 5 个删除操作缺少确认（中等风险）

| # | 文件 | 行号 | 函数 | 操作 |
|---|------|------|------|------|
| 28a | `src/views/compliance/settings.vue` | L93 | handleRemoveWord | 删除敏感词 |
| 28b | `src/views/chatai/index.vue` | L75 | handleDelete | 删除聊天历史记录 |
| 28c | `src/layout/.../SearchModal.vue` | L204 | handleDelete | 删除搜索历史 |
| 28d | `src/components/ImageUpload/src/index.vue` | L251 | handleRemove | 移除待上传文件 |
| 28e | `src/components/FavoriteRow.vue` | L20 | handleRemove | 移除本地收藏 |

### 问题 29-31: 登录组件 loading 状态卡死
- 文件: `LoginPhone.vue` L25, `LoginRegist.vue` L47, `LoginUpdate.vue` L44
- 描述: 三个登录组件的 onUpdate 函数在 `loading.value = true` 后，如果 `formEl` 为 undefined 则 return 提前退出，loading 永远不会重置为 false。没有 try/finally 保护。
- 风险: 边缘情况下登录按钮永久禁用。

### 问题 32: Dashboard API 静默吞掉错误
- 文件: `src/api/dashboard.ts`
- 行号: L50-51, L74-75, L90-91, L107-108, L120-121
- 描述: 5 个 dashboard API 函数的 catch 块返回硬编码的零值/空数据，不传播错误。

### 问题 33: 完全 Mock 的 API 函数（无后端调用）

| 文件 | 函数数量 | 说明 |
|------|----------|------|
| `src/api/audit.ts` | 7 | 整个审计模块使用内存 Mock 数据 |
| `src/api/user.ts` | 3 | refreshTokenApi 永远返回 401; getMine 返回空用户; getMineLogs 返回空列表 |
| `src/api/routes.ts` | 1 | getAsyncRoutes 从客户端构建路由（设计决策） |
| `src/api/system.ts` | 1 | getRoleMenu 从客户端构建菜单树 |

### 问题 34: clipboard API 无 .catch() 处理
- 文件: `src/views/chatai/index.vue` L87, `src/views/ai-toolbox/prompt-library.vue` L159
- 描述: `navigator.clipboard.writeText().then(...)` 没有 `.catch()`。在非 HTTPS 环境会产生未处理的 Promise rejection。

### 问题 35: catch 块中 ElMessageBox 确认取消也被吞掉
- 文件: `src/views/material/poster.vue` L174, `src/views/system/industry-prompts.vue` L190
- 描述: `.catch(() => {})` 同时吞掉了用户点击"取消"和真实错误。

### 问题 36: 路由路径不一致
- 文件: `src/views/error/404.vue` L5
- 描述: `$router.push('/dashboard')` 但实际路由定义为 `/dashboard/index`。

---

## P3 问题清单

### 问题 37: aiLoading 声明但从未使用（死代码）
- 文件: `src/views/welcome/index.vue` L38

### 问题 38: Login 组件使用 setTimeout 模拟异步
- 文件: `LoginPhone.vue` L30, `LoginRegist.vue` L53, `LoginUpdate.vue` L49

### 问题 39: 8 处 eslint-disable 注释
- 文件: `src/utils/print.ts`, `src/components/ReSeamlessScroll/`, `src/components/ReCountTo/`

### 问题 40: 空 catch 块（应用代码）
- 文件: `src/utils/auth.ts` L110, `src/directives/permField/index.ts` L17

### 问题 41: 15+ 个 catch 块仅 console.error，无用户反馈
- 文件: `src/views/welcome/index.vue` (6个), `src/stores/notification.ts` (6个), `src/stores/permission.ts`, `src/store/modules/user.ts`

### 问题 42: 6+ 个 .then() 链无 .catch()
- 文件: `src/router/utils.ts` (最关键), `src/views/chatai/index.vue`, `src/views/ai-toolbox/prompt-library.vue`, `src/components/ReMap/src/Amap.vue`

### 问题 43: 7+ 个 async 函数无 try-catch
- 文件: `src/views/ai-toolbox/upscale.vue`, `src/views/ai-toolbox/remove-bg.vue`, `src/views/ai-toolbox/prompt-library.vue` (4个), `src/components/ReVxeTableBar/src/bar.tsx`

---

## 构建状态

| 项目 | 结果 |
|------|------|
| vue-tsc --noEmit | **失败** — ~85 个 TypeScript 错误 |
| pnpm build | **通过** — 0 错误，成功构建 (版本 7.0.0) |

### TypeScript 错误分类

| 类别 | 数量 | 主要文件 |
|------|------|----------|
| el-tag type 不匹配 | ~55 | 17 个文件 |
| 缺失模块/成员 | 4 | Amap.vue, workbench.ts, auth/index.ts, stores/index.ts |
| 缺失属性 | 7 | ReStatus, compliance/check, ai-practice, welcome, quota-management |
| 类型不兼容 | 8 | dashboard/index.vue, welcome/index.vue |
| 重复导出 | 8 | directives/index.ts, modules/ 下 4 个文件 |
| 参数类型错误 | 4+ | report.ts, shareMarket.ts, request.ts, course-design.vue 等 |
| decisionAdvisor 缺失 status | 7 | decisionAdvisor.ts |

---

## 路由覆盖率

| 项目 | 数量 |
|------|------|
| 总页面级 .vue 文件 | 82 |
| 已注册路由 | 75 (6 常量路由 + 69 Layout 子路由) |
| 未注册路由的页面 | 7 |

### 未注册路由的页面清单

| 文件 | 说明 |
|------|------|
| src/views/usage/index.vue | 无任何路由 |
| src/views/ai/copywriting.vue | 无任何路由 |
| src/views/system/audit.vue | 无任何路由 |
| src/views/system/quota.vue | 无任何路由 |
| src/views/system/roles.vue | 无任何路由 |
| src/views/system/workflow-engine.vue | 仅在已废弃的模块路由中 |
| src/views/system/workflow-monitor.vue | 仅在已废弃的模块路由中 |

---

## Mock API 清单

| 项目 | 数量 |
|------|------|
| 总 API 文件 | 53 |
| 纯真实调用 | 48 |
| 含 Mock/硬编码数据 | 5 |

### Mock API 详情

| 文件 | Mock 函数数 | 说明 |
|------|------------|------|
| src/api/audit.ts | 7 | 整个审计模块使用内存 Mock 数据 |
| src/api/user.ts | 3 | refreshTokenApi 永远返回 401; getMine 返回空用户; getMineLogs 返回空列表 |
| src/api/routes.ts | 1 | getAsyncRoutes 从客户端构建路由 |
| src/api/system.ts | 1 | getRoleMenu 从客户端构建菜单树 |
| src/api/dashboard.ts | 0 (5个catch fallback) | 真实 API 调用，但 catch 块返回硬编码空数据 |

---

## 修复建议优先级

**立即修复 (P0):**
1. `router/index.ts` L174: 包裹 JSON.parse 在 try-catch 中
2. `router/utils.ts` L225+L238: 为 getAsyncRoutes().then() 添加 .catch()
3. `useNav.ts` L113: 添加 AccountSettings 路由或改为已有路由
4. `lay-setting/index.vue` L327: 修复为 `onUnmounted(() => { removeMatchMedia() })`

**尽快修复 (P1):**
5. 提取 getUserInfo() 工具函数，统一处理 6 处 unsafe JSON.parse
6. 为 5 个高危删除操作添加 ElMessageBox.confirm
7. 修复 training/stats.vue 添加 ECharts dispose
8. 修复 ai-practice.vue 使用具名函数注册 resize 监听器
9. 为 upscale.vue 和 remove-bg.vue 添加 try-catch
