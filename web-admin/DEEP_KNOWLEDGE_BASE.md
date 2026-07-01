# AI 知识库深度优化 - 知识图谱 + 智能学习路径

## 任务目标
将 AI 知识库从"文档解析→课程生成"升级为**智能知识图谱 + 个性化学习路径**，构建竞品无法轻易复制的技术壁垒。

## 核心功能深化

### 1. 知识图谱引擎
**文件**: 新建 `src/utils/knowledgeGraph.ts` + 更新云函数

**功能要求**:
- **知识点自动提取**: 从文档中自动提取核心知识点（使用 AI NLP）
- **关联关系构建**: 自动识别知识点间的关联（前置/后置/并列/包含）
- **可视化展示**: 使用 ECharts Graph 展示知识图谱，支持交互
- **智能推荐**: 基于图谱推荐相关知识点和学习路径

**技术实现**:
```typescript
// 知识点结构
interface KnowledgePoint {
  id: string;
  title: string;
  description: string;
  difficulty: 1 | 2 | 3 | 4 | 5;
  tags: string[];
  prerequisites: string[];  // 前置知识点 ID
  relatedPoints: string[];  // 关联知识点 ID
  masteryLevel: number;     // 掌握度 0-100
}

// 知识图谱结构
interface KnowledgeGraph {
  nodes: KnowledgePoint[];
  edges: Array<{
    source: string;
    target: string;
    relation: 'prerequisite' | 'related' | 'contains' | 'extends';
    strength: number;  // 关联强度 0-1
  }>;
}
```

**云函数**: 更新 `generateCourse` 云函数
- 输入：解析后的文档内容
- 处理：
  1. 使用 AI 提取知识点（title, description, difficulty）
  2. 分析知识点间关联关系
  3. 构建知识图谱 JSON
  4. 存储到 `kb_knowledge_graphs` 集合
- 输出：图谱 ID + 可视化数据

### 2. 智能学习路径
**文件**: 新建 `src/views/system/smart-learning-path.vue` + 更新路由

**功能要求**:
- **个性化路径生成**: 基于员工角色、当前能力、学习目标生成路径
- **动态调整**: 根据学习表现实时调整路径难度和顺序
- **路径可视化**: 时间轴 + 进度条展示学习路径
- **智能跳过**: 已掌握知识点可跳过，加速学习

**技术实现**:
```typescript
// 学习路径结构
interface LearningPath {
  userId: string;
  roleId: string;
  targetCompetency: number;  // 目标能力值
  currentSteps: Array<{
    pointId: string;
    status: 'pending' | 'in_progress' | 'completed' | 'skipped';
    score?: number;
    timeSpent?: number;
    completedAt?: Date;
  }>;
  recommendedNext: string;  // 推荐下一步
  estimatedCompletion: Date;
}
```

**算法逻辑**:
1. 获取用户当前能力评估
2. 查询知识图谱，找到目标岗位所需知识点
3. 使用拓扑排序生成学习顺序（考虑前置依赖）
4. 根据用户历史表现调整难度和进度
5. 实时跟踪并动态调整

### 3. 知识掌握度评估
**文件**: 更新 `src/views/system/course-learn.vue`

**功能要求**:
- **多维度评估**: 记忆（30%）/ 理解（30%）/ 应用（25%）/ 分析（15%）
- **动态难度**: 根据答题表现自动调整题目难度
- **掌握度可视化**: 雷达图展示各维度掌握情况
- **薄弱点识别**: AI 分析错误模式，识别知识薄弱点

**云函数**: 新建 `assessKnowledge` 云函数
- 输入：userId, pointId, answers
- 处理：
  1. 评估各维度得分
  2. 更新知识图谱中的 masteryLevel
  3. 生成个性化反馈
  4. 推荐针对性练习
- 输出：评估报告 + 推荐内容

### 4. UI/UX 深化
**文件**: 更新知识库相关页面

**知识图谱可视化页**:
- 左侧：知识图谱（ECharts Graph，可交互）
- 右侧：选中知识点的详情和学习进度
- 顶部：掌握度统计和推荐学习路径

**智能学习路径页**:
- 时间轴展示学习路径
- 每个节点显示状态（待学习/进行中/已完成/可跳过）
- 进度条和预计完成时间
- 一键开始学习/跳过已掌握内容

**知识掌握度仪表盘**:
- 雷达图展示各维度掌握度
- 趋势图展示能力成长
- 薄弱点高亮显示
- AI 生成的个性化建议

## 数据库 Schema 更新

### kb_knowledge_graphs 集合
```json
{
  "_id": "graph_001",
  "docId": "doc_123",
  "shopId": "shop_456",
  "nodes": [...],
  "edges": [...],
  "createdAt": "2026-05-04T10:00:00Z",
  "updatedAt": "2026-05-04T10:00:00Z"
}
```

### kb_learning_paths 集合
```json
{
  "_id": "path_001",
  "userId": "user_789",
  "shopId": "shop_456",
  "roleId": "role_sales",
  "targetCompetency": 80,
  "currentSteps": [...],
  "recommendedNext": "point_123",
  "estimatedCompletion": "2026-06-01T00:00:00Z",
  "createdAt": "2026-05-04T10:00:00Z"
}
```

### kb_assessments 集合
```json
{
  "_id": "assess_001",
  "userId": "user_789",
  "pointId": "point_123",
  "shopId": "shop_456",
  "dimensions": {
    "memory": 85,
    "understanding": 70,
    "application": 60,
    "analysis": 50
  },
  "overallScore": 68,
  "weakPoints": ["application", "analysis"],
  "feedback": "建议加强实际应用练习...",
  "createdAt": "2026-05-04T10:00:00Z"
}
```

## 验收标准
1. 知识图谱可视化正常显示，支持交互
2. 智能学习路径生成准确，考虑前置依赖
3. 知识掌握度评估多维度，反馈具体可操作
4. 所有新功能 `pnpm build` 0 errors
5. 云函数部署成功，可通过 CLI 调用

## 执行顺序
1. 更新 `generateCourse` 云函数，支持知识图谱生成
2. 创建 `assessKnowledge` 云函数
3. 新建知识图谱可视化组件
4. 新建智能学习路径页面
5. 更新课程学习页，集成掌握度评估
6. 更新路由配置
7. 全量构建验证
