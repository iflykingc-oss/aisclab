# Web 端全量 TS 类型修复任务

## 项目路径
`C:\ai-material-manager-web\web-admin`

## 目标
修复所有 84 个 vue-tsc 错误 + 之前未修复的 P1/P2/P3 问题。要求 `vue-tsc --noEmit` 错误数降到 0 或接近 0。

## 第一类：el-tag type 不匹配（~55 个错误）

**问题**：`el-tag` 的 `type` 属性传入了 string 类型，但 Element Plus 要求字面量类型 `"primary" | "success" | "warning" | "danger" | "info"`。

**修复策略**：不要逐个文件硬改，用类型断言或统一工具函数解决。

**方案 A（推荐）**：创建一个类型安全的 tag 类型转换函数：
```typescript
// src/utils/tag.ts
import type { TagType } from 'element-plus'
export function safeTagType(type: string | undefined | null): TagType {
  const valid: TagType[] = ['primary', 'success', 'warning', 'danger', 'info']
  return valid.includes(type as TagType) ? (type as TagType) : 'info'
}
```

然后在所有 el-tag 中使用：`:type="safeTagType(row.status)"`

**方案 B**：如果改动太大，在类型定义中扩展：
```typescript
// 在 shared types 中
export type TagTypeString = 'primary' | 'success' | 'warning' | 'danger' | 'info' | ''
```

**需要修复的文件**（从 vue-tsc 输出提取）：
- src/views/data-reports/anomaly-log.vue (L64, L90)
- src/views/data-reports/export-center.vue (L40)
- src/views/material/cross-store-share.vue (L36, L43)
- src/views/material/material-tools.vue (L38)
- src/views/material/review-workflow.vue (L357)
- src/views/material/share-links.vue (L126)
- src/views/system/ab-testing.vue (L32, L56)
- src/views/system/ai-practice.vue (L112, L175)
- src/views/system/audit-manage.vue (L166, L178, L189)
- src/views/system/audit.vue (L52)
- src/views/system/certification.vue (L40, L140, L151)
- src/views/system/course-design.vue (L101, L108, L207, L271)
- src/views/system/industry-prompts.vue (L384)
- src/views/system/knowledge-base.vue (L92)
- src/views/system/quota-logs.vue (L161)
- src/views/system/smart-learning-path.vue (L129)
- src/components/ai-toolbox/TaskProgress.vue (L46)
- src/layout/components/lay-notice/index.vue (L21, L34)

**要求**：用批量替换方式修复，不要逐个文件手动改。可以写一个 Python 脚本或 Claude Code 批量处理。

## 第二类：重复导出错误（~8 个）

**问题**：多个模块文件从同一个 API 文件导出了同名成员。

**修复策略**：在每个 directives/index.ts 和 modules/*.ts 文件中，对重复导出的成员使用显式重命名或移除重复导出。

**涉及文件**：
- `src/directives/index.ts` — `permField` 被 `./permission` 和其他模块重复导出
- `src/modules/ai/index.ts` — `generateCopy` 重复
- `src/modules/dashboard/index.ts` — `getDashboardStats` 重复
- `src/modules/material/index.ts` — `createCategory`, `downloadItem` 重复
- `src/modules/system/index.ts` — `getUserList`, `getPlanList`, `getCourseDetail` 重复

**修复方式**：检查每个文件中是否有 `export * from '...'` 和 `export { ... } from '...'` 重复的情况，移除重复的。

## 第三类：缺失模块（2 个）

- `src/components/ReMap/src/Amap.vue` L5 — 导入不存在的 `@/api/mock`
  **修复**：删除此 import 或创建空的 mock.ts 文件
  
- `src/stores/workbench.ts` L3 — 导入不存在的 `@/api/order`
  **修复**：删除此 import 或创建空的 order.ts 文件

## 第四类：缺失属性/类型不匹配（~15 个）

### `src/api/report.ts` (L63, L67, L71, L75)
**问题**：callFunction 参数类型不匹配，传入了 `{ name, data }` 但期望 string。
**修复**：检查 callFunction 的类型定义，修正参数格式。

### `src/api/shareMarket.ts` (L4, L8, L12, L16)
**问题**：同上，callFunction 参数类型不匹配。
**修复**：同上。

### `src/utils/decisionAdvisor.ts` (L79, L90, L108, L125, L136, L153, L171)
**问题**：Recommendation 对象缺少 `status` 字段。
**修复**：在类型定义中添加 `status?: string` 字段，或在构造时添加默认值。

### `src/utils/request.ts` (L75)
**问题**：Axios 拦截器类型不匹配。
**修复**：使用 `InternalAxiosRequestConfig` 替代 `RequestConfig`。

### `src/views/compliance/check.vue` (L297)
**问题**：访问不存在的 `suggestion` 属性。
**修复**：在类型定义中添加 `suggestion?: string` 或使用可选链。

### `src/views/dashboard/index.vue` (L55, L58, L61, L64)
**问题**：API 返回类型与实际赋值类型不匹配。
**修复**：使用正确的数据提取路径（可能是 `res.data` vs `res`）。

### `src/views/system/ai-practice.vue` (L176, L628, L639)
**问题**：`category` 属性不存在于场景类型，`CoachGenerateRequest/Response` 类型不完整。
**修复**：扩展相关类型定义。

### `src/views/system/quota-management.vue` (L67-70)
**问题**：访问空对象 `{}` 的属性。
**修复**：添加正确的类型定义。

### `src/views/system/quota.vue` (L32, L35, L36)
**问题**：`page` 属性不存在，`list` 和 `total` 不存在于数组类型。
**修复**：修正 API 调用和类型定义。

### `src/views/system/course-design.vue` (L501, L526)
**问题**：对象字面量不匹配 `Partial<MicroCourse>`。
**修复**：检查类型定义，确保所有字段匹配。

### `src/views/system/my-records.vue` (L95)
**问题**：`StudyMistake[]` 类型不匹配。
**修复**：统一类型定义。

## 第五类：其他

### `src/modules/auth/index.ts` (L13) 和 `src/stores/index.ts` (L7)
**问题**：`useUserStoreHook` 不存在，应为 `useUserStore`。
**修复**：全局替换 `useUserStoreHook` 为 `useUserStore`。

### `src/views/material/upload.vue` (L198)
**问题**：`unknown` 类型没有 `click` 方法。
**修复**：添加类型断言或正确的 ref 类型。

### `src/views/material/index.vue` (L235)
**问题**：字符串不匹配联合类型。
**修复**：使用类型断言或修复类型定义。

### `src/views/material/material-tools.vue` (L455, L559)
**问题**：类型不匹配 + 参数数量错误。
**修复**：修正类型和函数调用。

## 执行策略

1. **先处理批量类问题**（el-tag type、重复导出、useUserStoreHook）— 这些能一次性解决大量错误
2. **再处理缺失模块**（2 个文件）— 快速修复
3. **最后处理单个类型问题**（API 参数、类型定义扩展等）

## 交付要求

1. 全部修复完成后，运行 `npx vue-tsc --noEmit`，报告错误数
2. 运行 `pnpm build`，确认 0 errors
3. 如果某个 TS 错误确实需要大幅重构（比如改 API 签名），先标注说明，不要阻塞其他修复
4. 不要为了消除 TS 错误而引入运行时 bug — 保持原有逻辑不变，只改类型声明
