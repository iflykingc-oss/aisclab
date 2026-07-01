/**
 * api/knowledge.js — 知识库 & 陪练 API 层
 *
 * 封装 callProductService / callAIService 调用，
 * 涵盖课程列表、课程详情、测验提交、陪练会话等。
 */

import { callProductService, callAIService } from '@/utils/cloud.js'

// ─── 知识库课程 ───

/**
 * 获取课程列表
 * @param {string} [shopId] - 店铺 ID（可选，默认从缓存读取）
 * @returns {Promise<object[]>} 课程列表
 */
export async function getCourseList(shopId) {
  return callProductService('getCourseList', { shop_id: shopId })
}

/**
 * 获取课程详情（含章节、知识点、测验）
 * @param {string} courseId
 * @returns {Promise<object>} 课程详情
 */
export async function getCourseDetail(courseId) {
  return callProductService('getCourseDetail', { course_id: courseId })
}

/**
 * 提交测验答案
 * @param {string} quizId
 * @param {string|number} answer
 * @returns {Promise<object>} { correct, explanation }
 */
export async function submitQuizAnswer(quizId, answer) {
  return callProductService('submitQuizAnswer', { quiz_id: quizId, answer })
}

/**
 * 记录学习进度
 * @param {string} courseId
 * @param {string} knowledgePointId
 * @returns {Promise<object>}
 */
export async function markKnowledgePointLearned(courseId, knowledgePointId) {
  return callProductService('markKnowledgePointLearned', {
    course_id: courseId,
    knowledge_point_id: knowledgePointId,
  })
}

// ─── AI 陪练 ───

/**
 * 一句话创建陪练教练场景
 * @param {string} description - 用户输入的场景描述
 * @returns {Promise<object>} { coachId, name, roleName, difficulty, greeting }
 */
export async function createCoachScenario(description) {
  return callAIService('createCoachScenario', { description })
}

/**
 * 开始陪练会话
 * @param {string} coachId
 * @returns {Promise<object>} { sessionId, greeting }
 */
export async function startPracticeSession(coachId) {
  return callAIService('startPracticeSession', { coach_id: coachId })
}

/**
 * 发送陪练消息
 * @param {string} sessionId
 * @param {string} message
 * @returns {Promise<object>} { reply }
 */
export async function sendPracticeMessage(sessionId, message) {
  return callAIService('sendPracticeMessage', { session_id: sessionId, message })
}

/**
 * 结束陪练会话并获取评分
 * @param {string} sessionId
 * @returns {Promise<object>} { score, communication, professional, adaptability, feedback }
 */
export async function endPracticeSession(sessionId) {
  return callAIService('endPracticeSession', { session_id: sessionId })
}

/**
 * 获取陪练记录列表
 * @returns {Promise<object[]>} 陪练记录
 */
export async function getPracticeHistory() {
  return callAIService('getPracticeHistory', {})
}

export default {
  getCourseList,
  getCourseDetail,
  submitQuizAnswer,
  markKnowledgePointLearned,
  createCoachScenario,
  startPracticeSession,
  sendPracticeMessage,
  endPracticeSession,
  getPracticeHistory,
}
