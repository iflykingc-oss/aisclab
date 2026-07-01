# Web 端全量代码审计任务

## 项目路径
`C:\ai-material-manager-web\web-admin`

## 目标
对 Web 端进行全面代码审计，找出**所有**潜在问题，生成完整报告。先不修复，只找问题。

## 审计维度

### 1. 路由完整性
- 扫描 `src/views/` 和 `src/modules/` 下所有 `.vue` 文件
- 扫描 `src/router/modules/*.ts` 所有路由定义
- 对比 `src/router/index.ts` 的 import
- 找出：有页面没路由、有路由没页面、有菜单没路由、有路由没菜单的情况

### 2. JSON.parse 安全
- 全局搜索所有 `JSON.parse(` 调用
- 标记所有**没有** try-catch 包裹的调用
- 输出文件路径和行号

### 3. TypeScript 类型
- 运行 `npx vue-tsc --noEmit 2>&1 | Out-File C:\ai-material-manager-web\web-admin\tsc_errors.txt`
- 统计错误总数
- 分类：类型不匹配、any 滥用、缺失导入、其他

### 4. 空 catch 块和错误处理
- 搜索所有 `catch` 块，标记空 catch `catch {}` 或 `catch (e) {}` 中无任何处理的
- 搜索 `// @ts-ignore` 和 `// @ts-nocheck` 的使用
- 标记缺少 loading/error 状态的异步操作

### 5. 状态泄漏
- 检查所有 `ref()` 和 `reactive()` 在组件卸载时是否清理
- 搜索 `setInterval` / `setTimeout` 是否有对应的 `clearInterval` / `clearTimeout`
- 搜索 `onUnmounted` 是否正确使用

### 6. 菜单重复与不一致
- 检查 `src/layout/index.vue` 中是否有硬编码的 `<el-menu-item>`
- 对比路由模块中的菜单定义，找出重复项

### 7. 删除/危险操作无确认
- 搜索所有 `handleDelete`、`remove`、`destroy` 相关函数
- 检查是否使用了 `ElMessageBox.confirm` 进行二次确认
- 标记直接执行删除的操作

### 8. isGenerating 类状态
- 搜索所有 `isGenerating`、`isLoading`、`isSubmitting` 状态
- 检查是否在 catch 和 finally 中正确重置
- 检查是否在 onUnmounted 中清理

### 9. 路由跳转正确性
- 搜索所有 `$router.push`、`router.push`、`<router-link :to=` 
- 验证跳转路径是否在路由表中存在

### 10. 构建验证
- 运行 `pnpm build 2>&1 | Out-File C:\ai-material-manager-web\web-admin\build_output.txt`
- 确认 0 errors

### 11. Mock API 检查
- 检查 `src/api/*.ts` 文件，标记返回硬编码 Mock 数据而非调用云函数的 API
- 搜索 `return { code: 0, data:` 等硬编码返回模式

### 12. 内存泄漏风险
- 搜索 ECharts 使用，检查是否有 `dispose()` 清理
- 搜索事件监听 `addEventListener`，检查是否有 `removeEventListener`

## 输出格式

将审计结果写入 `C:\ai-material-manager-web\web-admin\AUDIT_REPORT.md`，格式如下：

```markdown
# 全量审计报告

## 统计摘要
- P0 阻塞性问题: X 个
- P1 高优先级: X 个
- P2 中优先级: X 个
- P3 低优先级: X 个

## P0 问题清单
### 问题 1: [标题]
- 文件: `src/xxx/xxx.vue`
- 行号: L42
- 描述: ...
- 风险: 会导致白屏/崩溃

## P1 问题清单
...

## P2 问题清单
...

## 构建状态
- vue-tsc 错误数: X
- pnpm build: 通过/失败

## 路由覆盖率
- 总页面数: X
- 已注册路由: X
- 未注册路由: X（列出）

## Mock API 清单
- 总 API 文件: X
- 真实调用: X
- Mock 数据: X（列出）
```

## 执行要求
1. 只审计，不修复
2. 每个问题必须标注具体文件路径和行号
3. 用 grep/findstr 等工具扫描，不要凭记忆
4. 报告必须完整，不要遗漏
