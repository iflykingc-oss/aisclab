const tcb = require('@cloudbase/node-sdk')
const https = require('https')

const app = tcb.init({ env: tcb.SYMBOL_CURRENT_ENV })
const db = app.database()
const _ = db.command

const DASHSCOPE_API_KEY = process.env.DASHSCOPE_API_KEY || ''
const DASHSCOPE_URL = 'https://dashscope.aliyuncs.com/api/v1/services/aigc/text-generation/generation'
const LLM_MODEL = 'qwen-plus'

// ─── Entry Point ──────────────────────────────────────────

exports.main = async (event, context) => {
  const { action, data, token } = event
  const userId = await resolveUserId(token)

  try {
    switch (action) {
      // Document CRUD
      case 'uploadDoc':        return await uploadDoc(data, userId)
      case 'getDocList':       return await getDocList(data, userId)
      case 'deleteDoc':        return await deleteDoc(data, userId)
      case 'triggerParse':     return await triggerParse(data, userId)
      case 'regenerateCourse': return await regenerateCourse(data, userId)

      // Course
      case 'getCourseList':    return await getCourseList(data, userId)
      case 'getCourseDetail':  return await getCourseDetail(data, userId)

      // Quiz
      case 'submitQuiz':       return await submitQuiz(data, userId)

      // Study Records
      case 'getStudyRecords':  return await getStudyRecords(data, userId)
      case 'updateProgress':   return await updateProgress(data, userId)

      // AI Tutor / Coach
      case 'generateCoachScenario': return await generateCoachScenario(data, userId)
      case 'getCoachScenarios':     return await getCoachScenarios(data, userId)
      case 'startTutorSession':     return await startTutorSession(data, userId)
      case 'tutorChat':             return await tutorChat(data, userId)
      case 'endTutorSession':       return await endTutorSession(data, userId)
      case 'getTutorStats':         return await getTutorStats(data, userId)

      // Knowledge Graph
      case 'generateKnowledgeGraph': return await generateKnowledgeGraph(data, userId)
      case 'getKnowledgeGraph':      return await getKnowledgeGraph(data, userId)

      // Learning Path
      case 'generateLearningPath': return await generateLearningPath(data, userId)
      case 'getLearningPath':      return await getLearningPath(data, userId)
      case 'updateLearningStep':   return await updateLearningStep(data, userId)

      // Assessment
      case 'assessKnowledge':       return await assessKnowledge(data, userId)
      case 'getAssessmentHistory':  return await getAssessmentHistory(data, userId)
      case 'getOverallAssessment':  return await getOverallAssessment(data, userId)

      // Micro Course
      case 'createMicroCourse':     return await createMicroCourse(data, userId)
      case 'getMicroCourseList':    return await getMicroCourseList(data, userId)
      case 'getMicroCourseDetail':  return await getMicroCourseDetail(data, userId)
      case 'updateMicroCourse':     return await updateMicroCourse(data, userId)
      case 'deleteMicroCourse':     return await deleteMicroCourse(data, userId)
      case 'getCourseTemplates':    return await getCourseTemplates(data, userId)
      case 'getLearningPathways':   return await getLearningPathways(data, userId)

      // Gamification
      case 'updateGamification':    return await updateGamification(data, userId)
      case 'getGamification':       return await getGamification(data, userId)
      case 'getLeaderboard':        return await getLeaderboard(data, userId)
      case 'getBadges':             return await getBadges(data, userId)
      case 'getPointsHistory':      return await getPointsHistory(data, userId)

      // Certification
      case 'getCertifications':              return await getCertifications(data, userId)
      case 'getCertificationDetail':         return await getCertificationDetail(data, userId)
      case 'getMyCertifications':            return await getMyCertifications(data, userId)
      case 'awardCertification':             return await awardCertification(data, userId)
      case 'checkCertificationEligibility':  return await checkCertificationEligibility(data, userId)
      case 'createCertification':            return await createCertification(data, userId)

      default:
        return { code: 400, message: 'Unknown action: ' + action }
    }
  } catch (error) {
    console.error(`[kb-service] action=${action} error:`, error)
    return { code: 500, message: error.message || 'Internal server error' }
  }
}

// ─── Auth Helper ──────────────────────────────────────────

async function resolveUserId(token) {
  if (!token) return 'anonymous'
  try {
    const snap = await db.collection('users')
      .where({ 'sessions.token': token })
      .limit(1)
      .get()
    if (snap.data && snap.data.length > 0) return snap.data[0]._id
  } catch (e) { /* ignore */ }
  return 'anonymous'
}

// ─── LLM Caller ───────────────────────────────────────────

function callLLM(prompt, systemPrompt) {
  return new Promise((resolve, reject) => {
    const messages = []
    if (systemPrompt) {
      messages.push({ role: 'system', content: systemPrompt })
    }
    messages.push({ role: 'user', content: prompt })

    const postData = JSON.stringify({
      model: LLM_MODEL,
      input: { messages },
      parameters: { result_format: 'text', max_tokens: 4096, temperature: 0.7 }
    })

    const req = https.request(DASHSCOPE_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + DASHSCOPE_API_KEY
      },
      timeout: 60000
    }, (res) => {
      let body = ''
      res.on('data', chunk => body += chunk)
      res.on('end', () => {
        try {
          const parsed = JSON.parse(body)
          if (parsed.code) {
            reject(new Error('LLM API error: ' + parsed.message))
          } else {
            resolve(parsed.output?.text || parsed.output || '')
          }
        } catch (e) {
          reject(new Error('LLM parse error: ' + body.substring(0, 200)))
        }
      })
    })

    req.on('error', reject)
    req.on('timeout', () => { req.destroy(); reject(new Error('LLM request timeout')) })
    req.write(postData)
    req.end()
  })
}

function callLLMJSON(prompt, systemPrompt) {
  return callLLM(prompt, systemPrompt).then(text => {
    // Extract JSON from markdown code blocks or raw text
    const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/) || [null, text]
    const cleaned = jsonMatch[1].trim()
    return JSON.parse(cleaned)
  })
}

// ─── ID Generator ─────────────────────────────────────────

function genId(prefix) {
  const ts = Date.now().toString(36)
  const rand = Math.random().toString(36).substring(2, 8)
  return `${prefix}_${ts}_${rand}`
}

// ─── Tenant Permission Check ──────────────────────────────

async function checkTenantPermission(shopId, feature) {
  try {
    const snap = await db.collection('sys_tenant_config')
      .where({ shopId })
      .limit(1)
      .get()
    if (snap.data && snap.data.length > 0) {
      const config = snap.data[0]
      if (config[feature] === false) {
        return { allowed: false, message: `${feature} 未开启，请联系管理员开通` }
      }
      // Token quota check for AI features
      if (feature === 'ai_enabled' && config.token_quota > 0 && config.token_used >= config.token_quota) {
        return { allowed: false, message: 'AI Token 配额已用完，请联系管理员充值' }
      }
    }
    return { allowed: true }
  } catch (e) {
    // If tenant config doesn't exist, allow by default
    return { allowed: true }
  }
}

async function incrementTokenUsage(shopId, tokens) {
  try {
    await db.collection('sys_tenant_config')
      .where({ shopId })
      .update({ token_used: _.inc(tokens), updatedAt: Date.now() })
  } catch (e) { /* non-critical */ }
}

// ─── 1. Document Upload ───────────────────────────────────

async function uploadDoc({ fileName, fileType, fileSize, fileUrl, shopId }, userId) {
  if (!fileName || !fileUrl) {
    return { code: 400, message: 'fileName and fileUrl are required' }
  }

  const perm = await checkTenantPermission(shopId, 'kb_enabled')
  if (!perm.allowed) return { code: 403, message: perm.message }

  const docId = genId('doc')
  const doc = {
    docId,
    shopId: shopId || 'default',
    userId,
    fileName,
    fileType: fileType || 'pdf',
    fileSize: fileSize || 0,
    fileUrl,
    parseStatus: 'pending',
    textContent: '',
    createdAt: Date.now(),
    updatedAt: Date.now()
  }

  await db.collection('kb_documents').add(doc)

  // Track usage
  try {
    await db.collection('usage_stats').add({
      count: 1,
      date: new Date().toISOString().split('T')[0],
      type: 'kb_upload',
      userId,
      timestamp: Date.now()
    })
  } catch (e) { /* non-critical */ }

  return { code: 0, data: { docId, parseStatus: 'pending' } }
}

// ─── 2. Get Document List ─────────────────────────────────

async function getDocList({ shopId, fileType, parseStatus, pageNum = 1, pageSize = 10 }, userId) {
  const where = {}
  if (shopId) where.shopId = shopId
  if (fileType) where.fileType = fileType
  if (parseStatus) where.parseStatus = parseStatus

  const countSnap = await db.collection('kb_documents').where(where).count()
  const total = countSnap.total || 0

  const snap = await db.collection('kb_documents')
    .where(where)
    .orderBy('createdAt', 'desc')
    .skip((pageNum - 1) * pageSize)
    .limit(pageSize)
    .get()

  // Enrich with course stats
  const docs = snap.data || []
  const enriched = await Promise.all(docs.map(async (doc) => {
    const stats = await getDocCourseStats(doc.docId)
    return { ...doc, ...stats }
  }))

  return { code: 0, data: { list: enriched, total } }
}

async function getDocCourseStats(docId) {
  try {
    const courseSnap = await db.collection('kb_courses').where({ docId }).limit(1).get()
    if (!courseSnap.data || courseSnap.data.length === 0) {
      return { questionCount: 0, knowledgePoints: 0 }
    }
    const course = courseSnap.data[0]
    return {
      questionCount: course.totalQuizzes || 0,
      knowledgePoints: course.totalKnowledgePoints || 0
    }
  } catch (e) {
    return { questionCount: 0, knowledgePoints: 0 }
  }
}

// ─── 3. Delete Document ───────────────────────────────────

async function deleteDoc({ docId }, userId) {
  if (!docId) return { code: 400, message: 'docId is required' }

  // Find all related courses
  const courseSnap = await db.collection('kb_courses').where({ docId }).get()
  const courses = courseSnap.data || []

  for (const course of courses) {
    await cascadeDeleteCourse(course.courseId)
  }

  // Delete the document
  await db.collection('kb_documents').where({ docId }).remove()

  return { code: 0, data: { success: true } }
}

async function cascadeDeleteCourse(courseId) {
  // Delete knowledge points
  await db.collection('kb_knowledge_points').where({ courseId }).remove()
  // Delete quizzes
  await db.collection('kb_quizzes').where({ courseId }).remove()
  // Delete chapters
  await db.collection('kb_chapters').where({ courseId }).remove()
  // Delete study records
  await db.collection('kb_study_records').where({ courseId }).remove()
  // Delete the course
  await db.collection('kb_courses').where({ courseId }).remove()
}

// ─── 4. Document Parsing Pipeline ─────────────────────────

async function triggerParse({ docId }, userId) {
  if (!docId) return { code: 400, message: 'docId is required' }

  // Get document
  const docSnap = await db.collection('kb_documents').where({ docId }).limit(1).get()
  if (!docSnap.data || docSnap.data.length === 0) {
    return { code: 404, message: 'Document not found' }
  }
  const doc = docSnap.data[0]

  // Check tenant permission
  const perm = await checkTenantPermission(doc.shopId, 'ai_enabled')
  if (!perm.allowed) return { code: 403, message: perm.message }

  // Update status to processing
  await db.collection('kb_documents').where({ docId }).update({
    parseStatus: 'processing',
    updatedAt: Date.now()
  })

  try {
    // Step 1: Extract text content
    const textContent = await extractTextContent(doc)

    // Step 2: Update document with extracted text
    await db.collection('kb_documents').where({ docId }).update({
      textContent,
      parseStatus: 'success',
      updatedAt: Date.now()
    })

    // Step 3: Auto-trigger course generation (async, don't block response)
    generateCourseFromDoc(docId, doc.shopId, textContent).catch(err => {
      console.error(`[kb-service] Auto course generation failed for ${docId}:`, err)
    })

    return { code: 0, data: { docId, parseStatus: 'success', textLength: textContent.length } }
  } catch (error) {
    await db.collection('kb_documents').where({ docId }).update({
      parseStatus: 'failed',
      errorMessage: error.message,
      updatedAt: Date.now()
    })
    return { code: 500, message: 'Parse failed: ' + error.message }
  }
}

async function extractTextContent(doc) {
  // In production, this would call a real OCR/PDF parsing service.
  // For now, use LLM to simulate extraction or use a mock.
  if (doc.textContent && doc.textContent.length > 50) {
    return doc.textContent
  }

  // Simulate document parsing based on file type
  const fileType = doc.fileType || 'pdf'
  const fileName = doc.fileName || 'unknown'

  // Use LLM to generate a realistic document extract for demo purposes
  const prompt = `请模拟从文件 "${fileName}" (类型: ${fileType}) 中提取的文本内容。
生成一段约500字的中文企业培训文档内容，主题与"${fileName.replace(/\.\w+$/, '')}"相关。
要求：内容专业、结构清晰、包含关键知识点。只返回文档正文内容，不要额外说明。`

  try {
    const text = await callLLM(prompt, '你是一个文档解析引擎，负责从企业文档中提取文本内容。')
    return text
  } catch (e) {
    // Fallback to a generic placeholder
    return `文档内容提取自: ${fileName}\n\n此文档包含关于${fileName.replace(/\.\w+$/, '')}的培训内容。包含多个章节和关键知识点，适用于员工培训和学习。`
  }
}

// ─── 5. AI Course Generator ───────────────────────────────

async function generateCourseFromDoc(docId, shopId, textContent) {
  const perm = await checkTenantPermission(shopId, 'ai_enabled')
  if (!perm.allowed) return

  const prompt = `请根据以下文档内容，生成一份结构化课程。要求：

1. 生成课程大纲（JSON树结构，最多3层）
2. 提取核心知识点（每个知识点包含：标题、摘要、原文引用）
3. 为每个知识点生成2道测验题（单选题或判断题）

文档内容：
${textContent.substring(0, 6000)}

请严格按以下JSON格式返回：
{
  "title": "课程标题",
  "summary": "课程简介（100字内）",
  "structure": {
    "title": "课程标题",
    "children": [
      {
        "title": "章节标题",
        "children": [
          { "title": "知识点标题" }
        ]
      }
    ]
  },
  "chapters": [
    {
      "title": "章节标题",
      "summary": "章节摘要",
      "knowledgePoints": [
        {
          "title": "知识点标题",
          "summary": "知识点摘要（50字内）",
          "content": "详细内容（200字内）",
          "sourceRef": "原文引用片段",
          "quizzes": [
            {
              "type": "single",
              "question": "题目",
              "options": [
                {"label": "A. 选项1", "value": "a"},
                {"label": "B. 选项2", "value": "b"},
                {"label": "C. 选项3", "value": "c"},
                {"label": "D. 选项4", "value": "d"}
              ],
              "answer": "a",
              "explanation": "解析"
            },
            {
              "type": "boolean",
              "question": "判断题题目",
              "options": [
                {"label": "正确", "value": "true"},
                {"label": "错误", "value": "false"}
              ],
              "answer": "true",
              "explanation": "解析"
            }
          ]
        }
      ]
    }
  ]
}`

  try {
    const courseData = await callLLMJSON(prompt, '你是一个专业的课程设计师，负责将企业文档转化为结构化培训课程。请严格按照JSON格式输出。')

    // Persist to database
    const courseId = genId('course')
    let totalKP = 0
    let totalQuiz = 0

    // 1. Create course
    await db.collection('kb_courses').add({
      courseId,
      docId,
      shopId,
      title: courseData.title || '未命名课程',
      summary: courseData.summary || '',
      structure: courseData.structure || { title: courseData.title },
      totalChapters: (courseData.chapters || []).length,
      totalKnowledgePoints: 0,
      totalQuizzes: 0,
      createdAt: Date.now(),
      updatedAt: Date.now()
    })

    // 2. Create chapters, knowledge points, quizzes
    const chapters = courseData.chapters || []
    for (let ci = 0; ci < chapters.length; ci++) {
      const ch = chapters[ci]
      const chapterId = genId('ch')

      await db.collection('kb_chapters').add({
        chapterId,
        courseId,
        title: ch.title || `第${ci + 1}章`,
        summary: ch.summary || '',
        order: ci + 1,
        createdAt: Date.now()
      })

      const kps = ch.knowledgePoints || []
      for (const kp of kps) {
        const kpId = genId('kp')

        await db.collection('kb_knowledge_points').add({
          kpId,
          chapterId,
          courseId,
          title: kp.title || '',
          summary: kp.summary || '',
          content: kp.content || '',
          sourceRef: kp.sourceRef || '',
          createdAt: Date.now()
        })
        totalKP++

        const quizzes = kp.quizzes || []
        for (const quiz of quizzes) {
          await db.collection('kb_quizzes').add({
            quizId: genId('quiz'),
            kpId,
            chapterId,
            courseId,
            type: quiz.type || 'single',
            question: quiz.question || '',
            options: quiz.options || [],
            answer: quiz.answer || '',
            explanation: quiz.explanation || '',
            createdAt: Date.now()
          })
          totalQuiz++
        }
      }
    }

    // 3. Update course totals
    await db.collection('kb_courses').where({ courseId }).update({
      totalKnowledgePoints: totalKP,
      totalQuizzes: totalQuiz,
      updatedAt: Date.now()
    })

    // 4. Auto-generate knowledge graph
    try {
      const allKPs = await db.collection('kb_knowledge_points').where({ courseId }).get()
      const kpList = allKPs.data || []
      if (kpList.length > 0) {
        await autoGenerateGraph(courseId, docId, shopId, kpList)
      }
    } catch (e) {
      console.error(`[kb-service] Auto graph generation failed for ${courseId}:`, e)
    }

    // 5. Track AI usage
    await trackAIUsage(shopId, 'course_generation')

    console.log(`[kb-service] Course generated: ${courseId}, KP=${totalKP}, Quiz=${totalQuiz}`)
    return { courseId, totalChapters: chapters.length, totalKnowledgePoints: totalKP, totalQuizzes: totalQuiz }
  } catch (error) {
    console.error(`[kb-service] Course generation failed for doc ${docId}:`, error)
    throw error
  }
}

async function autoGenerateGraph(courseId, docId, shopId, kps) {
  const kpSummaries = kps.map((kp, i) =>
    `[${i + 1}] ${kp.title}: ${kp.summary}`
  ).join('\n')

  const prompt = `分析以下知识点列表，识别知识点之间的关系。

知识点列表：
${kpSummaries}

请返回严格JSON格式：
{
  "analysis": [
    {
      "index": 1,
      "difficulty": 3,
      "tags": ["标签1"],
      "prerequisites": [],
      "relatedPoints": [2]
    }
  ]
}`

  try {
    const analysis = await callLLMJSON(prompt, '你是一个教育知识图谱分析师。')
    const graphId = genId('graph')
    const nodes = []
    const edges = []
    const analysisList = analysis.analysis || []

    for (let i = 0; i < kps.length; i++) {
      const kp = kps[i]
      const info = analysisList.find(a => a.index === i + 1) || {}
      nodes.push({
        id: kp.kpId,
        kpId: kp.kpId,
        title: kp.title,
        description: kp.summary,
        difficulty: Math.min(5, Math.max(1, info.difficulty || 2)),
        tags: info.tags || [],
        chapterId: kp.chapterId,
        courseId,
        masteryLevel: 0,
        category: kp.chapterId
      })
      for (const prereqIdx of (info.prerequisites || [])) {
        if (prereqIdx >= 1 && prereqIdx <= kps.length) {
          edges.push({ source: kps[prereqIdx - 1].kpId, target: kp.kpId, relation: 'prerequisite', strength: 0.8 })
        }
      }
      for (const relIdx of (info.relatedPoints || [])) {
        if (relIdx >= 1 && relIdx <= kps.length && relIdx !== i + 1) {
          edges.push({ source: kp.kpId, target: kps[relIdx - 1].kpId, relation: 'related', strength: 0.5 })
        }
      }
    }

    await db.collection('kb_knowledge_graphs').add({
      graphId, docId, courseId, shopId, nodes, edges,
      createdAt: Date.now(), updatedAt: Date.now()
    })
  } catch (e) {
    // Fallback: create simple graph without AI analysis
    const graphId = genId('graph')
    const nodes = kps.map(kp => ({
      id: kp.kpId, kpId: kp.kpId, title: kp.title, description: kp.summary,
      difficulty: 2, tags: [], chapterId: kp.chapterId, courseId, masteryLevel: 0, category: kp.chapterId
    }))
    await db.collection('kb_knowledge_graphs').add({
      graphId, docId, courseId, shopId, nodes, edges: [],
      createdAt: Date.now(), updatedAt: Date.now()
    })
  }
}

async function regenerateCourse({ docId }, userId) {
  if (!docId) return { code: 400, message: 'docId is required' }

  const docSnap = await db.collection('kb_documents').where({ docId }).limit(1).get()
  if (!docSnap.data || docSnap.data.length === 0) {
    return { code: 404, message: 'Document not found' }
  }
  const doc = docSnap.data[0]

  if (doc.parseStatus !== 'success' || !doc.textContent) {
    return { code: 400, message: 'Document must be parsed first' }
  }

  // Delete existing course data
  const existingCourses = await db.collection('kb_courses').where({ docId }).get()
  for (const c of (existingCourses.data || [])) {
    await cascadeDeleteCourse(c.courseId)
  }

  // Generate new course
  const result = await generateCourseFromDoc(docId, doc.shopId, doc.textContent)
  return { code: 0, data: result }
}

// ─── 6. Course Detail & List ──────────────────────────────

async function getCourseList({ shopId, pageNum = 1, pageSize = 10 }, userId) {
  const where = {}
  if (shopId) where.shopId = shopId

  const countSnap = await db.collection('kb_courses').where(where).count()
  const total = countSnap.total || 0

  const snap = await db.collection('kb_courses')
    .where(where)
    .orderBy('createdAt', 'desc')
    .skip((pageNum - 1) * pageSize)
    .limit(pageSize)
    .get()

  return { code: 0, data: { list: snap.data || [], total } }
}

async function getCourseDetail({ courseId }, userId) {
  if (!courseId) return { code: 400, message: 'courseId is required' }

  // Get course
  const courseSnap = await db.collection('kb_courses').where({ courseId }).limit(1).get()
  if (!courseSnap.data || courseSnap.data.length === 0) {
    return { code: 404, message: 'Course not found' }
  }
  const course = courseSnap.data[0]

  // Get chapters
  const chaptersSnap = await db.collection('kb_chapters')
    .where({ courseId })
    .orderBy('order', 'asc')
    .get()
  const chapters = chaptersSnap.data || []

  // Get knowledge points for each chapter
  const enrichedChapters = await Promise.all(chapters.map(async (ch) => {
    const kpSnap = await db.collection('kb_knowledge_points')
      .where({ chapterId: ch.chapterId })
      .get()
    const kps = kpSnap.data || []

    const enrichedKPs = await Promise.all(kps.map(async (kp) => {
      const quizSnap = await db.collection('kb_quizzes')
        .where({ kpId: kp.kpId })
        .get()
      return { ...kp, quizzes: quizSnap.data || [] }
    }))

    return { ...ch, knowledgePoints: enrichedKPs }
  }))

  // Get user study record
  let studyRecord = null
  try {
    const recSnap = await db.collection('kb_study_records')
      .where({ courseId, userId })
      .limit(1)
      .get()
    if (recSnap.data && recSnap.data.length > 0) {
      studyRecord = recSnap.data[0]
    }
  } catch (e) { /* ignore */ }

  return {
    code: 0,
    data: {
      ...course,
      chapters: enrichedChapters,
      studyRecord
    }
  }
}

// ─── 7. Quiz Submission & Scoring ─────────────────────────

async function submitQuiz({ courseId, answers }, userId) {
  if (!courseId || !answers || !Array.isArray(answers)) {
    return { code: 400, message: 'courseId and answers[] are required' }
  }

  // Fetch all quizzes for this course
  const quizSnap = await db.collection('kb_quizzes').where({ courseId }).get()
  const allQuizzes = quizSnap.data || []
  const quizMap = new Map(allQuizzes.map(q => [q.quizId, q]))

  let correct = 0
  const mistakes = []

  for (const ans of answers) {
    const quiz = quizMap.get(ans.quizId)
    if (!quiz) continue

    if (quiz.answer === ans.answer) {
      correct++
    } else {
      mistakes.push({
        quizId: quiz.quizId,
        question: quiz.question,
        userAnswer: ans.answer,
        correctAnswer: quiz.answer,
        explanation: quiz.explanation
      })
    }
  }

  const total = answers.length
  const score = total > 0 ? Math.round((correct / total) * 100) : 0

  // Upsert study record
  const recordId = genId('rec')
  const existingRec = await db.collection('kb_study_records')
    .where({ courseId, userId })
    .limit(1)
    .get()

  const recordData = {
    userId,
    courseId,
    score,
    totalQuizzes: total,
    correctQuizzes: correct,
    mistakes,
    lastStudyAt: Date.now(),
    updatedAt: Date.now()
  }

  if (existingRec.data && existingRec.data.length > 0) {
    // Keep best score
    const prevScore = existingRec.data[0].score || 0
    if (score > prevScore) {
      recordData.score = score
    } else {
      recordData.score = prevScore
    }
    // Merge mistakes (keep unique)
    const prevMistakes = existingRec.data[0].mistakes || []
    const mistakeIds = new Set(mistakes.map(m => m.quizId))
    const mergedMistakes = [
      ...mistakes,
      ...prevMistakes.filter(m => !mistakeIds.has(m.quizId))
    ]
    recordData.mistakes = mergedMistakes.slice(0, 50) // Cap at 50

    await db.collection('kb_study_records')
      .where({ _id: existingRec.data[0]._id })
      .update(recordData)
  } else {
    const courseSnap = await db.collection('kb_courses').where({ courseId }).limit(1).get()
    const shopId = courseSnap.data?.[0]?.shopId || 'default'
    await db.collection('kb_study_records').add({
      recordId,
      ...recordData,
      shopId,
      progress: 0,
      createdAt: Date.now()
    })
  }

  return { code: 0, data: { score, correct, total, mistakes } }
}

// ─── 8. Study Records ─────────────────────────────────────

async function getStudyRecords({ shopId, pageNum = 1, pageSize = 10 }, userId) {
  const where = { userId }
  if (shopId) where.shopId = shopId

  const countSnap = await db.collection('kb_study_records').where(where).count()
  const total = countSnap.total || 0

  const snap = await db.collection('kb_study_records')
    .where(where)
    .orderBy('lastStudyAt', 'desc')
    .skip((pageNum - 1) * pageSize)
    .limit(pageSize)
    .get()

  // Enrich with course title
  const records = snap.data || []
  const enriched = await Promise.all(records.map(async (rec) => {
    try {
      const courseSnap = await db.collection('kb_courses')
        .where({ courseId: rec.courseId })
        .limit(1)
        .get()
      return {
        ...rec,
        courseTitle: courseSnap.data?.[0]?.title || '未知课程'
      }
    } catch (e) {
      return { ...rec, courseTitle: '未知课程' }
    }
  }))

  return { code: 0, data: { list: enriched, total } }
}

async function updateProgress({ courseId, progress }, userId) {
  if (!courseId) return { code: 400, message: 'courseId is required' }

  const existingRec = await db.collection('kb_study_records')
    .where({ courseId, userId })
    .limit(1)
    .get()

  if (existingRec.data && existingRec.data.length > 0) {
    const prev = existingRec.data[0]
    await db.collection('kb_study_records').where({ _id: prev._id }).update({
      progress: Math.max(prev.progress || 0, progress || 0),
      lastStudyAt: Date.now(),
      updatedAt: Date.now()
    })
  }

  return { code: 0, data: { success: true } }
}

// ─── 9. AI Coach: One-Sentence Coach Generator ────────────

async function generateCoachScenario({ kpIds, scenarioName, difficulty }, userId) {
  if (!kpIds || !Array.isArray(kpIds) || kpIds.length === 0) {
    return { code: 400, message: 'kpIds[] is required' }
  }

  // Fetch knowledge points
  const kps = []
  for (const kpId of kpIds) {
    const snap = await db.collection('kb_knowledge_points').where({ kpId }).limit(1).get()
    if (snap.data && snap.data.length > 0) {
      kps.push(snap.data[0])
    }
  }

  if (kps.length === 0) {
    return { code: 404, message: 'No knowledge points found' }
  }

  const kpContext = kps.map(kp =>
    `【${kp.title}】${kp.summary}\n详细内容：${kp.content}`
  ).join('\n\n')

  const diffLabel = { easy: '初级', medium: '中级', hard: '高级' }[difficulty || 'medium'] || '中级'

  const prompt = `基于以下知识点，生成一个AI角色扮演教练场景。

知识点内容：
${kpContext}

场景名称偏好：${scenarioName || '自动生成'}
难度级别：${diffLabel}

请生成并返回严格JSON格式：
{
  "name": "场景名称（简短有力）",
  "roleName": "AI扮演的角色名称（如：HR经理、客户、安全员）",
  "rolePersona": "角色性格描述（50字内，包含说话风格、态度特征）",
  "coachingGoal": "训练目标（80字内，说明通过此场景学员应掌握什么）",
  "scoringCriteria": [
    {
      "key": "accuracy",
      "label": "知识准确性",
      "weight": 30,
      "description": "回答是否准确引用知识点"
    },
    {
      "key": "communication",
      "label": "沟通表达",
      "weight": 25,
      "description": "表达是否清晰有条理"
    },
    {
      "key": "adaptability",
      "label": "应变能力",
      "weight": 25,
      "description": "面对追问是否能灵活应对"
    },
    {
      "key": "professionalism",
      "label": "专业度",
      "weight": 20,
      "description": "是否展现专业素养"
    }
  ]
}`

  try {
    const scenarioData = await callLLMJSON(
      prompt,
      '你是一个专业的培训教练设计师，负责创建角色扮演训练场景。请严格按照JSON格式输出。'
    )

    const scenarioId = genId('scn')
    const shopId = kps[0].courseId ? (await getCourseShopId(kps[0].courseId)) : 'default'

    await db.collection('kb_coach_scenarios').add({
      scenarioId,
      shopId,
      name: scenarioData.name || scenarioName || '陪练场景',
      roleName: scenarioData.roleName || 'AI教练',
      rolePersona: scenarioData.rolePersona || '',
      difficulty: difficulty || 'medium',
      kpIds,
      coachingGoal: scenarioData.coachingGoal || '',
      scoringCriteria: scenarioData.scoringCriteria || [],
      createdAt: Date.now()
    })

    await trackAIUsage(shopId, 'coach_generation')

    return {
      code: 0,
      data: {
        scenarioId,
        ...scenarioData
      }
    }
  } catch (error) {
    return { code: 500, message: 'Coach scenario generation failed: ' + error.message }
  }
}

async function getCourseShopId(courseId) {
  try {
    const snap = await db.collection('kb_courses').where({ courseId }).limit(1).get()
    return snap.data?.[0]?.shopId || 'default'
  } catch (e) {
    return 'default'
  }
}

async function getCoachScenarios({ shopId, pageNum = 1, pageSize = 20 }, userId) {
  const where = {}
  if (shopId) where.shopId = shopId

  const countSnap = await db.collection('kb_coach_scenarios').where(where).count()
  const total = countSnap.total || 0

  const snap = await db.collection('kb_coach_scenarios')
    .where(where)
    .orderBy('createdAt', 'desc')
    .skip((pageNum - 1) * pageSize)
    .limit(pageSize)
    .get()

  return { code: 0, data: { list: snap.data || [], total } }
}

// ─── 10. AI Tutor Chat ────────────────────────────────────

async function startTutorSession({ scenarioId }, userId) {
  if (!scenarioId) return { code: 400, message: 'scenarioId is required' }

  // Get scenario
  const scnSnap = await db.collection('kb_coach_scenarios')
    .where({ scenarioId })
    .limit(1)
    .get()
  if (!scnSnap.data || scnSnap.data.length === 0) {
    return { code: 404, message: 'Scenario not found' }
  }
  const scenario = scnSnap.data[0]

  // Check tenant permission
  const perm = await checkTenantPermission(scenario.shopId, 'tutor_enabled')
  if (!perm.allowed) return { code: 403, message: perm.message }

  // Fetch knowledge point content for context
  const kpContents = []
  for (const kpId of (scenario.kpIds || [])) {
    const snap = await db.collection('kb_knowledge_points').where({ kpId }).limit(1).get()
    if (snap.data && snap.data.length > 0) {
      kpContents.push(snap.data[0])
    }
  }

  const sessionId = genId('sess')
  const systemMessage = buildTutorSystemPrompt(scenario, kpContents)

  const session = {
    sessionId,
    userId,
    scenarioId,
    shopId: scenario.shopId,
    status: 'active',
    messages: [
      { role: 'system', content: systemMessage, timestamp: Date.now() }
    ],
    startedAt: Date.now()
  }

  await db.collection('kb_tutor_sessions').add(session)

  // Generate opening message from the AI character
  const openingPrompt = `你现在是"${scenario.roleName}"。${scenario.rolePersona}

训练目标：${scenario.coachingGoal}

请以你的角色身份，说一段开场白（50字内），欢迎学员并简要说明今天的练习场景。不要跳出角色。`

  try {
    const opening = await callLLM(openingPrompt)
    await db.collection('kb_tutor_sessions').where({ sessionId }).update({
      messages: _.push({
        each: [{ role: 'assistant', content: opening, timestamp: Date.now() }],
        position: 0
      })
    })

    return {
      code: 0,
      data: {
        sessionId,
        opening,
        scenario: {
          name: scenario.name,
          roleName: scenario.roleName,
          coachingGoal: scenario.coachingGoal
        }
      }
    }
  } catch (e) {
    return {
      code: 0,
      data: {
        sessionId,
        opening: `你好！我是${scenario.roleName}，今天我们来练习"${scenario.name}"。准备好了就开始吧！`,
        scenario: {
          name: scenario.name,
          roleName: scenario.roleName,
          coachingGoal: scenario.coachingGoal
        }
      }
    }
  }
}

function buildTutorSystemPrompt(scenario, kpContents) {
  const kpText = kpContents.map(kp =>
    `## ${kp.title}\n${kp.content}\n要点：${kp.summary}`
  ).join('\n\n')

  const criteriaText = (scenario.scoringCriteria || [])
    .map(c => `- ${c.label}(${c.weight}%): ${c.description}`)
    .join('\n')

  return `你是"${scenario.roleName}"。${scenario.rolePersona}

## 训练目标
${scenario.coachingGoal}

## 评分标准
${criteriaText}

## 相关知识点（你的知识储备，在对话中自然融入）
${kpText}

## 对话规则
1. 始终保持角色，不要跳出角色说话
2. 通过提问和追问引导学员展示对知识点的掌握
3. 根据学员回答的质量给予适当反馈
4. 每3-4轮对话后提出一个新的追问方向
5. 如果学员回答错误，不要直接给答案，而是引导思考
6. 对话自然流畅，像真实场景一样
7. 使用中文回复`
}

async function tutorChat({ sessionId, message }, userId) {
  if (!sessionId || !message) {
    return { code: 400, message: 'sessionId and message are required' }
  }

  // Get session
  const sessSnap = await db.collection('kb_tutor_sessions')
    .where({ sessionId })
    .limit(1)
    .get()
  if (!sessSnap.data || sessSnap.data.length === 0) {
    return { code: 404, message: 'Session not found' }
  }
  const session = sessSnap.data[0]

  if (session.status !== 'active') {
    return { code: 400, message: 'Session is not active' }
  }

  // Add user message
  const userMsg = { role: 'user', content: message, timestamp: Date.now() }
  await db.collection('kb_tutor_sessions').where({ sessionId }).update({
    messages: _.push({ each: [userMsg], position: 0 })
  })

  // Build conversation for LLM
  const messages = (session.messages || [])
    .filter(m => m.role === 'system' || m.role === 'user' || m.role === 'assistant')
    .reverse() // Messages are stored newest-first
    .slice(-20) // Keep last 20 messages for context
    .map(m => ({ role: m.role, content: m.content }))

  messages.push({ role: 'user', content: message })

  try {
    const reply = await callLLM(
      null,
      messages[0].content // system prompt
    )

    // Build user messages array (skip system)
    const userMessages = messages.slice(1).concat([{ role: 'user', content: message }])

    // Re-call with full conversation
    const fullReply = await callLLMConversation(userMessages, messages[0].content)

    const assistantMsg = { role: 'assistant', content: fullReply, timestamp: Date.now() }
    await db.collection('kb_tutor_sessions').where({ sessionId }).update({
      messages: _.push({ each: [assistantMsg], position: 0 })
    })

    // Background: evaluate user's response quality
    evaluateUserResponse(session, message, fullReply).catch(() => {})

    await trackAIUsage(session.shopId, 'tutor_chat')

    return { code: 0, data: { reply: fullReply } }
  } catch (error) {
    return { code: 500, message: 'Chat failed: ' + error.message }
  }
}

function callLLMConversation(messages, systemPrompt) {
  return new Promise((resolve, reject) => {
    const allMessages = []
    if (systemPrompt) {
      allMessages.push({ role: 'system', content: systemPrompt })
    }
    allMessages.push(...messages)

    const postData = JSON.stringify({
      model: LLM_MODEL,
      input: { messages: allMessages },
      parameters: { result_format: 'text', max_tokens: 2048, temperature: 0.8 }
    })

    const req = https.request(DASHSCOPE_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + DASHSCOPE_API_KEY
      },
      timeout: 60000
    }, (res) => {
      let body = ''
      res.on('data', chunk => body += chunk)
      res.on('end', () => {
        try {
          const parsed = JSON.parse(body)
          if (parsed.code) reject(new Error('LLM API error: ' + parsed.message))
          else resolve(parsed.output?.text || parsed.output || '')
        } catch (e) {
          reject(new Error('LLM parse error'))
        }
      })
    })

    req.on('error', reject)
    req.on('timeout', () => { req.destroy(); reject(new Error('LLM timeout')) })
    req.write(postData)
    req.end()
  })
}

// ─── 11. Background Scoring ───────────────────────────────

async function evaluateUserResponse(session, userMessage, aiReply) {
  // Get scenario for scoring criteria
  let scenario
  try {
    const scnSnap = await db.collection('kb_coach_scenarios')
      .where({ scenarioId: session.scenarioId })
      .limit(1)
      .get()
    if (!scnSnap.data || scnSnap.data.length === 0) return
    scenario = scnSnap.data[0]
  } catch (e) { return }

  const criteriaText = (scenario.scoringCriteria || [])
    .map(c => `- ${c.key}(${c.label}, 权重${c.weight}%): ${c.description}`)
    .join('\n')

  const evalPrompt = `你是一个对话质量评估器。请评估以下学员回答的质量。

## 评分维度
${criteriaText}

## 学员回答
${userMessage}

## AI教练的回复（作为上下文参考）
${aiReply}

## 评估要求
请返回严格JSON格式：
{
  "scores": {
    "accuracy": 0-100,
    "communication": 0-100,
    "adaptability": 0-100,
    "professionalism": 0-100
  },
  "feedback": "一句话评语（30字内）"
}
只返回JSON，不要其他内容。`

  try {
    const evaluation = await callLLMJSON(evalPrompt, '你是一个严格公正的对话质量评估员。')

    // Store incremental score in session
    const prevScores = session._evalScores || {}
    const newScores = evaluation.scores || {}
    const merged = { ...prevScores }
    let count = session._evalCount || 0

    for (const [key, val] of Object.entries(newScores)) {
      if (typeof val === 'number') {
        merged[key] = ((merged[key] || 0) * count + val) / (count + 1)
      }
    }
    count++

    await db.collection('kb_tutor_sessions').where({ sessionId: session.sessionId }).update({
      _evalScores: merged,
      _evalCount: count,
      _lastFeedback: evaluation.feedback || ''
    })
  } catch (e) {
    // Scoring is non-blocking, ignore errors
  }
}

// ─── 12. End Tutor Session ────────────────────────────────

async function endTutorSession({ sessionId }, userId) {
  if (!sessionId) return { code: 400, message: 'sessionId is required' }

  const sessSnap = await db.collection('kb_tutor_sessions')
    .where({ sessionId })
    .limit(1)
    .get()
  if (!sessSnap.data || sessSnap.data.length === 0) {
    return { code: 404, message: 'Session not found' }
  }
  const session = sessSnap.data[0]

  // Calculate final score
  const evalScores = session._evalScores || {}
  const criteriaKeys = Object.keys(evalScores)
  let totalScore = 0

  if (criteriaKeys.length > 0) {
    // Get scenario weights
    let scenario
    try {
      const scnSnap = await db.collection('kb_coach_scenarios')
        .where({ scenarioId: session.scenarioId })
        .limit(1)
        .get()
      scenario = scnSnap.data?.[0]
    } catch (e) { /* ignore */ }

    const weights = {}
    if (scenario?.scoringCriteria) {
      for (const c of scenario.scoringCriteria) {
        weights[c.key] = c.weight
      }
    }

    // Weighted average
    let totalWeight = 0
    for (const key of criteriaKeys) {
      const weight = weights[key] || 25
      totalScore += (evalScores[key] || 0) * weight / 100
      totalWeight += weight
    }
    totalScore = Math.round(totalScore / totalWeight * 100)
  } else {
    // No evaluations happened, give a default score
    totalScore = 70
  }

  // Generate final feedback
  let feedback = '练习完成！'
  let strengths = []
  let improvements = []

  try {
    const userMessages = (session.messages || [])
      .filter(m => m.role === 'user')
      .map(m => m.content)

    const feedbackPrompt = `基于以下陪练对话，给出最终评价。

学员发言次数：${userMessages.length}
学员发言摘要：${userMessages.slice(0, 5).join(' | ')}
评分：${totalScore}/100

请返回严格JSON格式：
{
  "feedback": "综合评语（50字内）",
  "strengths": ["优点1", "优点2"],
  "improvements": ["改进方向1", "改进方向2"]
}`

    const fb = await callLLMJSON(feedbackPrompt, '你是一个培训评估专家。请给出简洁专业的评价。')
    feedback = fb.feedback || feedback
    strengths = fb.strengths || []
    improvements = fb.improvements || []
  } catch (e) {
    if (totalScore >= 90) feedback = '优秀！对知识点掌握扎实，表达专业。'
    else if (totalScore >= 75) feedback = '良好！基础知识掌握不错，细节可以更完善。'
    else if (totalScore >= 60) feedback = '及格。建议复习相关知识点后再练习。'
    else feedback = '需要加强。请仔细学习知识点后重新练习。'
  }

  const score = {
    total: totalScore,
    breakdown: evalScores,
    feedback,
    strengths,
    improvements
  }

  // Update session
  await db.collection('kb_tutor_sessions').where({ sessionId }).update({
    status: 'completed',
    score,
    endedAt: Date.now()
  })

  // Update tutor stats
  try {
    const statsSnap = await db.collection('kb_tutor_stats')
      .where({ userId })
      .limit(1)
      .get()

    if (statsSnap.data && statsSnap.data.length > 0) {
      const prev = statsSnap.data[0]
      const newTotal = (prev.totalPractices || 0) + 1
      const newAvg = Math.round(((prev.avgScore || 0) * prev.totalPractices + totalScore) / newTotal)
      const newBest = Math.max(prev.bestScore || 0, totalScore)

      await db.collection('kb_tutor_stats').where({ _id: prev._id }).update({
        totalPractices: newTotal,
        avgScore: newAvg,
        bestScore: newBest,
        weeklyPractices: (prev.weeklyPractices || 0) + 1,
        updatedAt: Date.now()
      })
    } else {
      await db.collection('kb_tutor_stats').add({
        userId,
        totalPractices: 1,
        avgScore: totalScore,
        bestScore: totalScore,
        weeklyPractices: 1,
        createdAt: Date.now(),
        updatedAt: Date.now()
      })
    }
  } catch (e) { /* non-critical */ }

  return { code: 0, data: { score } }
}

// ─── 13. Tutor Stats ──────────────────────────────────────

async function getTutorStats({}, userId) {
  try {
    const snap = await db.collection('kb_tutor_stats')
      .where({ userId })
      .limit(1)
      .get()

    if (snap.data && snap.data.length > 0) {
      const stats = snap.data[0]
      return {
        code: 0,
        data: {
          totalPractices: stats.totalPractices || 0,
          avgScore: stats.avgScore || 0,
          bestScore: stats.bestScore || 0,
          weeklyPractices: stats.weeklyPractices || 0
        }
      }
    }
  } catch (e) { /* ignore */ }

  return {
    code: 0,
    data: { totalPractices: 0, avgScore: 0, bestScore: 0, weeklyPractices: 0 }
  }
}

// ─── 14. Knowledge Graph Engine ─────────────────────────────

async function generateKnowledgeGraph({ courseId }, userId) {
  if (!courseId) return { code: 400, message: 'courseId is required' }

  // Get course and related data
  const courseSnap = await db.collection('kb_courses').where({ courseId }).limit(1).get()
  if (!courseSnap.data || courseSnap.data.length === 0) {
    return { code: 404, message: 'Course not found' }
  }
  const course = courseSnap.data[0]

  // Get knowledge points
  const kpSnap = await db.collection('kb_knowledge_points').where({ courseId }).get()
  const kps = kpSnap.data || []

  if (kps.length === 0) {
    return { code: 400, message: 'No knowledge points found for this course' }
  }

  // Check if graph already exists
  const existingGraph = await db.collection('kb_knowledge_graphs').where({ courseId }).limit(1).get()
  if (existingGraph.data && existingGraph.data.length > 0) {
    const graph = existingGraph.data[0]
    return { code: 0, data: { graphId: graph.graphId, nodes: graph.nodes, edges: graph.edges } }
  }

  // Use AI to analyze knowledge point relationships
  const kpSummaries = kps.map((kp, i) =>
    `[${i + 1}] ${kp.title}: ${kp.summary} (章节: ${kp.chapterId})`
  ).join('\n')

  const prompt = `分析以下知识点列表，识别知识点之间的关系。

知识点列表：
${kpSummaries}

请返回严格JSON格式，分析每个知识点的：
1. difficulty (1-5难度值)
2. tags (标签数组)
3. prerequisites (前置知识点编号数组，引用上面的[序号])
4. relatedPoints (相关知识点编号数组)

返回格式：
{
  "analysis": [
    {
      "index": 1,
      "difficulty": 3,
      "tags": ["标签1", "标签2"],
      "prerequisites": [],
      "relatedPoints": [2, 3]
    }
  ]
}`

  try {
    const analysis = await callLLMJSON(prompt, '你是一个教育知识图谱分析师。请分析知识点间的逻辑关系。')

    const graphId = genId('graph')
    const nodes = []
    const edges = []

    const analysisList = analysis.analysis || []

    for (let i = 0; i < kps.length; i++) {
      const kp = kps[i]
      const info = analysisList.find(a => a.index === i + 1) || {}

      nodes.push({
        id: kp.kpId,
        kpId: kp.kpId,
        title: kp.title,
        description: kp.summary,
        difficulty: Math.min(5, Math.max(1, info.difficulty || 2)),
        tags: info.tags || [],
        chapterId: kp.chapterId,
        courseId,
        masteryLevel: 0,
        category: kp.chapterId
      })

      // Create prerequisite edges
      for (const prereqIdx of (info.prerequisites || [])) {
        if (prereqIdx >= 1 && prereqIdx <= kps.length) {
          edges.push({
            source: kps[prereqIdx - 1].kpId,
            target: kp.kpId,
            relation: 'prerequisite',
            strength: 0.8
          })
        }
      }

      // Create related edges
      for (const relIdx of (info.relatedPoints || [])) {
        if (relIdx >= 1 && relIdx <= kps.length && relIdx !== i + 1) {
          edges.push({
            source: kp.kpId,
            target: kps[relIdx - 1].kpId,
            relation: 'related',
            strength: 0.5
          })
        }
      }
    }

    // Store graph
    await db.collection('kb_knowledge_graphs').add({
      graphId,
      docId: course.docId,
      courseId,
      shopId: course.shopId,
      nodes,
      edges,
      createdAt: Date.now(),
      updatedAt: Date.now()
    })

    await trackAIUsage(course.shopId, 'graph_generation')

    return { code: 0, data: { graphId, nodes, edges } }
  } catch (error) {
    return { code: 500, message: 'Knowledge graph generation failed: ' + error.message }
  }
}

async function getKnowledgeGraph({ courseId }, userId) {
  if (!courseId) return { code: 400, message: 'courseId is required' }

  const snap = await db.collection('kb_knowledge_graphs').where({ courseId }).limit(1).get()
  if (!snap.data || snap.data.length === 0) {
    return { code: 0, data: null }
  }

  const graph = snap.data[0]
  return {
    code: 0,
    data: {
      graphId: graph.graphId,
      docId: graph.docId,
      courseId: graph.courseId,
      shopId: graph.shopId,
      nodes: graph.nodes || [],
      edges: graph.edges || []
    }
  }
}

// ─── 15. Smart Learning Path ───────────────────────────────

async function generateLearningPath({ courseId, targetCompetency }, userId) {
  if (!courseId) return { code: 400, message: 'courseId is required' }

  targetCompetency = targetCompetency || 80

  // Get knowledge graph
  const graphSnap = await db.collection('kb_knowledge_graphs').where({ courseId }).limit(1).get()
  let nodes = []
  let edges = []
  let shopId = 'default'

  if (graphSnap.data && graphSnap.data.length > 0) {
    nodes = graphSnap.data[0].nodes || []
    edges = graphSnap.data[0].edges || []
    shopId = graphSnap.data[0].shopId || 'default'
  } else {
    // Fallback: build from knowledge points
    const kpSnap = await db.collection('kb_knowledge_points').where({ courseId }).get()
    const kps = kpSnap.data || []
    const courseSnap = await db.collection('kb_courses').where({ courseId }).limit(1).get()
    shopId = courseSnap.data?.[0]?.shopId || 'default'

    nodes = kps.map(kp => ({
      id: kp.kpId,
      kpId: kp.kpId,
      title: kp.title,
      description: kp.summary,
      difficulty: 2,
      tags: [],
      chapterId: kp.chapterId,
      courseId,
      masteryLevel: 0
    }))
  }

  // Get user's assessment history for mastery levels
  const assessSnap = await db.collection('kb_assessments')
    .where({ userId, shopId })
    .get()
  const assessments = assessSnap.data || []
  const masteryMap = new Map(assessments.map(a => [a.pointId, a.overallScore || 0]))

  // Topological sort for learning order
  const inDegree = new Map()
  const adjacency = new Map()
  for (const node of nodes) {
    inDegree.set(node.kpId, 0)
    adjacency.set(node.kpId, [])
  }
  for (const edge of edges) {
    if (edge.relation === 'prerequisite') {
      adjacency.get(edge.source)?.push(edge.target)
      inDegree.set(edge.target, (inDegree.get(edge.target) || 0) + 1)
    }
  }

  const queue = []
  for (const [id, deg] of inDegree) {
    if (deg === 0) queue.push(id)
  }

  const sorted = []
  while (queue.length > 0) {
    const current = queue.shift()
    sorted.push(current)
    for (const neighbor of adjacency.get(current) || []) {
      const newDeg = (inDegree.get(neighbor) || 1) - 1
      inDegree.set(neighbor, newDeg)
      if (newDeg === 0) queue.push(neighbor)
    }
  }

  // Build steps
  const steps = sorted.map((id, index) => {
    const node = nodes.find(n => n.kpId === id) || {}
    const mastery = masteryMap.get(id) || 0
    let status = 'pending'
    if (mastery >= targetCompetency) status = 'completed'
    else if (mastery >= targetCompetency * 0.75) status = 'skipped'

    return {
      pointId: id,
      title: node.title || '',
      chapterTitle: node.chapterId || '',
      difficulty: node.difficulty || 2,
      status,
      score: mastery,
      order: index + 1
    }
  })

  // Find recommended next
  const nextStep = steps.find(s => s.status === 'pending' || s.status === 'in_progress')
  const recommendedNext = nextStep?.pointId || ''

  // Calculate competency
  const completedSteps = steps.filter(s => s.status === 'completed')
  const currentCompetency = steps.length > 0
    ? Math.round(completedSteps.reduce((sum, s) => sum + (s.score || 0), 0) / steps.length)
    : 0

  // Estimate completion (1 hour per pending step)
  const pendingCount = steps.filter(s => s.status === 'pending').length
  const estimatedCompletion = Date.now() + pendingCount * 3600000

  // Store or update path
  const pathId = genId('path')
  const existingPath = await db.collection('kb_learning_paths')
    .where({ userId, courseId })
    .limit(1)
    .get()

  const pathData = {
    userId,
    shopId,
    courseId,
    roleId: 'default',
    targetCompetency,
    currentCompetency,
    currentSteps: steps,
    recommendedNext,
    estimatedCompletion,
    updatedAt: Date.now()
  }

  if (existingPath.data && existingPath.data.length > 0) {
    await db.collection('kb_learning_paths')
      .where({ _id: existingPath.data[0]._id })
      .update(pathData)
  } else {
    await db.collection('kb_learning_paths').add({
      pathId,
      ...pathData,
      createdAt: Date.now()
    })
  }

  return {
    code: 0,
    data: {
      pathId,
      ...pathData
    }
  }
}

async function getLearningPath({ courseId }, userId) {
  if (!courseId) return { code: 400, message: 'courseId is required' }

  const snap = await db.collection('kb_learning_paths')
    .where({ userId, courseId })
    .limit(1)
    .get()

  if (!snap.data || snap.data.length === 0) {
    return { code: 0, data: null }
  }

  return { code: 0, data: snap.data[0] }
}

async function updateLearningStep({ courseId, pointId, status, score }, userId) {
  if (!courseId || !pointId) return { code: 400, message: 'courseId and pointId are required' }

  const snap = await db.collection('kb_learning_paths')
    .where({ userId, courseId })
    .limit(1)
    .get()

  if (!snap.data || snap.data.length === 0) {
    return { code: 404, message: 'Learning path not found' }
  }

  const path = snap.data[0]
  const steps = (path.currentSteps || []).map(step => {
    if (step.pointId === pointId) {
      return {
        ...step,
        status: status || step.status,
        score: score !== undefined ? score : step.score,
        completedAt: status === 'completed' ? Date.now() : step.completedAt
      }
    }
    return step
  })

  // Recalculate competency
  const completedSteps = steps.filter(s => s.status === 'completed')
  const currentCompetency = steps.length > 0
    ? Math.round(completedSteps.reduce((sum, s) => sum + (s.score || 0), 0) / steps.length)
    : 0

  // Find next recommended
  const nextStep = steps.find(s => s.status === 'pending' || s.status === 'in_progress')
  const recommendedNext = nextStep?.pointId || ''

  await db.collection('kb_learning_paths').where({ _id: path._id }).update({
    currentSteps: steps,
    currentCompetency,
    recommendedNext,
    updatedAt: Date.now()
  })

  return { code: 0, data: { success: true } }
}

// ─── 16. Multi-Dimensional Assessment ──────────────────────

async function assessKnowledge({ pointId, answers }, userId) {
  if (!pointId || !answers || !Array.isArray(answers)) {
    return { code: 400, message: 'pointId and answers[] are required' }
  }

  // Get knowledge point
  const kpSnap = await db.collection('kb_knowledge_points').where({ kpId: pointId }).limit(1).get()
  if (!kpSnap.data || kpSnap.data.length === 0) {
    return { code: 404, message: 'Knowledge point not found' }
  }
  const kp = kpSnap.data[0]

  // Get quizzes for this knowledge point
  const quizSnap = await db.collection('kb_quizzes').where({ kpId: pointId }).get()
  const allQuizzes = quizSnap.data || []
  const quizMap = new Map(allQuizzes.map(q => [q.quizId, q]))

  // Score answers
  let correct = 0
  const total = answers.length
  for (const ans of answers) {
    const quiz = quizMap.get(ans.quizId)
    if (quiz && quiz.answer === ans.answer) correct++
  }
  const baseScore = total > 0 ? Math.round((correct / total) * 100) : 0

  // Use AI to evaluate multi-dimensional understanding
  const userAnswerSummary = answers.map(ans => {
    const quiz = quizMap.get(ans.quizId)
    return quiz ? `Q: ${quiz.question}\n用户答案: ${ans.answer}\n正确答案: ${quiz.answer}` : ''
  }).filter(Boolean).join('\n\n')

  const prompt = `基于以下答题表现，评估学员对知识点"${kp.title}"的多维度掌握情况。

知识点摘要：${kp.summary}
知识点内容：${kp.content?.substring(0, 500) || ''}

答题记录：
${userAnswerSummary}

基础得分：${baseScore}/100

请评估以下四个维度（0-100分）：
1. memory（记忆）：能否准确回忆关键概念
2. understanding（理解）：能否解释概念含义
3. application（应用）：能否在实际场景中运用
4. analysis（分析）：能否分析比较和推理

返回严格JSON格式：
{
  "dimensions": {
    "memory": 85,
    "understanding": 70,
    "application": 60,
    "analysis": 50
  },
  "feedback": "一句话反馈（30字内）",
  "recommendations": ["建议1", "建议2"]
}`

  let dimensions = {
    memory: baseScore,
    understanding: Math.round(baseScore * 0.9),
    application: Math.round(baseScore * 0.8),
    analysis: Math.round(baseScore * 0.7)
  }
  let feedback = ''
  let recommendations = []

  try {
    const evalResult = await callLLMJSON(prompt, '你是一个教育评估专家，负责多维度评估学员的知识掌握情况。')
    if (evalResult.dimensions) {
      dimensions = {
        memory: Math.min(100, Math.max(0, evalResult.dimensions.memory || baseScore)),
        understanding: Math.min(100, Math.max(0, evalResult.dimensions.understanding || baseScore)),
        application: Math.min(100, Math.max(0, evalResult.dimensions.application || baseScore)),
        analysis: Math.min(100, Math.max(0, evalResult.dimensions.analysis || baseScore))
      }
    }
    feedback = evalResult.feedback || ''
    recommendations = evalResult.recommendations || []
  } catch (e) {
    // Use base score as fallback
    feedback = baseScore >= 80 ? '掌握良好' : baseScore >= 60 ? '基本掌握，需加强练习' : '需要重点复习'
  }

  // Calculate overall score with weights
  const overallScore = Math.round(
    dimensions.memory * 0.3 +
    dimensions.understanding * 0.3 +
    dimensions.application * 0.25 +
    dimensions.analysis * 0.15
  )

  // Identify weak points
  const avgDim = overallScore
  const weakPoints = []
  if (dimensions.memory < avgDim * 0.8 || dimensions.memory < 60) weakPoints.push('memory')
  if (dimensions.understanding < avgDim * 0.8 || dimensions.understanding < 60) weakPoints.push('understanding')
  if (dimensions.application < avgDim * 0.8 || dimensions.application < 60) weakPoints.push('application')
  if (dimensions.analysis < avgDim * 0.8 || dimensions.analysis < 60) weakPoints.push('analysis')

  // Store assessment
  const assessId = genId('assess')
  const shopId = kp.shopId || kp.courseId ? (await getCourseShopId(kp.courseId)) : 'default'

  await db.collection('kb_assessments').add({
    assessId,
    userId,
    pointId,
    shopId,
    dimensions,
    overallScore,
    weakPoints,
    feedback,
    recommendations,
    createdAt: Date.now()
  })

  // Update mastery level in knowledge graph if exists
  try {
    const graphSnap = await db.collection('kb_knowledge_graphs')
      .where({ courseId: kp.courseId })
      .limit(1)
      .get()
    if (graphSnap.data && graphSnap.data.length > 0) {
      const graph = graphSnap.data[0]
      const updatedNodes = (graph.nodes || []).map(node => {
        if (node.kpId === pointId) {
          return { ...node, masteryLevel: overallScore }
        }
        return node
      })
      await db.collection('kb_knowledge_graphs').where({ _id: graph._id }).update({
        nodes: updatedNodes,
        updatedAt: Date.now()
      })
    }
  } catch (e) { /* non-critical */ }

  await trackAIUsage(shopId, 'assessment')

  return {
    code: 0,
    data: {
      dimensions,
      overallScore,
      weakPoints,
      feedback,
      recommendations,
      radarData: [dimensions.memory, dimensions.understanding, dimensions.application, dimensions.analysis]
    }
  }
}

async function getAssessmentHistory({ pointId }, userId) {
  if (!pointId) return { code: 400, message: 'pointId is required' }

  const snap = await db.collection('kb_assessments')
    .where({ userId, pointId })
    .orderBy('createdAt', 'desc')
    .limit(20)
    .get()

  return { code: 0, data: snap.data || [] }
}

async function getOverallAssessment({ courseId }, userId) {
  if (!courseId) return { code: 400, message: 'courseId is required' }

  // Get all knowledge points for this course
  const kpSnap = await db.collection('kb_knowledge_points').where({ courseId }).get()
  const kps = kpSnap.data || []
  const kpIds = kps.map(kp => kp.kpId)

  if (kpIds.length === 0) {
    return {
      code: 0,
      data: {
        dimensions: { memory: 0, understanding: 0, application: 0, analysis: 0 },
        overallScore: 0,
        radarData: [0, 0, 0, 0],
        trend: []
      }
    }
  }

  // Get all assessments for these knowledge points
  const assessSnap = await db.collection('kb_assessments')
    .where({ userId, pointId: _.in(kpIds) })
    .orderBy('createdAt', 'desc')
    .get()
  const assessments = assessSnap.data || []

  if (assessments.length === 0) {
    return {
      code: 0,
      data: {
        dimensions: { memory: 0, understanding: 0, application: 0, analysis: 0 },
        overallScore: 0,
        radarData: [0, 0, 0, 0],
        trend: []
      }
    }
  }

  // Aggregate dimensions
  const dimSum = { memory: 0, understanding: 0, application: 0, analysis: 0 }
  const dimCount = { memory: 0, understanding: 0, application: 0, analysis: 0 }

  for (const assess of assessments) {
    if (assess.dimensions) {
      for (const key of Object.keys(dimSum)) {
        if (typeof assess.dimensions[key] === 'number') {
          dimSum[key] += assess.dimensions[key]
          dimCount[key]++
        }
      }
    }
  }

  const dimensions = {
    memory: dimCount.memory > 0 ? Math.round(dimSum.memory / dimCount.memory) : 0,
    understanding: dimCount.understanding > 0 ? Math.round(dimSum.understanding / dimCount.understanding) : 0,
    application: dimCount.application > 0 ? Math.round(dimSum.application / dimCount.application) : 0,
    analysis: dimCount.analysis > 0 ? Math.round(dimSum.analysis / dimCount.analysis) : 0
  }

  const overallScore = Math.round(
    dimensions.memory * 0.3 +
    dimensions.understanding * 0.3 +
    dimensions.application * 0.25 +
    dimensions.analysis * 0.15
  )

  // Build trend (group by date)
  const trendMap = new Map()
  for (const assess of assessments) {
    const date = new Date(assess.createdAt).toISOString().split('T')[0]
    if (!trendMap.has(date)) {
      trendMap.set(date, { scores: [], count: 0 })
    }
    const entry = trendMap.get(date)
    entry.scores.push(assess.overallScore || 0)
    entry.count++
  }

  const trend = Array.from(trendMap.entries())
    .map(([date, data]) => ({
      date,
      score: Math.round(data.scores.reduce((a, b) => a + b, 0) / data.count)
    }))
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-30)

  return {
    code: 0,
    data: {
      dimensions,
      overallScore,
      radarData: [dimensions.memory, dimensions.understanding, dimensions.application, dimensions.analysis],
      trend
    }
  }
}

// ─── Utility: AI Usage Tracking ───────────────────────────

async function trackAIUsage(shopId, type) {
  try {
    const key = `ai_kb_${type}_${new Date().toISOString().split('T')[0]}`
    const existing = await db.collection('usage_stats').doc(key).get().catch(() => null)
    const count = existing?.data?.count || 0
    await db.collection('usage_stats').doc(key).set({
      count: count + 1,
      date: key,
      type: `kb_${type}`,
      shopId,
      timestamp: Date.now()
    })

    // Also increment tenant token usage
    if (shopId) {
      await incrementTokenUsage(shopId, 1)
    }
  } catch (e) { /* non-critical */ }
}

// ============================================================
// MICRO COURSE SYSTEM
// ============================================================

const COURSE_TEMPLATES = [
  {
    templateId: 'tpl_product',
    name: '产品知识速学模板',
    category: 'product',
    difficulty: 1,
    description: '快速掌握产品核心卖点和常见问题',
    objectives: ['了解产品核心功能', '掌握常见客户问题解答'],
    modules: [
      { type: 'text', title: '产品概述', content: '产品定位和核心价值', duration: 2 },
      { type: 'quiz', title: '基础知识测验', content: '检验产品基本认知', duration: 2 },
      { type: 'practice', title: '客户问答演练', content: '模拟客户常见问题', duration: 3 }
    ],
    tags: ['产品', '入门']
  },
  {
    templateId: 'tpl_sales',
    name: '销售话术训练模板',
    category: 'sales',
    difficulty: 2,
    description: '提升销售沟通和成交技巧',
    objectives: ['掌握开场白技巧', '学会处理客户异议', '提升成交率'],
    modules: [
      { type: 'text', title: '销售心理学基础', content: '客户决策心理分析', duration: 3 },
      { type: 'video', title: '优秀话术示范', content: 'TOP销售话术解析', duration: 3 },
      { type: 'simulation', title: '实战模拟', content: '模拟完整销售流程', duration: 4 }
    ],
    tags: ['销售', '话术']
  },
  {
    templateId: 'tpl_service',
    name: '客户服务标准模板',
    category: 'service',
    difficulty: 2,
    description: '建立标准化客户服务流程',
    objectives: ['掌握服务标准流程', '学会情绪管理', '提升客户满意度'],
    modules: [
      { type: 'text', title: '服务理念', content: '以客户为中心的服务理念', duration: 2 },
      { type: 'text', title: '服务流程标准', content: '标准服务SOP', duration: 3 },
      { type: 'practice', title: '场景演练', content: '处理各类服务场景', duration: 5 }
    ],
    tags: ['服务', '标准']
  },
  {
    templateId: 'tpl_compliance',
    name: '合规培训模板',
    category: 'compliance',
    difficulty: 3,
    description: '确保业务操作符合法规要求',
    objectives: ['了解相关法规要求', '掌握合规操作规范', '识别合规风险'],
    modules: [
      { type: 'text', title: '法规概述', content: '相关法律法规要点', duration: 3 },
      { type: 'quiz', title: '合规知识测验', content: '检验法规掌握程度', duration: 3 },
      { type: 'simulation', title: '合规场景模拟', content: '识别和处理合规风险', duration: 4 }
    ],
    tags: ['合规', '法规']
  }
]

async function createMicroCourse(data, userId) {
  const { title, category, difficulty, objectives, modules, tags, prerequisites, status, shopId } = data
  if (!title) return { code: 400, message: 'title is required' }

  const courseId = genId('mc')
  const course = {
    courseId,
    shopId: shopId || 'default',
    title,
    category: category || 'custom',
    difficulty: difficulty || 1,
    estimatedMinutes: (modules || []).reduce((s, m) => s + (m.duration || 0), 0) || 5,
    objectives: objectives || [],
    modules: modules || [],
    prerequisites: prerequisites || [],
    tags: tags || [],
    rating: 0,
    completionRate: 0,
    status: status || 'draft',
    createdBy: userId,
    createdAt: Date.now(),
    updatedAt: Date.now()
  }

  await db.collection('kb_micro_courses').add(course)
  return { code: 0, data: { courseId, title } }
}

async function getMicroCourseList({ shopId, category, difficulty, status, pageNum = 1, pageSize = 12 }, userId) {
  const where = {}
  if (shopId) where.shopId = shopId
  if (category) where.category = category
  if (difficulty) where.difficulty = difficulty
  if (status) where.status = status

  const countSnap = await db.collection('kb_micro_courses').where(where).count()
  const total = countSnap.total || 0

  const snap = await db.collection('kb_micro_courses')
    .where(where)
    .orderBy('createdAt', 'desc')
    .skip((pageNum - 1) * pageSize)
    .limit(pageSize)
    .get()

  return { code: 0, data: { list: snap.data || [], total } }
}

async function getMicroCourseDetail({ courseId }, userId) {
  if (!courseId) return { code: 400, message: 'courseId is required' }

  const snap = await db.collection('kb_micro_courses').where({ courseId }).limit(1).get()
  if (!snap.data || snap.data.length === 0) {
    return { code: 404, message: 'Micro course not found' }
  }

  return { code: 0, data: snap.data[0] }
}

async function updateMicroCourse(data, userId) {
  const { courseId, ...updates } = data
  if (!courseId) return { code: 400, message: 'courseId is required' }

  updates.updatedAt = Date.now()
  if (updates.modules) {
    updates.estimatedMinutes = updates.modules.reduce((s, m) => s + (m.duration || 0), 0)
  }

  await db.collection('kb_micro_courses').where({ courseId }).update(updates)
  return { code: 0, data: { success: true } }
}

async function deleteMicroCourse({ courseId }, userId) {
  if (!courseId) return { code: 400, message: 'courseId is required' }
  await db.collection('kb_micro_courses').where({ courseId }).remove()
  return { code: 0, data: { success: true } }
}

async function getCourseTemplates() {
  return { code: 0, data: { list: COURSE_TEMPLATES } }
}

async function getLearningPathways({ shopId }) {
  const where = {}
  if (shopId) where.shopId = shopId

  try {
    const snap = await db.collection('kb_learning_pathways')
      .where(where)
      .orderBy('createdAt', 'desc')
      .limit(20)
      .get()
    return { code: 0, data: { list: snap.data || [] } }
  } catch (e) {
    return { code: 0, data: { list: [] } }
  }
}

// ============================================================
// GAMIFICATION SYSTEM
// ============================================================

const POINTS_RULES = {
  course_complete: 10,
  quiz_pass: 20,
  quiz_perfect: 50,
  practice_complete: 15,
  streak: 5,
  simulation_complete: 30
}

const ALL_BADGES = [
  { id: 'learner_10', name: '学习达人', icon: '🎯', condition: '完成 10 门课程', points: 100 },
  { id: 'perfect_5', name: '满分王者', icon: '🏆', condition: '5 次满分通过考核', points: 200 },
  { id: 'streak_7', name: '连续学习', icon: '🔥', condition: '连续 7 天学习', points: 150 },
  { id: 'practice_expert', name: '实践专家', icon: '💡', condition: '通过所有实战模拟', points: 250 },
  { id: 'knowledge_50', name: '知识渊博', icon: '📚', condition: '掌握 50+ 知识点', points: 300 },
  { id: 'course_creator', name: '课程创作者', icon: '✏️', condition: '创建 5 门微课程', points: 150 },
  { id: 'top_scorer', name: '高分达人', icon: '⭐', condition: '平均分达到 90+', points: 200 },
  { id: 'fast_learner', name: '快速学习者', icon: '⚡', condition: '一天内完成 3 门课程', points: 100 }
]

async function getGamification(data, userId) {
  try {
    const snap = await db.collection('kb_gamification').where({ userId }).limit(1).get()
    if (snap.data && snap.data.length > 0) {
      return { code: 0, data: snap.data[0] }
    }
  } catch (e) { /* ignore */ }

  return {
    code: 0,
    data: {
      userId,
      shopId: 'default',
      points: 0,
      badges: [],
      streak: 0,
      lastActive: new Date().toISOString(),
      level: 1,
      totalCoursesCompleted: 0,
      totalPerfectScores: 0,
      totalSimulations: 0,
      weeklyPoints: 0,
      monthlyPoints: 0
    }
  }
}

async function updateGamification(data, userId) {
  const { action_type, refId, score } = data

  let pointsEarned = 0
  const newBadges = []

  // Get or create gamification record
  let gam = null
  try {
    const snap = await db.collection('kb_gamification').where({ userId }).limit(1).get()
    if (snap.data && snap.data.length > 0) {
      gam = snap.data[0]
    }
  } catch (e) { /* ignore */ }

  if (!gam) {
    gam = {
      userId,
      shopId: 'default',
      points: 0,
      badges: [],
      streak: 0,
      lastActive: new Date().toISOString(),
      level: 1,
      totalCoursesCompleted: 0,
      totalPerfectScores: 0,
      totalSimulations: 0,
      weeklyPoints: 0,
      monthlyPoints: 0,
      createdAt: Date.now()
    }
  }

  // Calculate streak
  const now = new Date()
  const today = now.toISOString().split('T')[0]
  const lastActiveDate = gam.lastActive ? new Date(gam.lastActive).toISOString().split('T')[0] : ''
  const yesterday = new Date(now.getTime() - 86400000).toISOString().split('T')[0]

  if (lastActiveDate === today) {
    // Same day, no streak change
  } else if (lastActiveDate === yesterday) {
    gam.streak = (gam.streak || 0) + 1
  } else if (lastActiveDate !== today) {
    gam.streak = 1
  }

  // Calculate points based on action
  switch (action_type) {
    case 'course_complete':
      pointsEarned = POINTS_RULES.course_complete
      gam.totalCoursesCompleted = (gam.totalCoursesCompleted || 0) + 1
      break
    case 'quiz_pass':
      pointsEarned = POINTS_RULES.quiz_pass
      break
    case 'quiz_perfect':
      pointsEarned = POINTS_RULES.quiz_perfect
      gam.totalPerfectScores = (gam.totalPerfectScores || 0) + 1
      break
    case 'practice_complete':
      pointsEarned = POINTS_RULES.practice_complete
      if (score >= 90) pointsEarned = Math.round(pointsEarned * 1.5)
      break
    case 'streak':
      pointsEarned = Math.min(gam.streak, 7) * POINTS_RULES.streak
      break
    default:
      pointsEarned = 5
  }

  gam.points = (gam.points || 0) + pointsEarned
  gam.weeklyPoints = (gam.weeklyPoints || 0) + pointsEarned
  gam.monthlyPoints = (gam.monthlyPoints || 0) + pointsEarned
  gam.level = Math.floor(gam.points / 500) + 1
  gam.lastActive = now.toISOString()
  gam.updatedAt = Date.now()

  // Check for new badges
  if (gam.totalCoursesCompleted >= 10 && !gam.badges.includes('learner_10')) {
    gam.badges.push('learner_10')
    newBadges.push('learner_10')
  }
  if (gam.totalPerfectScores >= 5 && !gam.badges.includes('perfect_5')) {
    gam.badges.push('perfect_5')
    newBadges.push('perfect_5')
  }
  if (gam.streak >= 7 && !gam.badges.includes('streak_7')) {
    gam.badges.push('streak_7')
    newBadges.push('streak_7')
  }
  if (gam.totalSimulations >= 10 && !gam.badges.includes('practice_expert')) {
    gam.badges.push('practice_expert')
    newBadges.push('practice_expert')
  }

  // Save
  if (gam._id) {
    await db.collection('kb_gamification').where({ _id: gam._id }).update(gam)
  } else {
    await db.collection('kb_gamification').add(gam)
  }

  // Record points transaction
  try {
    await db.collection('kb_points_transactions').add({
      userId,
      shopId: gam.shopId,
      amount: pointsEarned,
      reason: action_type,
      refId: refId || '',
      createdAt: Date.now()
    })
  } catch (e) { /* non-critical */ }

  return {
    code: 0,
    data: {
      pointsEarned,
      newBadges,
      totalPoints: gam.points,
      streak: gam.streak
    }
  }
}

async function getLeaderboard({ period }, userId) {
  const where = {}
  let snap

  try {
    if (period === 'weekly') {
      snap = await db.collection('kb_gamification')
        .where(where)
        .orderBy('weeklyPoints', 'desc')
        .limit(50)
        .get()
    } else if (period === 'monthly') {
      snap = await db.collection('kb_gamification')
        .where(where)
        .orderBy('monthlyPoints', 'desc')
        .limit(50)
        .get()
    } else {
      snap = await db.collection('kb_gamification')
        .where(where)
        .orderBy('points', 'desc')
        .limit(50)
        .get()
    }

    const entries = (snap.data || []).map((g, i) => ({
      userId: g.userId,
      username: g.userId.substring(0, 8) + '***',
      points: period === 'weekly' ? g.weeklyPoints : period === 'monthly' ? g.monthlyPoints : g.points,
      badges: g.badges || [],
      level: g.level || 1,
      rank: i + 1
    }))

    const data = {
      weekly: period === 'weekly' ? entries : [],
      monthly: period === 'monthly' ? entries : [],
      allTime: period === 'allTime' ? entries : [],
      myRank: entries.find(e => e.userId === userId)
    }

    return { code: 0, data }
  } catch (e) {
    return { code: 0, data: { weekly: [], monthly: [], allTime: [] } }
  }
}

async function getBadges(data, userId) {
  let earned = []
  try {
    const snap = await db.collection('kb_gamification').where({ userId }).limit(1).get()
    if (snap.data && snap.data.length > 0) {
      earned = snap.data[0].badges || []
    }
  } catch (e) { /* ignore */ }

  return { code: 0, data: { list: ALL_BADGES, earned } }
}

async function getPointsHistory({ pageNum = 1, pageSize = 20 }, userId) {
  try {
    const countSnap = await db.collection('kb_points_transactions').where({ userId }).count()
    const total = countSnap.total || 0

    const snap = await db.collection('kb_points_transactions')
      .where({ userId })
      .orderBy('createdAt', 'desc')
      .skip((pageNum - 1) * pageSize)
      .limit(pageSize)
      .get()

    return { code: 0, data: { list: snap.data || [], total } }
  } catch (e) {
    return { code: 0, data: { list: [], total: 0 } }
  }
}

// ============================================================
// CERTIFICATION SYSTEM
// ============================================================

const DEFAULT_CERTIFICATIONS = [
  {
    certificationId: 'sales_beginner',
    name: '初级销售认证',
    level: 'beginner',
    category: 'sales',
    description: '证明具备基础销售知识和沟通能力',
    requirements: { courses: [], minScore: 60, simulations: [], minHours: 5 },
    validityMonths: 12
  },
  {
    certificationId: 'sales_intermediate',
    name: '中级销售认证',
    level: 'intermediate',
    category: 'sales',
    description: '证明具备独立完成销售流程的能力',
    requirements: { courses: [], minScore: 75, simulations: [], minHours: 15 },
    validityMonths: 12
  },
  {
    certificationId: 'sales_advanced',
    name: '高级销售认证',
    level: 'advanced',
    category: 'sales',
    description: '证明具备复杂销售场景处理能力',
    requirements: { courses: [], minScore: 85, simulations: [], minHours: 30 },
    validityMonths: 12
  },
  {
    certificationId: 'service_beginner',
    name: '初级客服认证',
    level: 'beginner',
    category: 'service',
    description: '证明具备基础客户服务能力',
    requirements: { courses: [], minScore: 60, simulations: [], minHours: 5 },
    validityMonths: 12
  },
  {
    certificationId: 'service_intermediate',
    name: '中级客服认证',
    level: 'intermediate',
    category: 'service',
    description: '证明具备处理复杂客户问题的能力',
    requirements: { courses: [], minScore: 75, simulations: [], minHours: 15 },
    validityMonths: 12
  },
  {
    certificationId: 'compliance_expert',
    name: '合规专家认证',
    level: 'expert',
    category: 'compliance',
    description: '证明具备全面的合规知识和风险识别能力',
    requirements: { courses: [], minScore: 90, simulations: [], minHours: 40 },
    validityMonths: 24
  }
]

async function getCertifications({ shopId }, userId) {
  // Return default certifications + any custom ones from DB
  let custom = []
  try {
    const where = shopId ? { shopId } : {}
    const snap = await db.collection('kb_certifications').where(where).get()
    custom = snap.data || []
  } catch (e) { /* ignore */ }

  const all = [...DEFAULT_CERTIFICATIONS, ...custom.map(c => ({
    certificationId: c.certificationId,
    name: c.name,
    level: c.level,
    category: c.category,
    description: c.description,
    requirements: c.requirements,
    validityMonths: c.validityMonths,
    shopId: c.shopId,
    createdAt: c.createdAt
  }))]

  return { code: 0, data: { list: all } }
}

async function getCertificationDetail({ certificationId }, userId) {
  const def = DEFAULT_CERTIFICATIONS.find(c => c.certificationId === certificationId)
  if (def) return { code: 0, data: def }

  try {
    const snap = await db.collection('kb_certifications').where({ certificationId }).limit(1).get()
    if (snap.data && snap.data.length > 0) {
      return { code: 0, data: snap.data[0] }
    }
  } catch (e) { /* ignore */ }

  return { code: 404, message: 'Certification not found' }
}

async function getMyCertifications(data, userId) {
  try {
    const snap = await db.collection('kb_user_certifications')
      .where({ userId })
      .orderBy('awardedAt', 'desc')
      .get()
    return { code: 0, data: { list: snap.data || [] } }
  } catch (e) {
    return { code: 0, data: { list: [] } }
  }
}

async function awardCertification({ certificationId }, userId) {
  if (!certificationId) return { code: 400, message: 'certificationId is required' }

  // Check eligibility
  const elig = await checkCertificationEligibility({ certificationId }, userId)
  if (!elig.data?.eligible) {
    return { code: 0, data: { success: false, message: '不满足认证条件', ...elig.data } }
  }

  // Get certification definition
  const def = DEFAULT_CERTIFICATIONS.find(c => c.certificationId === certificationId)
  const validityMonths = def?.validityMonths || 12
  const certName = def?.name || certificationId
  const certLevel = def?.level || 'beginner'

  // Check if already held
  try {
    const existing = await db.collection('kb_user_certifications')
      .where({ userId, certificationId, status: 'active' })
      .limit(1)
      .get()
    if (existing.data && existing.data.length > 0) {
      // Renew
      const expiresAt = Date.now() + validityMonths * 30 * 24 * 60 * 60 * 1000
      await db.collection('kb_user_certifications').where({ _id: existing.data[0]._id }).update({
        expiresAt,
        awardedAt: Date.now()
      })
      return { code: 0, data: { success: true, message: '续期成功' } }
    }
  } catch (e) { /* ignore */ }

  const now = Date.now()
  const userCert = {
    userId,
    shopId: 'default',
    certificationId,
    certName,
    certLevel,
    awardedAt: now,
    expiresAt: now + validityMonths * 30 * 24 * 60 * 60 * 1000,
    status: 'active'
  }

  await db.collection('kb_user_certifications').add(userCert)
  return { code: 0, data: { success: true, certification: userCert } }
}

async function checkCertificationEligibility({ certificationId }, userId) {
  const def = DEFAULT_CERTIFICATIONS.find(c => c.certificationId === certificationId)
  if (!def) return { code: 404, message: 'Certification not found' }

  const reqs = def.requirements
  const missing = []
  const progress = {}

  // Check course completion
  if (reqs.courses?.length > 0) {
    try {
      const recSnap = await db.collection('kb_study_records')
        .where({ userId })
        .get()
      const completedCourses = new Set((recSnap.data || []).filter(r => r.progress >= 100).map(r => r.courseId))
      const completedCount = reqs.courses.filter(cId => completedCourses.has(cId)).length
      progress.courses = Math.round((completedCount / reqs.courses.length) * 100)
      if (completedCount < reqs.courses.length) {
        missing.push(`完成 ${reqs.courses.length - completedCount} 门必修课程`)
      }
    } catch (e) {
      progress.courses = 0
    }
  }

  // Check min score
  if (reqs.minScore > 0) {
    try {
      const recSnap = await db.collection('kb_study_records')
        .where({ userId })
        .get()
      const records = recSnap.data || []
      const avgScore = records.length > 0
        ? Math.round(records.reduce((s, r) => s + (r.score || 0), 0) / records.length)
        : 0
      progress.score = avgScore
      if (avgScore < reqs.minScore) {
        missing.push(`平均分数需达到 ${reqs.minScore}（当前 ${avgScore}）`)
      }
    } catch (e) {
      progress.score = 0
    }
  }

  // Check learning hours
  if (reqs.minHours > 0) {
    try {
      const sessSnap = await db.collection('kb_tutor_sessions')
        .where({ userId, status: 'completed' })
        .get()
      const sessions = sessSnap.data || []
      const totalMs = sessions.reduce((s, sess) => {
        if (sess.startedAt && sess.endedAt) return s + (sess.endedAt - sess.startedAt)
        return s
      }, 0)
      const hours = Math.round(totalMs / 3600000 * 10) / 10
      progress.hours = hours
      if (hours < reqs.minHours) {
        missing.push(`学习时长需 ${reqs.minHours} 小时（当前 ${hours} 小时）`)
      }
    } catch (e) {
      progress.hours = 0
    }
  }

  // Check simulations
  if (reqs.simulations?.length > 0) {
    progress.simulations = 0
    missing.push(`完成 ${reqs.simulations.length} 项实战模拟`)
  }

  return {
    code: 0,
    data: {
      eligible: missing.length === 0,
      missing,
      progress
    }
  }
}

async function createCertification(data, userId) {
  const { name, level, category, description, requirements, validityMonths, shopId } = data
  if (!name) return { code: 400, message: 'name is required' }

  const certificationId = genId('cert')
  const cert = {
    certificationId,
    name,
    level: level || 'beginner',
    category: category || 'custom',
    description: description || '',
    requirements: requirements || { courses: [], minScore: 60, simulations: [], minHours: 5 },
    validityMonths: validityMonths || 12,
    shopId: shopId || 'default',
    createdAt: Date.now()
  }

  await db.collection('kb_certifications').add(cert)
  return { code: 0, data: { certificationId } }
}
