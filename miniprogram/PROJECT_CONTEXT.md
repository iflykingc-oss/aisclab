# AI Material Manager Mini-Program Context

Framework: uni-app + Vue 3 (Composition API) + uview-plus + TypeScript
Build: npm run build:mp-weixin
Pages directory: src/pages/
Components directory: src/components/

## Existing Pages
- src/pages/index/index.vue - Home/Dashboard
- src/pages/library/index.vue - Material Library
- src/pages/poster/index.vue - Poster Generator
- src/pages/login/index.vue - Login
- src/pages/settings/index.vue - Settings
- src/pages/nine-grid/index.vue - Nine Grid Layout
- src/pages/audit/index.vue - Audit Management
- src/pages/notifications/index.vue - Notifications
- src/pages/llm-assistant/index.vue - LLM Assistant
- src/pages/kanban/index.vue - Kanban Board

## Key Patterns
- Use <script setup lang="ts"> composition API
- Use uview-plus components (u-button, u-input, u-card, etc.)
- Chinese UI labels
- Follow existing page structure: template > script > style scoped

## Rules for this task
1. Do NOT modify src/pages.json or any config files
2. Create/enhance files under src/pages/
3. After changes: npm run build:mp-weixin
