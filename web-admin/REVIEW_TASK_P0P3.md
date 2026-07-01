# P0-P3 代码审查与重构任务书

## 1. 背景
AI 物料管理系统 Web 端的 P0-P3 阶段包含核心业务功能。虽然目前能构建通过，但在权限控制、复杂交互和性能优化上需要达到生产级标准。

## 2. 审查范围
- **P0 核心**: templates, upload, ai-copywriting, review-workflow
- **P1 创新**: photo-recognition, compliance-check, batch-campaign
- **P2 增强**: data-screen, training, market
- **P3 共享**: cross-store-share, share-market

## 3. 审查标准
### A. 权限控制 (关键)
- [ ] **按钮级权限**: 确保不同角色（Admin/ShopAdmin/Employee）看到的按钮不同（如"删除"仅 Admin 可见）。使用 `v-permission` 或类似的指令/组件。
- [ ] **数据隔离**: 确保员工只能看到自己店铺的数据（如果有店铺 ID 字段）。

### B. 复杂交互优化
- [ ] **上传组件**: `upload.vue` 需要支持断点续传提示（模拟）、上传进度条、文件格式校验。
- [ ] **图片处理**: `photo-recognition` 和 `compliance-check` 需要图片预览、旋转、裁剪（或至少清晰的预览框）。
- [ ] **批量操作**: `batch-campaign` 和 `review-workflow` 需要支持多选、全选、批量审核/删除。

### C. 代码质量与性能
- [ ] **组件拆分**: 检查超过 400 行的文件，将"搜索栏"、"表格列"、"弹窗"拆分为子组件。
- [ ] **计算属性**: 复杂列表数据必须使用 `computed` 缓存，禁止在 `template` 中直接调用方法计算。
- [ ] **样式隔离**: 确保所有 `<style>` 都有 `scoped`，防止样式污染。

## 4. 执行动作
1. **阅读并重构**上述文件。
2. **重点修复**: 权限逻辑、上传体验、批量操作逻辑。
3. **最终验证**: 执行 `pnpm build` 确保 0 错误。
