# AI 知识库核心架构设计文档 (V1.0)

## 1. 概述
构建企业级 AI 知识库与培训系统。核心能力：多模态文档解析、AI 自动课程生成、角色扮演陪练、SaaS 级权限管控。

## 2. 数据库设计 (CloudBase Collections)

### 2.1 权限与配置 (SaaS Core)
| 集合名 | 用途 | 关键字段 |
| :--- | :--- | :--- |
| `sys_tenant_config` | 租户/店铺配置 | `shopId`, `ai_enabled` (bool), `kb_enabled` (bool), `tutor_enabled` (bool), `token_quota` (number) |
| `sys_permissions` | 角色功能权限 | `roleId`, `permissions` (array: ['kb:upload', 'kb:ai_parse', 'kb:tutor']) |

### 2.2 知识库核心数据 (Knowledge Graph)
| 集合名 | 用途 | 关键字段 |
| :--- | :--- | :--- |
| `kb_documents` | 原始文件 | `docId`, `shopId`, `fileUrl`, `parseStatus` ('pending', 'processing', 'success', 'failed'), `textContent` (全文) |
| `kb_courses` | 课程大纲 | `courseId`, `docId`, `title`, `summary`, `structure` (JSON tree) |
| `kb_chapters` | 章节 | `chapterId`, `courseId`, `title`, `order` |
| `kb_knowledge_points` | **核心：知识卡片** | `kpId`, `chapterId`, `title`, `summary`, `content`, `sourceRef` (原文引用), `vectorEmbedding` (预留) |
| `kb_quizzes` | 测验题 | `quizId`, `kpId`, `type` ('single', 'boolean'), `question`, `options`, `answer`, `explanation` |
| `kb_study_records` | 学习轨迹 | `recordId`, `userId`, `courseId`, `progress` (%), `score`, `mistakes` (Array) |

## 3. 云函数 Pipeline (核心逻辑)

### 3.1 `trigger_kb_parse` (文档解析引擎)
*   **触发器**：`kb_documents` 集合新增记录。
*   **逻辑**：
    1.  检查租户权限 (`sys_tenant_config`), 若无 `ai_enabled` 则终止。
    2.  调用 OCR/PDF 解析服务 (Mock 或真实), 提取 `textContent`。
    3.  更新文档状态为 `success`。
    4.  **自动触发下一步**：调用 `ai_generate_course`。

### 3.2 `ai_generate_course` (AI 课程生成器)
*   **触发器**：文档解析成功。
*   **逻辑**：
    1.  构造 Prompt：`"请根据以下文档内容，生成一份结构化课程。包含：1.课程大纲 (JSON 树)。2.提取核心知识点 (标题 + 摘要 + 原文引用)。3.为每个知识点生成 2 道测验题。"`
    2.  调用 LLM API。
    3.  解析 LLM 返回的 JSON，批量写入 `kb_courses`, `kb_chapters`, `kb_knowledge_points`, `kb_quizzes`。

### 3.3 `kb_tutor_chat` (AI 陪练对话)
*   **接口**：前端传入 `message` 和 `scenarioContext`。
*   **逻辑**：
    1.  根据 `scenarioContext` (知识点) 构建 System Prompt (设定角色性格和考核目标)。
    2.  记录对话历史。
    3.  调用 LLM 回复。
    4.  **后台隐式评分**：并行调用 LLM 评估用户回答是否命中关键得分点。

## 4. 前端交互规范
*   **权限拦截**：所有 API 调用前，前端拦截器检查本地 Store 中的权限标识。若无权限，弹窗引导"联系超管开通"。
*   **加载体验**：解析和生成过程较长 (1-3 分钟)，前端需展示**动态进度条**和**AI 思考动画** (如："正在提取关键知识点... 正在生成考题...")。
