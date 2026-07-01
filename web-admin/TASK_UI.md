# TASK: AI Knowledge Base & Coach UI Integration (Commercial Grade)

## Goal
Implement the **Frontend UI** for the AI Knowledge Base and AI Coach features.
The backend logic (Cloud Functions) is ready. Now we need to build the "Killer Features" UI.

## 1. Web Frontend: Knowledge Base Module
- **Path**: `src/modules/knowledge/` (or current location).
- **Features**:
  - **Document List**: Show uploaded files with `parseStatus`.
  - **Real Upload**: Connect upload button to CloudBase Storage.
  - **Auto-Parsing**: When uploaded, show "Analyzing..." progress. Poll `kb_documents` for status.
  - **Course Generation**: Once parsed, show "AI Generate Course" button.
  - **Course View**: Display the generated course structure (Chapters -> Knowledge Points) in a clean, expandable tree.

## 2. Web Frontend: AI Coach Module (Killer Feature)
- **Path**: `src/modules/ai/coach/` (or current location).
- **Features**:
  - **One-Sentence Generation**:
    - Input: "例如：扮演一个挑剔的顾客，考核我的安抚能力..."
    - Action: Call `createCoachScenario`.
    - UI: Show "AI Configuring Coach..." animation.
    - Result: Display a "Coach Card" with Name, Persona, and Difficulty.
  - **Chat Interface**:
    - Connect to `tutorChat`.
    - Real-time message display.
    - **Scoring**: After chat, show a "Radar Chart" of the score (Communication, Professionalism, etc.).
  - **Scenario Library**: Show a list of pre-built scenarios.

## 3. Mini-Program Frontend
- **Knowledge Page**:
  - Fetch real courses from `kb_courses`.
  - Show "Start Learning" button.
  - Display Knowledge Points and Quizzes in a mobile-friendly card layout.
- **Practice Page**:
  - Connect to `tutorChat`.
  - Real-time chat UI with "Typing..." indicator.
  - Show final score and feedback.

## 4. Execution
- **Build**:
  - Web: `pnpm build` (Must be 0 errors).
  - Mini-Program: `npm run build:mp-weixin` (Must be 0 errors).
- **Report**: List all modified files.

## Note
- Use the existing `callFunction` utility.
- Ensure all UI is "Commercial Grade": Smooth, polished, with proper loading states.
- **DO NOT** mock data anymore. Use the real API calls.
