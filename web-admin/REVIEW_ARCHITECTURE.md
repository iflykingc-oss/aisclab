# Web 端商业级重构任务书

## 1. 目标
将 AI 物料管理系统 Web 端从“功能堆砌”重构为**企业级 SaaS 架构**。
核心原则：**高内聚、低耦合、可扩展、强类型。**

## 2. 重构范围
覆盖 P0-P5 所有页面、API、组件及路由配置。
**保留所有现有功能**，仅做底层架构和代码质量升级。

## 3. 核心改造标准（必须达成）

### A. 目录架构 (Feature-Based)
- 摒弃按文件类型分类（`views/`, `api/`），改为按**业务域**聚合。
- 标准结构：`src/modules/{module_name}/`，内部包含 `views`, `api`, `components`, `types`。
- 核心模块示例：`auth`, `system`, `material`, `ai`, `report`, `knowledge`, `practice`。

### B. 全局状态管理 (Pinia)
- 引入/完善 Pinia，禁止跨组件 Props 透传（Prop Drilling）。
- 必须包含的 Store：
  - `useUserStore`: 用户信息、角色、权限、Token。
  - `useAppStore`: 全局配置、侧边栏状态、主题。
  - `useCacheStore`: 路由缓存（KeepAlive）。
  - `useDictStore`: 全局字典数据。

### C. 网络请求层 (Axios Encapsulation)
- 封装 `src/utils/request.ts`：
  - **请求拦截**：自动注入 Bearer Token。
  - **响应拦截**：
    - HTTP 状态码处理。
    - 业务状态码处理（如 Token 过期自动刷新或跳转登录）。
    - 全局错误消息提示（`ElMessage.error`）。
  - **重试机制**：支持网络错误自动重试。

### D. 权限体系 (RBAC 2.0)
- **路由权限**：基于角色（Admin/ShopAdmin/Employee）动态生成路由表，无权路由自动过滤。
- **按钮权限**：封装 `v-permission` 指令（如 `v-permission="['material:add']"`）。
- **数据权限**：API 请求自动携带当前店铺 ID（ShopId），员工只能看本店数据。

### E. 业务组件沉淀
- 提取高频逻辑为通用组件：
  - `PaginationTable`: 集成查询、分页、加载、空状态的表格封装。
  - `ImageUpload`: 集成压缩、预览、进度条、拖拽上传的组件。

## 4. 执行要求
1. **全量阅读**：读取当前 `src` 目录结构及关键文件。
2. **自主重构**：
   - 移动文件至新目录结构。
   - 重写 `request.ts` 和路由逻辑。
   - 提取 Stores。
   - 修复重构带来的路径引用错误。
3. **验证交付**：
   - 重构完成后，必须执行 `pnpm build`，确保 **0 Error**。
   - 输出重构摘要，说明目录变化及核心改进。
