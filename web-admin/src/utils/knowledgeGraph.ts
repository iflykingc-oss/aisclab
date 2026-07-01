import type {
  KnowledgeGraphNode,
  KnowledgeGraphEdge,
  KnowledgeGraph,
  GraphNodeECharts,
  GraphEdgeECharts,
  GraphEChartsData,
  LearningStep,
  LearningPath,
  AssessmentDimensions,
  AssessmentReport
} from '@/types/knowledgeBase'

const CATEGORY_COLORS = [
  '#5470c6', '#91cc75', '#fac858', '#ee6666', '#73c0de',
  '#3ba272', '#fc8452', '#9a60b4', '#ea7ccc', '#48b8d0'
]

const DIFFICULTY_LABELS: Record<number, string> = {
  1: '入门',
  2: '基础',
  3: '进阶',
  4: '高级',
  5: '专家'
}

const RELATION_LABELS: Record<string, string> = {
  prerequisite: '前置依赖',
  related: '关联知识',
  contains: '包含',
  extends: '扩展延伸'
}

export function transformToEChartsData(graph: KnowledgeGraph): GraphEChartsData {
  const categoryMap = new Map<string, number>()
  let categoryIdx = 0

  const nodes: GraphNodeECharts[] = graph.nodes.map(node => {
    const cat = node.category || node.chapterId || 'default'
    if (!categoryMap.has(cat)) {
      categoryMap.set(cat, categoryIdx++)
    }
    const catIndex = categoryMap.get(cat)!
    const mastery = node.masteryLevel || 0
    const size = 20 + node.difficulty * 8

    return {
      id: node.kpId || node.id,
      name: node.title,
      symbolSize: size,
      category: catIndex,
      value: mastery,
      itemStyle: {
        borderColor: mastery >= 80 ? '#67c23a' : mastery >= 60 ? '#e6a23c' : '#f56c6c',
        borderWidth: 2
      },
      label: {
        show: true,
        formatter: node.title.length > 8 ? node.title.substring(0, 8) + '...' : node.title,
        fontSize: 11
      }
    }
  })

  const edges: GraphEdgeECharts[] = graph.edges.map(edge => ({
    source: edge.source,
    target: edge.target,
    value: edge.strength,
    lineStyle: {
      width: 1 + edge.strength * 3,
      type: edge.relation === 'prerequisite' ? 'solid' : 'dashed',
      color: edge.relation === 'prerequisite' ? '#5470c6' : '#91cc75',
      curveness: 0.2
    }
  }))

  const categories = Array.from(categoryMap.keys()).map(name => ({ name }))

  return { nodes, edges, categories }
}

export function getDifficultyLabel(level: number): string {
  return DIFFICULTY_LABELS[level] || '未知'
}

export function getDifficultyTagType(level: number): 'success' | 'warning' | 'danger' | 'info' {
  if (level <= 2) return 'success'
  if (level <= 3) return 'info'
  if (level <= 4) return 'warning'
  return 'danger'
}

export function getRelationLabel(relation: string): string {
  return RELATION_LABELS[relation] || relation
}

export function calculateOverallMastery(dimensions: AssessmentDimensions): number {
  return Math.round(
    dimensions.memory * 0.3 +
    dimensions.understanding * 0.3 +
    dimensions.application * 0.25 +
    dimensions.analysis * 0.15
  )
}

export function getDimensionLabel(key: string): string {
  const labels: Record<string, string> = {
    memory: '记忆',
    understanding: '理解',
    application: '应用',
    analysis: '分析'
  }
  return labels[key] || key
}

export function getWeakPoints(dimensions: AssessmentDimensions): string[] {
  const avg = calculateOverallMastery(dimensions)
  const weak: string[] = []
  for (const [key, val] of Object.entries(dimensions)) {
    if (val < avg * 0.8 || val < 60) {
      weak.push(key)
    }
  }
  return weak
}

export function generateAssessmentReport(
  dimensions: AssessmentDimensions,
  feedback: string,
  recommendations: string[]
): AssessmentReport {
  return {
    dimensions,
    overallScore: calculateOverallMastery(dimensions),
    weakPoints: getWeakPoints(dimensions),
    feedback,
    recommendations,
    radarData: [
      dimensions.memory,
      dimensions.understanding,
      dimensions.application,
      dimensions.analysis
    ]
  }
}

export function topologicalSort(nodes: KnowledgeGraphNode[], edges: KnowledgeGraphEdge[]): string[] {
  const inDegree = new Map<string, number>()
  const adjacency = new Map<string, string[]>()

  for (const node of nodes) {
    const id = node.kpId || node.id
    inDegree.set(id, 0)
    adjacency.set(id, [])
  }

  for (const edge of edges) {
    if (edge.relation === 'prerequisite') {
      adjacency.get(edge.source)?.push(edge.target)
      inDegree.set(edge.target, (inDegree.get(edge.target) || 0) + 1)
    }
  }

  const queue: string[] = []
  for (const [id, deg] of inDegree) {
    if (deg === 0) queue.push(id)
  }

  const sorted: string[] = []
  while (queue.length > 0) {
    const current = queue.shift()!
    sorted.push(current)
    for (const neighbor of adjacency.get(current) || []) {
      const newDeg = (inDegree.get(neighbor) || 1) - 1
      inDegree.set(neighbor, newDeg)
      if (newDeg === 0) queue.push(neighbor)
    }
  }

  return sorted
}

export function buildLearningSteps(
  nodes: KnowledgeGraphNode[],
  edges: KnowledgeGraphEdge[],
  masteryMap: Map<string, number>
): LearningStep[] {
  const sorted = topologicalSort(nodes, edges)
  const nodeMap = new Map(nodes.map(n => [n.kpId || n.id, n]))

  return sorted.map((id, index) => {
    const node = nodeMap.get(id)!
    const mastery = masteryMap.get(id) || 0
    let status: LearningStep['status'] = 'pending'
    if (mastery >= 80) status = 'completed'
    else if (mastery >= 60) status = 'skipped'

    return {
      pointId: id,
      title: node.title,
      chapterTitle: node.category || '',
      difficulty: node.difficulty,
      status,
      score: mastery,
      order: index + 1
    }
  })
}

export function getCategoryColor(index: number): string {
  return CATEGORY_COLORS[index % CATEGORY_COLORS.length]
}
