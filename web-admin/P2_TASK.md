# P2 Web Admin Tasks

Create 3 new pages for AI Material Manager Web Admin:

## Page 1: src/views/dashboard/data-screen.vue - Data Screen
- Full-screen real-time dashboard with charts
- KPI cards: total materials, AI calls, active users, today added
- Line chart: 7-day trend
- Pie chart: category distribution
- Bar chart: usage by department
- Auto-refresh every 30 seconds
- Use ECharts via vue-echarts
- Chinese labels

## Page 2: src/views/system/training.vue - Employee Training
- AI-generated training guides by role
- Training topics: material usage, compliance, AI tools
- Progress tracking
- Quiz section
- Chinese labels

## Page 3: src/views/material/market.vue - Material Market
- Browse templates from other stores
- Download/favorite functionality
- Rating system
- Search and filter
- Chinese labels

Rules:
1. Follow patterns from src/views/material/poster.vue
2. Vue 3 <script setup lang="ts">
3. Element Plus components
4. Create API files in src/api/
5. Do NOT modify existing files
6. After creating: pnpm build
