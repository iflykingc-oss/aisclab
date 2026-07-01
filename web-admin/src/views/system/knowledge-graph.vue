<template>
  <div class="page-container">
    <el-card>
      <template #header>
        <div class="page-header">
          <h2>知识图谱</h2>
          <el-button @click="resetView">重置视图</el-button>
        </div>
      </template>

      <!-- 图例 -->
      <div class="legend">
        <span class="legend-item"><span class="dot entity"></span> 实体节点</span>
        <span class="legend-item"><span class="dot concept"></span> 概念节点</span>
        <span class="legend-item"><span class="dot skill"></span> 技能节点</span>
        <span class="legend-item"><span class="line solid"></span> 关联关系</span>
      </div>

      <!-- 关系图 -->
      <div class="graph-container" ref="graphRef">
        <div
          v-for="node in graphNodes"
          :key="node.id"
          class="graph-node"
          :class="node.type"
          :style="{ left: node.x + 'px', top: node.y + 'px' }"
          @click="selectNode(node)"
        >
          {{ node.label }}
        </div>
        <svg class="graph-lines">
          <line
            v-for="edge in graphEdges"
            :key="edge.id"
            :x1="edge.x1" :y1="edge.y1" :x2="edge.x2" :y2="edge.y2"
            stroke="#dcdfe6" stroke-width="2"
          />
        </svg>
      </div>

      <!-- 节点详情 -->
      <el-drawer v-model="drawerVisible" :title="selectedNode?.label" size="360px">
        <div v-if="selectedNode">
          <el-descriptions :column="1" border>
            <el-descriptions-item label="类型">{{ selectedNode.type }}</el-descriptions-item>
            <el-descriptions-item label="描述">{{ selectedNode.desc }}</el-descriptions-item>
            <el-descriptions-item label="关联数">{{ selectedNode.connections }}</el-descriptions-item>
          </el-descriptions>
        </div>
      </el-drawer>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'

const drawerVisible = ref(false)
const selectedNode = ref<any>(null)

const graphNodes = ref([
  { id: 1, label: 'AI素材生成', type: 'entity', x: 350, y: 50, desc: '核心功能模块', connections: 5 },
  { id: 2, label: '大语言模型', type: 'concept', x: 120, y: 180, desc: '底层技术支撑', connections: 3 },
  { id: 3, label: '图像生成', type: 'concept', x: 580, y: 180, desc: '视觉内容生成能力', connections: 3 },
  { id: 4, label: '提示词工程', type: 'skill', x: 60, y: 340, desc: '关键操作技能', connections: 2 },
  { id: 5, label: '风格迁移', type: 'skill', x: 350, y: 340, desc: '图像风格转换技术', connections: 2 },
  { id: 6, label: '文案创作', type: 'skill', x: 640, y: 340, desc: '文本内容生成', connections: 2 },
  { id: 7, label: '质量评估', type: 'entity', x: 200, y: 480, desc: '输出质量把控', connections: 3 },
  { id: 8, label: '版权合规', type: 'entity', x: 500, y: 480, desc: '法律合规要求', connections: 2 }
])

const graphEdges = ref([
  { id: 'e1', x1: 350, y1: 80, x2: 120, y2: 160 },
  { id: 'e2', x1: 350, y1: 80, x2: 580, y2: 160 },
  { id: 'e3', x1: 120, y1: 210, x2: 60, y2: 320 },
  { id: 'e4', x1: 350, y1: 210, x2: 350, y2: 320 },
  { id: 'e5', x1: 580, y1: 210, x2: 640, y2: 320 },
  { id: 'e6', x1: 60, y1: 370, x2: 200, y2: 460 },
  { id: 'e7', x1: 350, y1: 370, x2: 200, y2: 460 },
  { id: 'e8', x1: 640, y1: 370, x2: 500, y2: 460 },
  { id: 'e9', x1: 350, y1: 80, x2: 350, y2: 320 },
  { id: 'e10', x1: 580, y1: 210, x2: 500, y2: 460 }
])

onMounted(() => { ElMessage.info('知识图谱已加载，点击节点查看详情') })

function selectNode(node: any) {
  selectedNode.value = node
  drawerVisible.value = true
}

function resetView() {
  selectedNode.value = null
  drawerVisible.value = false
  ElMessage.info('视图已重置')
}
</script>

<style scoped>
.page-container { padding: 16px; }
.page-header { display: flex; justify-content: space-between; align-items: center; }
.page-header h2 { margin: 0; font-size: 18px; color: #303133; }
.legend { display: flex; gap: 20px; margin-bottom: 16px; padding: 8px 12px; background: #f5f7fa; border-radius: 4px; }
.legend-item { display: flex; align-items: center; gap: 6px; font-size: 13px; color: #606266; }
.dot { width: 12px; height: 12px; border-radius: 50%; display: inline-block; }
.dot.entity { background: #409eff; }
.dot.concept { background: #67c23a; }
.dot.skill { background: #e6a23c; }
.line.solid { width: 20px; height: 2px; background: #dcdfe6; display: inline-block; border-radius: 1px; }
.graph-container { position: relative; width: 100%; height: 560px; background: #fafafa; border: 1px solid #ebeef5; border-radius: 8px; overflow: hidden; }
.graph-lines { position: absolute; top: 0; left: 0; width: 100%; height: 100%; pointer-events: none; z-index: 1; }
.graph-node { position: absolute; padding: 10px 18px; border-radius: 20px; font-size: 13px; font-weight: 500; cursor: pointer; z-index: 2; transition: transform 0.2s, box-shadow 0.2s; user-select: none; white-space: nowrap; }
.graph-node:hover { transform: scale(1.1); box-shadow: 0 4px 12px rgba(0,0,0,0.15); }
.graph-node.entity { background: #ecf5ff; color: #409eff; border: 1px solid #b3d8ff; }
.graph-node.concept { background: #f0f9eb; color: #67c23a; border: 1px solid #c2e7b0; }
.graph-node.skill { background: #fdf6ec; color: #e6a23c; border: 1px solid #f5dab1; }
</style>
