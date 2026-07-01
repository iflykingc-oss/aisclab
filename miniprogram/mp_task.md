# Improve AI Material Manager Mini-Program

Follow existing page patterns in pages/index/index.vue and pages/poster/index.vue.

## Page 1: pages/template-market/index.vue - Template Market (NEW)
- Grid view of poster templates by industry (餐饮, 零售, 美业, 教育, 健身)
- Search bar at top
- Scrollable industry filter tabs
- Each template card: thumbnail, name, industry tag, usage count
- Click to preview full size
- "Use This Template" button navigates to poster page with template id
- Use uview-plus components
- Chinese labels

## Page 2: Enhance pages/library/index.vue - Material Library
- Add search by material name
- Add category filter
- Add grid/list view toggle
- Material card: image, name, category, status tag
- Pull down to refresh
- Loading states, empty state

## Page 3: Enhance pages/poster/index.vue - Poster Page
- Add template selection section (quick pick recent templates)
- Preview area showing poster with overlay text
- Style selector (modern, classic, minimal)
- Text input for overlay text
- AI watermark always on for compliance
- Download/save button
- Share to WeChat moments

Do NOT modify pages.json or config files.
After changes: run npm run build:mp-weixin to verify 0 errors.
