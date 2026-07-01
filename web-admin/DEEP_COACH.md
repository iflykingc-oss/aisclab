# AI 陪练深度优化 - 多维能力模型 + 情景模拟 + 行为分析

## 任务目标
将 AI 陪练从"简单对话 + 单一评分"升级为**多维度能力评估 + 复杂情景模拟 + 深度行为分析**，打造行业领先的培训体验。

## 核心功能深化

### 1. 多维能力模型体系
**文件**: 新建 `src/utils/competencyModel.ts` + 更新云函数

**功能要求**:
- **岗位能力模型**: 为不同岗位定义专属能力模型
  - 销售岗：沟通技巧 (25%) / 产品知识 (25%) / 异议处理 (20%) / 成交能力 (15%) / 客户关系 (15%)
  - 客服岗：情绪控制 (25%) / 问题解决 (25%) / 话术规范 (20%) / 响应速度 (15%) / 满意度 (15%)
  - 管理岗：团队协调 (25%) / 决策能力 (20%) / 冲突处理 (20%) / 目标管理 (20%) / 激励能力 (15%)
- **能力等级定义**: 初学者 (0-30) / 进阶者 (30-60) / 熟练者 (60-85) / 专家 (85-100)
- **能力成长追踪**: 记录每次练习后的能力变化，生成成长曲线
- **瓶颈期预测**: 基于历史数据预测能力 plateau 期，提前干预

**技术实现**:
```typescript
interface CompetencyModel {
  id: string;
  roleType: 'sales' | 'service' | 'management' | 'custom';
  dimensions: Array<{
    key: string;
    name: string;
    weight: number;  // 权重 0-1
    description: string;
    levels: Array<{
      min: number;
      max: number;
      label: string;
      behavior: string;  // 该等级典型行为描述
    }>;
  }>;
}

interface UserCompetency {
  userId: string;
  shopId: string;
  roleId: string;
  modelId: string;
  scores: Record<string, number>;  // dimension key -> score
  history: Array<{
    date: string;
    scores: Record<string, number>;
    sessionId: string;
  }>;
  overallScore: number;
  level: 'beginner' | 'intermediate' | 'advanced' | 'expert';
  strengths: string[];   // 优势维度
  weaknesses: string[];  // 待提升维度
  predictedPlateau?: Date;  // 预测瓶颈期
}
```

### 2. 复杂情景模拟器
**文件**: 新建 `src/views/system/scenario-simulator.vue`

**功能要求**:
- **多轮情景模拟**: 支持 5-10 轮复杂对话场景
  - 客户投诉处理（情绪升级 → 安抚 → 解决 → 跟进）
  - 价格谈判（异议 → 让步 → 价值传递 → 成交）
  - 危机处理（突发事件 → 应急响应 → 沟通协调 → 复盘）
- **动态难度调整**: 根据用户表现实时调整"客户"难度
  - 简单：配合度高，问题明确
  - 中等：有合理异议，需要引导
  - 困难：情绪化，问题复杂，多重异议
- **分支剧情**: 不同回复触发不同剧情分支
- **时间压力**: 可选限时回复模式，模拟真实压力

**情景剧本结构**:
```typescript
interface ScenarioScript {
  id: string;
  title: string;
  roleType: string;
  difficulty: 1 | 2 | 3 | 4 | 5;
  background: string;  // 情景背景
  customerPersona: {
    name: string;
    mood: 'calm' | 'frustrated' | 'angry' | 'urgent';
    goals: string[];
    objections: string[];
    triggers: string[];  // 触发情绪变化的关键词
  };
  phases: Array<{
    name: string;  // 阶段名称（如：开场、异议、成交）
    customerOpening: string;
    expectedResponses: string[];  // 期望回复类型
    scoringCriteria: Record<string, number>;  // 评分维度权重
    branchConditions: Array<{
      condition: (response: string) => boolean;
      nextPhase: string;
      customerReaction: string;
    }>;
  }>;
}
```

### 3. 行为分析引擎
**文件**: 新建 `src/utils/behaviorAnalysis.ts` + 更新云函数

**功能要求**:
- **回复模式分析**:
  - 话术结构：开场白 → 需求挖掘 → 价值传递 → 促成动作
  - 语言特征：专业术语使用频率、积极词汇比例、疑问句使用
  - 回复长度：过短（敷衍）/ 适中 / 过长（啰嗦）
- **情绪控制分析**:
  - 情绪稳定性：面对挑衅/拒绝时的情绪变化
  - 共情能力：是否识别并回应客户情绪
  - 压力应对：限时模式下的表现变化
- **话术技巧评分**:
  - 开放式提问比例
  - 确认理解频率（"您的意思是..."）
  - 价值传递清晰度
  - 促成动作时机把握

**分析输出**:
```typescript
interface BehaviorAnalysis {
  sessionId: string;
  userId: string;
  transcript: Array<{
    role: 'user' | 'assistant';
    content: string;
    timestamp: Date;
    responseTime?: number;  // 回复耗时 (秒)
  }>;
  metrics: {
    avgResponseTime: number;
    openQuestionRatio: number;  // 开放式提问比例
    empathyScore: number;       // 共情得分
   情绪Stability: number;     // 情绪稳定性
    structureScore: number;    // 话术结构得分
    persuasionScore: number;   // 说服力得分
  };
  insights: Array<{
    type: 'strength' | 'weakness' | 'suggestion';
    category: string;
    description: string;
    example: string;  // 具体示例
    improvement: string;  // 改进建议
  }>;
  overallRating: number;
}
```

### 4. 成长轨迹与预测
**文件**: 新建 `src/views/system/growth-tracker.vue`

**功能要求**:
- **能力成长曲线**: ECharts 折线图展示各维度能力随时间变化
- **练习热力图**: 日历热力图展示练习频率和强度
- **瓶颈期预警**: 识别能力 plateau，推荐针对性练习
- **成就系统**: 里程碑奖励（连续练习、能力突破、满分通过）
- **同行对比**: 匿名对比同岗位平均水平和 Top 10% 水平

### 5. AI 深度反馈
**云函数**: 更新 `endTutorSession` + 新建 `generateFeedback`

**功能要求**:
- **逐句点评**: 对关键对话进行逐句分析点评
- **话术优化建议**: 提供具体可操作的优化话术示例
- **对比分析**: 与优秀案例对比，找出差距
- **个性化练习计划**: 基于薄弱环节生成专属练习计划

**反馈示例**:
```
📊 本次陪练报告

✅ 亮点：
1. 开场白专业，快速建立信任（"您好，我是 XX，很高兴为您服务"）
2. 有效使用开放式提问挖掘需求（"您主要关心哪些方面？"）

⚠️ 待提升：
1. 客户表达不满时，未及时共情（建议："理解您的感受，这确实令人困扰"）
2. 价值传递不够具体，缺乏数据支撑（建议："使用我们产品的客户平均提升 30% 效率"）

🎯 针对性练习：
1. 共情话术练习（5 分钟）
2. 数据化表达练习（3 个场景）
```

## UI/UX 深化

### 情景模拟页
- 左侧：情景背景和客户人设卡片
- 中间：对话界面（支持打字、语音输入）
- 右侧：实时能力分析雷达图
- 顶部：进度条、难度指示、计时器

### 行为分析页
- 对话时间轴（可点击查看详情）
- 情绪曲线（客户情绪 vs 员工情绪）
- 话术结构分析图
- 关键节点标记（高光时刻/失误时刻）

### 成长轨迹页
- 能力雷达图（当前 vs 目标 vs 行业平均）
- 成长曲线（近 30 天趋势）
- 练习热力图
- 成就徽章墙
- 个性化建议卡片

## 数据库 Schema 更新

### kb_competency_models 集合
```json
{
  "_id": "model_sales_001",
  "roleType": "sales",
  "shopId": "shop_456",
  "dimensions": [...],
  "isDefault": true,
  "createdAt": "2026-05-04T10:00:00Z"
}
```

### kb_user_competency 集合
```json
{
  "_id": "uc_001",
  "userId": "user_789",
  "shopId": "shop_456",
  "modelId": "model_sales_001",
  "scores": {"communication": 75, "product_knowledge": 60, ...},
  "history": [...],
  "overallScore": 68,
  "level": "intermediate",
  "predictedPlateau": "2026-06-15T00:00:00Z"
}
```

### kb_behavior_analyses 集合
```json
{
  "_id": "ba_001",
  "sessionId": "session_123",
  "userId": "user_789",
  "shopId": "shop_456",
  "metrics": {...},
  "insights": [...],
  "overallRating": 72,
  "createdAt": "2026-05-04T10:00:00Z"
}
```

## 验收标准
1. 多维能力模型可配置，支持自定义岗位
2. 情景模拟支持 5+ 轮复杂对话，分支剧情正常
3. 行为分析引擎输出具体可操作的反馈
4. 成长轨迹可视化清晰，预测准确
5. 所有新功能 `pnpm build` 0 errors
6. 云函数部署成功

## 执行顺序
1. 创建能力模型数据结构和云函数
2. 开发情景模拟器组件
3. 实现行为分析引擎
4. 开发成长轨迹页面
5. 更新陪练对话页，集成深度分析
6. 更新路由配置
7. 全量构建验证
