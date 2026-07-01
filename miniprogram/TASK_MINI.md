# TASK: Mini Program AI Knowledge Base & Coach Integration

## Goal
Update the Mini Program pages to connect with the real AI Knowledge Base and Coach APIs, matching the Web frontend functionality.

## 1. API Layer
- Update `src/api/knowledge.ts` (or create `src/utils/api.ts`).
- Implement `callFunction` wrappers for:
  - `getCourseList(shopId)`
  - `getCourseDetail(courseId)`
  - `submitQuizAnswer(quizId, answer)`
  - `startPracticeSession(coachId)`
  - `sendPracticeMessage(sessionId, message)`
  - `endPracticeSession(sessionId)`
  - `createCoachScenario(description)` (for custom coach creation)

## 2. Page: Knowledge (`src/pages/knowledge/index.vue`)
- **Real Data**: Fetch `kb_courses` via `getCourseList`.
- **Course Detail**:
  - Clicking a course should navigate to a detail view or open a modal.
  - Show the course structure: `kb_chapters` -> `kb_knowledge_points`.
  - Render the `kb_quizzes` (Single choice / Boolean) under each knowledge point.
- **Interaction**:
  - "Start Learning" button.
  - Submit answers via API and show result (Correct/Wrong + Explanation).

## 3. Page: Practice (`src/pages/practice/index.vue`)
- **One-Sentence Coach**:
  - Allow user to input a description.
  - Call `createCoachScenario`.
  - Show a loading animation ("AI Configuring Coach...").
  - Display the generated Coach info.
- **Chat**:
  - Connect to `sendPracticeMessage`.
  - Display messages in a chat bubble layout.
  - Show "Thinking..." indicator.
- **Scoring**:
  - After ending the session, call `endPracticeSession`.
  - Display the score and feedback (Radar Chart is hard in mini-program without canvas, so use a simple list of scores: Communication, Professionalism, etc.).

## 4. Verification
- **Build**: Run `npm run build:mp-weixin`. **Must be 0 errors.**
- **Report**: List modified files and confirm real API calls are in place.

## Note
- Use `uni.request` or the existing CloudBase SDK wrapper.
- Ensure all Chinese text is correct and UI is polished.
- Handle loading states and empty states gracefully.
