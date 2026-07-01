<template>
  <view class="knowledge-page">
    <!-- 课程详情视图 -->
    <view v-if="detailCourse" class="detail-view">
      <view class="detail-header">
        <u-icon name="arrow-left" size="36" @click="closeDetail"></u-icon>
        <text class="detail-title">{{ detailCourse.title }}</text>
        <view style="width: 36rpx;"></view>
      </view>

      <view v-if="detailLoading" class="loading-wrap">
        <u-loading-icon mode="semicircle" size="40"></u-loading-icon>
        <text class="loading-text">加载课程内容...</text>
      </view>

      <view v-else class="detail-body">
        <view v-if="courseDetail" class="course-structure">
          <view v-for="chapter in courseDetail.chapters" :key="chapter._id" class="chapter-block">
            <view class="chapter-title">{{ chapter.title }}</view>

            <view v-for="kp in chapter.knowledge_points" :key="kp._id" class="kp-block">
              <view class="kp-header" @click="toggleKp(kp._id)">
                <u-icon :name="expandedKps.includes(kp._id) ? 'arrow-up' : 'arrow-down'" size="28"></u-icon>
                <text class="kp-title">{{ kp.title }}</text>
                <u-tag v-if="kp.learned" type="success" size="mini">已学</u-tag>
              </view>

              <view v-if="expandedKps.includes(kp._id)" class="kp-content">
                <text class="kp-text">{{ kp.content }}</text>

                <!-- 测验 -->
                <view v-for="quiz in kp.quizzes" :key="quiz._id" class="quiz-card">
                  <view class="quiz-question">{{ quiz.question }}</view>
                  <view v-if="quiz.type === 'single_choice'" class="quiz-options">
                    <view
                      v-for="(opt, oi) in quiz.options"
                      :key="oi"
                      class="quiz-option"
                      :class="{
                        selected: quizAnswers[quiz._id] === oi,
                        correct: quizResults[quiz._id]?.submitted && oi === quizResults[quiz._id].correctIndex,
                        wrong: quizResults[quiz._id]?.submitted && quizAnswers[quiz._id] === oi && oi !== quizResults[quiz._id].correctIndex
                      }"
                      @click="selectOption(quiz._id, oi)"
                    >
                      <text class="option-label">{{ ['A', 'B', 'C', 'D'][oi] }}</text>
                      <text>{{ opt }}</text>
                    </view>
                  </view>
                  <view v-else-if="quiz.type === 'boolean'" class="quiz-options">
                    <view
                      class="quiz-option"
                      :class="{
                        selected: quizAnswers[quiz._id] === true,
                        correct: quizResults[quiz._id]?.submitted && quizResults[quiz._id].answer === true,
                        wrong: quizResults[quiz._id]?.submitted && quizAnswers[quiz._id] === true && quizResults[quiz._id].answer !== true
                      }"
                      @click="selectOption(quiz._id, true)"
                    >正确</view>
                    <view
                      class="quiz-option"
                      :class="{
                        selected: quizAnswers[quiz._id] === false,
                        correct: quizResults[quiz._id]?.submitted && quizResults[quiz._id].answer === false,
                        wrong: quizResults[quiz._id]?.submitted && quizAnswers[quiz._id] === false && quizResults[quiz._id].answer !== false
                      }"
                      @click="selectOption(quiz._id, false)"
                    >错误</view>
                  </view>
                  <view v-if="quizResults[quiz._id]?.submitted" class="quiz-result">
                    <u-icon
                      :name="quizResults[quiz._id].correct ? 'checkmark-circle' : 'close-circle'"
                      :color="quizResults[quiz._id].correct ? '#67c23a' : '#f56c6c'"
                      size="32"
                    ></u-icon>
                    <text :class="quizResults[quiz._id].correct ? 'result-correct' : 'result-wrong'">
                      {{ quizResults[quiz._id].correct ? '回答正确！' : '回答错误' }}
                    </text>
                    <text v-if="quizResults[quiz._id].explanation" class="explanation">
                      {{ quizResults[quiz._id].explanation }}
                    </text>
                  </view>
                  <view v-if="!quizResults[quiz._id]?.submitted" class="quiz-submit">
                    <u-button
                      type="primary"
                      size="mini"
                      :disabled="quizAnswers[quiz._id] === undefined"
                      @click="submitQuiz(quiz)"
                    >提交答案</u-button>
                  </view>
                </view>

                <u-button
                  v-if="!kp.learned"
                  type="success"
                  size="mini"
                  class="mark-learned-btn"
                  @click="markLearned(kp._id)"
                >标记已学</u-button>
              </view>
            </view>
          </view>

          <u-empty v-if="!courseDetail.chapters || courseDetail.chapters.length === 0" description="暂无课程内容"></u-empty>
        </view>
      </view>
    </view>

    <!-- 课程列表视图 -->
    <view v-else>
      <view class="header">
        <text class="title">知识库</text>
        <text class="desc">AI 智能课程，学习 + 测验</text>
      </view>

      <view class="stats-row">
        <view class="stat-card">
          <text class="stat-value">{{ stats.totalCourses }}</text>
          <text class="stat-label">课程数</text>
        </view>
        <view class="stat-card">
          <text class="stat-value">{{ stats.completed }}</text>
          <text class="stat-label">已完成</text>
        </view>
        <view class="stat-card">
          <text class="stat-value">{{ stats.totalQuizzes }}</text>
          <text class="stat-label">总题目</text>
        </view>
      </view>

      <view v-if="loading" class="loading-wrap">
        <u-loading-icon mode="semicircle" size="40"></u-loading-icon>
        <text class="loading-text">加载课程列表...</text>
      </view>

      <view v-else class="course-list">
        <view
          v-for="course in courseList"
          :key="course._id"
          class="course-card"
          @click="openCourse(course)"
        >
          <view class="course-icon" :style="{ background: courseColor(course) }">
            <text>{{ course.title?.charAt(0) }}</text>
          </view>
          <view class="course-info">
            <text class="course-name">{{ course.title }}</text>
            <text class="course-meta">
              {{ course.chapter_count || 0 }} 章 · {{ course.knowledge_point_count || 0 }} 知识点 · {{ course.quiz_count || 0 }} 题
            </text>
            <view v-if="course.progress !== undefined" class="progress-bar">
              <view class="progress-fill" :style="{ width: course.progress + '%' }"></view>
            </view>
          </view>
          <u-icon name="arrow-right" size="28" color="#c0c4cc"></u-icon>
        </view>
      </view>

      <u-empty v-if="!loading && courseList.length === 0" description="暂无课程，请先上传文档生成课程"></u-empty>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { getCourseList, getCourseDetail, submitQuizAnswer as apiSubmitQuiz, markKnowledgePointLearned } from '@/api/knowledge.js'

interface Course {
  _id: string
  title: string
  chapter_count: number
  knowledge_point_count: number
  quiz_count: number
  progress?: number
  status?: string
}

interface Chapter {
  _id: string
  title: string
  knowledge_points: KnowledgePoint[]
}

interface KnowledgePoint {
  _id: string
  title: string
  content: string
  learned?: boolean
  quizzes: Quiz[]
}

interface Quiz {
  _id: string
  question: string
  type: 'single_choice' | 'boolean'
  options?: string[]
  correct_answer?: any
}

interface CourseDetailData {
  chapters: Chapter[]
}

interface QuizResult {
  submitted: boolean
  correct: boolean
  correctIndex?: number
  answer?: any
  explanation?: string
}

const loading = ref(false)
const detailLoading = ref(false)
const courseList = ref<Course[]>([])
const detailCourse = ref<Course | null>(null)
const courseDetail = ref<CourseDetailData | null>(null)
const expandedKps = ref<string[]>([])
const quizAnswers = ref<Record<string, any>>({})
const quizResults = ref<Record<string, QuizResult>>({})

const stats = reactive({
  totalCourses: 0,
  completed: 0,
  totalQuizzes: 0,
})

const courseColors = ['#409eff', '#67c23a', '#e6a23c', '#f56c6c', '#909399', '#b37feb']

const courseColor = (c: Course) => {
  const idx = courseList.value.indexOf(c)
  return courseColors[idx % courseColors.length]
}

const fetchCourseList = async () => {
  loading.value = true
  try {
    const res = await getCourseList()
    if (res && Array.isArray(res)) {
      courseList.value = res
      stats.totalCourses = res.length
      stats.completed = res.filter((c: any) => c.progress >= 100 || c.status === 'completed').length
      stats.totalQuizzes = res.reduce((sum: number, c: any) => sum + (c.quiz_count || 0), 0)
    }
  } catch (e: any) {
    console.error('获取课程列表失败:', e)
    uni.showToast({ title: '加载失败，请重试', icon: 'none' })
  } finally {
    loading.value = false
  }
}

const openCourse = async (course: Course) => {
  detailCourse.value = course
  detailLoading.value = true
  courseDetail.value = null
  expandedKps.value = []
  quizAnswers.value = {}
  quizResults.value = {}

  try {
    const res = await getCourseDetail(course._id)
    if (res) {
      courseDetail.value = res as CourseDetailData
    }
  } catch (e: any) {
    console.error('获取课程详情失败:', e)
    uni.showToast({ title: '加载课程详情失败', icon: 'none' })
  } finally {
    detailLoading.value = false
  }
}

const closeDetail = () => {
  detailCourse.value = null
  courseDetail.value = null
}

const toggleKp = (kpId: string) => {
  const idx = expandedKps.value.indexOf(kpId)
  if (idx >= 0) {
    expandedKps.value.splice(idx, 1)
  } else {
    expandedKps.value.push(kpId)
  }
}

const selectOption = (quizId: string, value: any) => {
  if (quizResults.value[quizId]?.submitted) return
  quizAnswers.value[quizId] = value
}

const submitQuiz = async (quiz: Quiz) => {
  const answer = quizAnswers.value[quiz._id]
  if (answer === undefined) return

  try {
    const res = await apiSubmitQuiz(quiz._id, answer)
    if (res) {
      quizResults.value[quiz._id] = {
        submitted: true,
        correct: res.correct,
        correctIndex: res.correctIndex,
        answer: res.answer,
        explanation: res.explanation,
      }
    }
  } catch (e: any) {
    console.error('提交答案失败:', e)
    uni.showToast({ title: '提交失败，请重试', icon: 'none' })
  }
}

const markLearned = async (kpId: string) => {
  if (!detailCourse.value) return
  try {
    await markKnowledgePointLearned(detailCourse.value._id, kpId)
    // 更新本地状态
    if (courseDetail.value) {
      for (const ch of courseDetail.value.chapters) {
        const kp = ch.knowledge_points.find(k => k._id === kpId)
        if (kp) {
          kp.learned = true
          break
        }
      }
    }
    uni.showToast({ title: '已标记学习', icon: 'success' })
  } catch (e: any) {
    console.error('标记学习失败:', e)
    uni.showToast({ title: '操作失败', icon: 'none' })
  }
}

onMounted(() => fetchCourseList())
onShow(() => {
  if (!detailCourse.value) fetchCourseList()
})
</script>

<style scoped>
.knowledge-page { padding: 24rpx; background: #f5f7fa; min-height: 100vh; }
.header { background: #fff; padding: 32rpx; border-radius: 16rpx; margin-bottom: 24rpx; }
.title { font-size: 36rpx; font-weight: bold; display: block; margin-bottom: 8rpx; }
.desc { font-size: 24rpx; color: #909399; }
.stats-row { display: flex; gap: 16rpx; margin-bottom: 24rpx; }
.stat-card { flex: 1; background: #fff; padding: 24rpx; border-radius: 16rpx; text-align: center; }
.stat-value { font-size: 32rpx; font-weight: bold; color: #409eff; display: block; }
.stat-label { font-size: 22rpx; color: #909399; }
.loading-wrap { display: flex; flex-direction: column; align-items: center; padding: 80rpx 0; }
.loading-text { font-size: 24rpx; color: #909399; margin-top: 16rpx; }

/* 课程卡片 */
.course-list { display: flex; flex-direction: column; gap: 16rpx; }
.course-card { display: flex; align-items: center; gap: 16rpx; background: #fff; padding: 24rpx; border-radius: 16rpx; }
.course-icon { width: 80rpx; height: 80rpx; border-radius: 16rpx; display: flex; align-items: center; justify-content: center; color: #fff; font-size: 32rpx; font-weight: bold; flex-shrink: 0; }
.course-info { flex: 1; }
.course-name { font-size: 28rpx; font-weight: 600; display: block; margin-bottom: 6rpx; }
.course-meta { font-size: 22rpx; color: #909399; display: block; }
.progress-bar { height: 8rpx; background: #ebeef5; border-radius: 4rpx; margin-top: 10rpx; overflow: hidden; }
.progress-fill { height: 100%; background: #409eff; border-radius: 4rpx; transition: width 0.3s; }

/* 课程详情 */
.detail-view { background: #fff; border-radius: 16rpx; min-height: calc(100vh - 48rpx); }
.detail-header { display: flex; align-items: center; justify-content: space-between; padding: 24rpx; border-bottom: 1rpx solid #ebeef5; position: sticky; top: 0; background: #fff; z-index: 10; }
.detail-title { font-size: 30rpx; font-weight: 600; }
.detail-body { padding: 24rpx; }

.chapter-block { margin-bottom: 32rpx; }
.chapter-title { font-size: 28rpx; font-weight: 600; color: #303133; padding-bottom: 12rpx; border-bottom: 2rpx solid #409eff; margin-bottom: 16rpx; }

.kp-block { margin-bottom: 16rpx; }
.kp-header { display: flex; align-items: center; gap: 12rpx; padding: 16rpx; background: #f5f7fa; border-radius: 12rpx; }
.kp-title { flex: 1; font-size: 26rpx; font-weight: 500; }
.kp-content { padding: 16rpx 0 0 40rpx; }
.kp-text { font-size: 24rpx; color: #606266; line-height: 1.8; display: block; margin-bottom: 20rpx; }
.mark-learned-btn { margin-top: 12rpx; }

/* 测验 */
.quiz-card { background: #fafafa; padding: 20rpx; border-radius: 12rpx; margin-top: 16rpx; }
.quiz-question { font-size: 26rpx; font-weight: 500; margin-bottom: 16rpx; color: #303133; }
.quiz-options { display: flex; flex-direction: column; gap: 12rpx; }
.quiz-option { display: flex; align-items: center; gap: 12rpx; padding: 16rpx; border: 2rpx solid #dcdfe6; border-radius: 12rpx; font-size: 24rpx; color: #606266; transition: all 0.2s; }
.quiz-option.selected { border-color: #409eff; background: #ecf5ff; color: #409eff; }
.quiz-option.correct { border-color: #67c23a; background: #f0f9eb; color: #67c23a; }
.quiz-option.wrong { border-color: #f56c6c; background: #fef0f0; color: #f56c6c; }
.option-label { width: 40rpx; height: 40rpx; border-radius: 50%; background: #ebeef5; display: flex; align-items: center; justify-content: center; font-size: 22rpx; font-weight: 600; flex-shrink: 0; }
.quiz-submit { margin-top: 16rpx; display: flex; justify-content: flex-end; }
.quiz-result { display: flex; flex-wrap: wrap; align-items: center; gap: 8rpx; margin-top: 16rpx; padding-top: 12rpx; border-top: 1rpx solid #ebeef5; }
.result-correct { font-size: 24rpx; color: #67c23a; font-weight: 500; }
.result-wrong { font-size: 24rpx; color: #f56c6c; font-weight: 500; }
.explanation { font-size: 22rpx; color: #909399; width: 100%; margin-top: 8rpx; line-height: 1.6; }
</style>
