/**
 * api/index.js — API 统一入口
 *
 * 集中导出所有 API 子模块，页面层可通过以下方式引用：
 *   import { auth, material, product, ai, upload, quota } from '@/api'
 *   import { login } from '@/api/auth'
 */

export * as auth from './auth.js'
export * as material from './material.js'
export * as product from './product.js'
export * as ai from './ai.js'
export * as upload from './upload.js'
export * as quota from './quota.js'
export * as knowledge from './knowledge.js'

export default {
  auth: () => import('./auth.js'),
  material: () => import('./material.js'),
  product: () => import('./product.js'),
  ai: () => import('./ai.js'),
  upload: () => import('./upload.js'),
  quota: () => import('./quota.js'),
  knowledge: () => import('./knowledge.js'),
}
