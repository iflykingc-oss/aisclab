# Create 3 new pages for AI Material Manager Web Admin

Follow patterns in src/views/material/poster.vue and src/views/system/audit-manage.vue.

## Page 1: src/views/material/templates.vue - Poster Template Library
- Grid view of industry poster templates (餐饮, 零售, 美业, 教育, 健身)
- Search bar to filter by name
- Industry filter tabs
- Click to preview in dialog, then "Use Template" button
- Admin can add/edit/delete templates
- Use Element Plus components
- Chinese labels
- Create src/api/templates.ts with TypeScript types

## Page 2: src/views/material/upload.vue - Material Upload
- Drag-drop zone for image/PDF upload
- Upload progress indicator
- Image preview after upload
- Form to add title, tags, category
- Batch upload support
- Create src/api/upload.ts
- Chinese labels, loading states

## Page 3: src/views/ai/copywriting.vue - AI Copywriting
- Input form: product name, category, selling points
- Style selector: 简洁, 幽默, 专业, 煽情
- AI generates: headline, description, hashtags
- Each output copyable with copy button
- Loading state during AI generation
- History of generated copies
- Chinese labels

Use Element Plus, Vue 3 composition API, TypeScript.
After creating ALL files, run: pnpm build
Do NOT modify existing files.
