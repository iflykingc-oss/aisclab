I need you to create 3 new mini-program pages for the AI Material Manager.

## Page 1: src/pages/photo-recognition/index.vue - AI Photo Recognition
- Camera capture or image upload
- AI identifies product category
- Shows recognition results and confidence
- Generate poster from recognized product
- Use uview-plus components, Chinese labels

## Page 2: src/pages/compliance-check/index.vue - Compliance Check
- Upload poster for compliance review
- AI checks violations
- Shows pass/fail with details
- Chinese labels, loading states

## Page 3: src/pages/batch-capture/index.vue - Batch Campaign Capture
- Already exists, enhance it:
  - Add campaign setup form
  - Multi-photo capture support
  - Batch generate materials
  - Export campaign report
  - Progress tracking

## Rules:
1. Use uview-plus components
2. Follow existing page patterns
3. Chinese labels
4. Do NOT modify src/pages.json or config files
5. After changes, run: npm run build:mp-weixin
