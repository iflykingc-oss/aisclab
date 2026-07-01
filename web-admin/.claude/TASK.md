# AI Material Manager Web Admin - Batch Fix Task

Fix all 36 issues (P0/P1/P2/P3) discovered in code walkthrough.
Run `pnpm build` after completion to verify 0 errors.

## P0 (4 items)

P0-1: Router modules unused
- File: src/router/index.ts
- Add imports for materialRoutes and systemRoutes at top
- Expand them in defaultRoutes array
- Remove duplicate route definitions from index.ts (keep module definitions as they have more complete roles)
- Change Layout import in modules/material.ts to dynamic import

P0-2: review-workflow route points to wrong component
- File: src/router/index.ts line 40
- Change component import from review.vue to review-workflow.vue

P0-3: confirmMove not persisted to DB
- File: src/views/material/list.vue lines 455-468
- Add API call batchUpdateMaterials before success message
- Cache count before clearSelection

P0-4: handleSave NaN crash
- File: src/views/user-manage/index.vue line 378
- Change form.id type to number | null
- Fix id generation with empty list protection

## P1 (8 items)

P1-1: hasRole undefined check
- File: src/views/material/list.vue lines 366-367
- Add default value || 'employee' to userInfo.role

P1-2: Unused import in Layout
- File: src/layout/index.vue line 122
- Remove getRoleFeatures from imports

P1-3: category-manage delete null check
- File: src/views/material/category-manage.vue lines 149-155
- Add null check for deleteCategoryTarget.value?.id

P1-4: review.vue approve/reject no feedback
- File: src/views/material/review.vue lines 107-108
- Add ElMessage.info() for user feedback

P1-5: Router guard allows routes without roles
- File: src/router/index.ts lines 146-153
- Add else branch to redirect to /403 for routes without roles

P1-6: Login redirect default
- File: src/views/login/index.vue line 51
- Change default redirect from /welcome to /dashboard/index

P1-7: API error masking
- File: src/api/category.ts lines 14-17
- Return success: false in catch blocks for getCategories and getTags

P1-8: Detail route missing in main router
- File: src/router/modules/material.ts and index.ts
- Add detail route to index.ts material children

## P2 (14 items)

P2-1: Global error handler masks bugs
- File: src/main.ts lines 9-30
- Change event.preventDefault() to console.warn

P2-2: Dashboard mock data
- File: src/views/dashboard/index.vue lines 84-97
- Import from mockData.ts instead of hardcoded arrays

P2-3: is not iterable root cause
- File: Multiple
- Add ?? [] fallback for all el-table :data bindings

P2-4: rank error root cause
- File: Router definitions
- Ensure all routes have meta: {} even if empty

P2-5: list.vue skeleton screen
- File: src/views/material/list.vue
- Integrate skeleton into table with v-loading

P2-6: Multiple pages with mock data
- File: training.vue, smart-table.vue, tag-manage.vue, role/index.vue
- Import from mockData.ts with "TODO: integrate real API" comment

P2-7: upload.vue file validation
- File: src/views/material/upload.vue lines 42-52
- Add accept attribute and before-upload size check

P2-8: permission-manage hardcoded role
- File: src/views/system/permission-manage.vue line 119
- Get real user role from localStorage

P2-9: category-manage tag save
- File: src/views/material/category-manage.vue lines 172-177
- Add console.warn("TODO: integrate saveTag API")

P2-10: list.vue move message shows 0
- File: src/views/material/list.vue lines 465-467
- Cache count before clearSelection

P2-11: review.vue data mapping
- File: src/views/material/review.vue lines 81-90
- Fix field mapping for materialId and createdAt

P2-12: viewDetail unused function
- File: src/views/material/list.vue line 492
- Remove unused function

P2-13: user-manage pagination
- File: src/views/user-manage/index.vue lines 99-101
- Add el-pagination component

P2-14: category-manage edit by name
- File: src/views/material/category-manage.vue line 160
- Use categoryForm.id directly instead of find by name

## P3 (10 items)

P3-1: any type abuse
- File: Multiple API and view files
- Define proper TypeScript interfaces

P3-2: localStorage wrapper
- File: Global
- Create src/utils/auth.ts wrapper functions

P3-3: permission overlap
- File: src/utils/permission.ts and src/types/permissions.ts
- Merge into single location

P3-4: role name inconsistency
- File: src/types/permissions.ts line 13 vs permission-manage.vue line 121
- Create shared ROLE_LABELS constant

P3-5: login no password check
- File: src/api/cloud.ts lines 10-43
- Add basic frontend validation with TODO comment

P3-6: roles definition mismatch
- File: router/index.ts vs router/modules/
- Use module file roles as standard

P3-7: sync Layout import
- File: src/router/modules/material.ts line 2
- Change to dynamic import

P3-8: loadCategories on visible-change
- File: src/views/material/upload.vue line 23
- Load once in onMounted

P3-9: confirmMove message 0
- File: src/views/material/list.vue lines 465-467
- Already fixed in P2-10

P3-10: submitReview naming
- File: src/api/review.ts lines 30-58
- Unify to approve/reject naming

## Verification
Run `pnpm build` and verify 0 errors.
Deploy to CloudBase if build succeeds.
