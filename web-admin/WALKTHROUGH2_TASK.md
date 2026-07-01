# Web 端第二次走查 — 全量修复任务

## 背景
上次修复了 36 个问题后，二次走查又发现 25 个新问题。本次要求**一次性全部修复**，不得遗漏。

## 项目路径
`C:\ai-material-manager-web\web-admin`

## P0 阻塞性问题（3个 — 必须修复）

### 1. layout JSON.parse 无 try-catch 保护
- **位置**: `src/layout/` 相关文件（可能是 `index.vue` 或 hooks）
- **问题**: `JSON.parse(localStorage.getItem(...))` 没有 try-catch，localStorage 数据损坏时直接崩溃白屏
- **修复**: 所有 JSON.parse 调用包裹 try-catch，解析失败返回默认值（空对象/空数组）
- **扫描范围**: 全项目扫描 `JSON.parse(` 调用，逐一加保护

### 2. /permission/manage 菜单无对应路由
- **问题**: 侧边栏显示了"权限管理"菜单项，但 `src/router/index.ts` 或 `src/router/modules/` 中没有注册对应路由
- **修复**: 要么创建 `/permission/manage` 路由 + 页面，要么从菜单中移除该入口（如果功能未开发）
- **标准**: 菜单项和路由必须一一对应，不允许有菜单无路由

### 3. router/modules 文件未被引用
- **问题**: `src/router/modules/` 下的模块文件定义了路由，但 `src/router/index.ts` 没有 import 和 spread 到 routes 数组
- **修复**: 检查所有 `src/router/modules/*.ts` 文件，确保每个都被 import 到 `index.ts` 并展开到路由数组
- **标准**: 模块文件数量 === import 数量，不多不少

## P1 高优先级问题（9个 — 必须修复）

### 4. 菜单重复项
- **问题**: 侧边栏出现重复的菜单项（如两个"模块调用统计"）
- **根因**: `src/layout/index.vue` 中硬编码了 `<el-menu-item>`，同时路由系统也定义了相同路由
- **修复**: 删除 layout 中所有硬编码菜单项，让路由系统自动生成菜单
- **验证**: 每个菜单项只出现一次

### 5. chatai isGenerating 状态泄漏
- **问题**: AI 聊天组件中 `isGenerating` 状态在组件卸载或出错后未被重置
- **修复**: 
  - onUnmounted 时重置 isGenerating = false
  - catch 错误时重置 isGenerating = false
  - 添加超时保护（超过 60s 自动重置）

### 6. category-manage 删除无确认
- **问题**: 删除分类时直接执行，没有二次确认弹窗
- **修复**: 使用 `ElMessageBox.confirm` 添加确认对话框，显示分类名称和删除后果提示

### 7. upload.vue 路由跳转错误
- **问题**: 上传页面中的路由跳转路径错误（可能指向不存在的路由）
- **修复**: 检查 upload.vue 中所有 `$router.push` 和 `<router-link>` 路径，确保与 `src/router/index.ts` 中注册的路径完全一致

### 8-12. 其他 P1 问题
- 自行阅读走查报告上下文，识别剩余 P1 问题并修复
- 包括但不限于：路由跳转、状态管理、错误处理、用户交互确认

## P2 中优先级问题（13个 — 必须修复）

### 13. 21 个未注册路由文件
- **问题**: `src/views/` 或 `src/modules/` 下有 21 个 .vue 页面文件存在，但没有对应的路由注册
- **修复**: 
  - 对于已开发的完整页面：在 `src/router/modules/` 创建对应路由并 import 到 index.ts
  - 对于"开发中"的 stub 页面：要么补全路由，要么从路由/菜单中隐藏
- **标准**: 每个 .vue 页面要么有路由，要么文件名带 `.stub.vue` 标记

### 14. 空状态嵌套 skeleton
- **问题**: 页面加载时同时显示骨架屏和空状态提示，视觉冲突
- **修复**: 加载态（skeleton）和数据为空态（el-empty）互斥，loading 时只显示 skeleton，加载完成后如果没有数据才显示 empty

### 15. any 类型滥用
- **问题**: TypeScript 代码中大量使用 `any` 类型，失去类型安全
- **修复**: 将关键路径的 `any` 替换为具体类型或 `unknown` + 类型守卫
- **范围**: 重点修复 API 响应、store state、props/emit 定义

## 执行标准

1. **生产级质量**: 所有修复必须加错误边界、类型安全、状态保护
2. **不引入新 Bug**: 每个修复点要确保不会导致其他功能异常
3. **构建验证**: 全部修复完成后运行 `pnpm build`，必须 0 errors 通过
4. **TypeScript 检查**: 运行 `npx vue-tsc --noEmit`，记录错误数（目标：比修复前减少）
5. **不改动无关代码**: 只修复报告中列出的问题，不做额外的"改进"或"重构"

## 交付要求

1. 修复完成后，列出每个问题的修复位置和修改内容
2. 运行 `pnpm build` 并报告结果
3. 报告 `vue-tsc --noEmit` 的错误数量
4. 如果有某个问题需要大幅重构无法在当前轮次完成，明确说明原因和预估工作量
