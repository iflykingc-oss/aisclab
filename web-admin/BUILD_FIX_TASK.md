# Build Fix Task

## Problem
`pnpm build` fails with UNRESOLVED_IMPORT errors:
1. `src/router/index.ts` cannot resolve `'../views/system/login.vue'`
2. `src/router/index.ts` cannot resolve `'../views/permission/manage.vue'`

## Root Cause
The `src/router/index.ts` file I wrote uses relative paths that don't resolve correctly from the router directory, OR the paths use `@/` alias but vite config doesn't resolve them properly in this context.

## Task
1. Read the current `src/router/index.ts` file
2. Check which paths exist in `src/views/` directory
3. Fix ALL import paths to use the correct format that works with the project's vite config
4. Ensure all referenced `.vue` files actually exist
5. Run `pnpm build` to verify 0 errors
6. If build succeeds, deploy with `cloudbase hosting:deploy dist/ -e cloudbase-8gq37b77786d5313`

## Standards
- Use `@/` alias consistently (project uses this)
- Verify each path resolves to an actual file
- Build must pass with 0 errors
- Deploy after successful build
