import type { ApiResponse, Category, CategoryFormData } from '../types'

export interface Tag {
  id?: string
  name: string
  color?: string
}

export async function getCategories(): Promise<ApiResponse<Category[]>> {
  try {
    const { callFunction } = await import('./cloud')
    const res = await callFunction('material-service', { action: 'getCategories' })
    return { success: true, data: res.data || [] }
  } catch (e) {
    console.error('获取分类失败:', e)
    return { success: false, message: '加载分类失败', data: [] }
  }
}

export async function getTags(): Promise<ApiResponse<Tag[]>> {
  try {
    const { callFunction } = await import('./cloud')
    const res = await callFunction('material-service', { action: 'getTags' })
    return { success: true, data: res.data || [] }
  } catch (e) {
    console.error('获取标签失败:', e)
    return { success: false, message: '加载标签失败', data: [] }
  }
}

export async function createCategory(data: CategoryFormData): Promise<ApiResponse<Category>> {
  try {
    const { callFunction } = await import('./cloud')
    const res = await callFunction('material-service', { action: 'createCategory', data })
    return { success: true, data: res.data }
  } catch (e: any) {
    return { success: false, message: e.message }
  }
}

export async function updateCategory(id: string, data: Partial<CategoryFormData>): Promise<ApiResponse> {
  try {
    const { callFunction } = await import('./cloud')
    await callFunction('material-service', { action: 'updateCategory', id, data })
    return { success: true }
  } catch (e: any) {
    return { success: false, message: e.message }
  }
}

export async function deleteCategory(id: string): Promise<ApiResponse> {
  try {
    const { callFunction } = await import('./cloud')
    await callFunction('material-service', { action: 'deleteCategory', id })
    return { success: true }
  } catch (e: any) {
    return { success: false, message: e.message }
  }
}

export const getCategoryList = getCategories;