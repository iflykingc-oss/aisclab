# P0 BUG FIX: Employee 越权访问所有 Admin 页面

## 问题
E2E 测试发现 Employee 角色可以访问所有 Admin 专属路由（如 /system/quota-allocation、/material/review-workflow 等 18 个页面）。pure-admin 的 router.beforeEach 守卫虽然检查了 `to.meta.roles`，但可能因为某些路由的 meta.roles 为空而绕过。

## 根因分析
1. `src/router/index.ts` 的 `beforeEach` 守卫在行 ~149 检查 `to.meta?.roles`
2. 如果 `to.meta.roles` 为空（falsy），守卫直接放行
3. 部分路由的 meta.roles 可能在路由处理过程中被丢失或覆盖

## 修复要求

### 1. 修复 `src/router/index.ts` 的 beforeEach 守卫
- 在 `if (Cookies.get(multipleTabsKey) && userInfo)` 块内
- 确保对**所有**路由进行角色检查
- 如果 `to.meta.roles` 为空，向上查找父级路由的 roles
- 如果任何层级定义了 roles，必须验证用户角色匹配
- 不匹配则重定向到 `/error/403`

修复后的逻辑示例：
```ts
// 角色权限检查 — 检查 to.matched 所有层级的 roles
if (Cookies.get(multipleTabsKey) && userInfo) {
  const allRoles = new Set<string>();
  for (const item of to.matched) {
    if (item.meta?.roles && Array.isArray(item.meta.roles)) {
      item.meta.roles.forEach(r => allRoles.add(r));
    }
  }
  // 如果有任何角色限制，验证用户角色
  if (allRoles.size > 0 && !isOneOfArray([...allRoles], userInfo?.roles)) {
    return { path: "/error/403", query: { ... } };
  }
  // ... 其余逻辑保持不变
}
```

### 2. 确保所有路由模块的 meta.roles 配置正确
- 检查 `src/router/modules/system.ts` 中所有路由的 meta.roles
- 确保 `roles: ["admin"]` 和 `roles: ["admin", "employee"]` 正确设置
- 检查 `material.ts`, `chatai.ts`, `workflow.ts` 等所有模块

### 3. 验证
- 修复后运行 `pnpm build` 确保 0 errors
- 部署后验证 Employee 访问 Admin 页面应跳转 403

## 标准
- 不影响 Admin 用户的正常访问
- Employee 只能访问 roles 中包含 "employee" 的路由
- 不改变现有菜单和 UI 逻辑
