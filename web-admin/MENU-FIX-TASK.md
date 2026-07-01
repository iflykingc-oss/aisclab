
任务：修复菜单重复和 CSP 报错

问题描述：
1. 浏览器控制台报错 CSP 策略拦截了 `blob:` 和 `*.tcb-api.tencentcloudapi.com`。
2. 左侧菜单出现了两个“模块调用统计”。

步骤：
1. 检查 `index.html` 中的 CSP meta tag，确保包含 `worker-src 'self' blob:; child-src 'self' blob:;` 以及 `connect-src` 包含 `*.tcb-api.tencentcloudapi.com`。如果已经修复，确认无误。
2. 查找路由配置中关于“模块调用统计”的定义。
   - 检查 `src/api/routes.ts` 中是否有 `order` 模块定义为 `ai-usage`。
   - 检查 `src/router/modules` 下是否有 `order.ts` 或 `usage.ts` 也定义了相同的路由。
   - 检查 `src/router/modules/home.ts` 或其他文件是否有重复定义。
3. 如果发现重复定义，删除其中一个，确保菜单不重复。建议保留 `routes.ts` 中的动态路由定义，因为它包含角色权限控制。
4. 重新构建：`npm run build`
5. 部署：`npx cloudbase hosting deploy dist`

要求：
- 只修复语法错误和重复定义，不要修改业务逻辑。
- 保持代码格式不变。
- 修复后确保构建通过。
