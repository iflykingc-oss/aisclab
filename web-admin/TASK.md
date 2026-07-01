I need you to create 3 new Vue pages and 2 API files for the AI Material Manager web admin.

## Page 1: src/views/material/templates.vue - Poster Template Library
Create a complete page with:
- Grid layout showing industry poster templates (餐饮, 零售, 美业, 教育, 健身)
- Search bar at top to filter by template name
- Industry filter tabs (all + each category)
- Template cards with: thumbnail placeholder, name, industry tag, size
- Click template to preview in dialog, "Use Template" button navigates to poster page
- Admin can add/edit/delete templates via dialog form
- Use Element Plus components: el-card, el-row/el-col, el-input, el-dialog, el-form, el-tag
- Chinese labels throughout
- Loading states, error handling, pagination

## Page 2: src/views/material/upload.vue - Material Upload Page
- Drag-drop zone for image/PDF upload (el-upload with drag)
- Upload progress bar
- Image preview after upload
- Form to add title, tags, category
- Batch upload support
- Chinese labels, loading states

## Page 3: src/views/ai/copywriting.vue - AI Copywriting Page
- Input form: product name, category, selling points
- Style selector: 简洁, 幽默, 专业, 煽情
- Generate button calls AI service
- Output: headline, description, hashtags, each copyable
- Loading state during AI generation
- History of generated copies
- Chinese labels

## API Files:
- src/api/templates.ts with TypeScript interfaces and functions: getTemplateList, getTemplateDetail, createTemplate, updateTemplate, deleteTemplate
- src/api/upload.ts with uploadMaterial function and progress callback

## Rules:
1. Follow patterns from src/views/material/poster.vue (style, structure, composition API)
2. Use Vue 3 <script setup lang="ts"> composition API
3. Use Element Plus components consistently
4. All UI labels in Chinese
5. Include loading states and error handling
6. Do NOT modify any existing files
7. After creating all files, run: pnpm build
8. Report which files were created and build result
