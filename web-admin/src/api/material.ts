import { db } from './cloud'
import type { ApiResponse, Material, MaterialFormData, MaterialQueryParams, PageResponse } from '../types'

// Helper: convert CloudBase doc to Material
function docToMaterial(doc: any): Material {
  return {
    id: doc._id || '',
    name: doc.name || '',
    description: doc.description || '',
    type: doc.type || 'image',
    category: doc.category || '',
    tags: doc.tags || [],
    thumbnail: doc.thumbnail || '',
    fileUrl: doc.fileUrl || '',
    status: doc.status || 'draft',
    createdBy: doc.createdBy || '',
    createdAt: doc.createdAt || '',
    reviewedAt: doc.reviewedAt || '',
    reviewedBy: doc.reviewedBy || '',
    reviewComment: doc.reviewComment || '',
    aiGenerated: doc.aiGenerated || false,
    watermarkText: doc.watermarkText || '',
    generatedAt: doc.generatedAt || ''
  }
}

export async function getMaterials(params?: MaterialQueryParams): Promise<ApiResponse<PageResponse<Material>>> {
  try {
    let collection = db.collection('materials')
    const query: any = {}

    if (params?.keyword) {
      query.name = new RegExp(params.keyword, 'i')
    }
    if (params?.category) {
      query.category = params.category
    }
    if (params?.status) {
      query.status = params.status
    }
    if (params?.type) {
      query.type = params.type
    }

    const page = params?.page || 1
    const pageSize = params?.pageSize || 10

    const totalRes = await collection.where(query).count()
    const total = totalRes.total || 0

    const res = await collection
      .where(query)
      .orderBy('createdAt', 'desc')
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .get()

    const items = (res.data || []).map(docToMaterial)

    return { success: true, data: { items, total, page, pageSize } }
  } catch (e: any) {
    console.error('获取素材失败:', e)
    return { success: false, message: e.message, data: { items: [], total: 0, page: 1, pageSize: 10 } }
  }
}

export async function getMaterial(id: string): Promise<ApiResponse<Material>> {
  try {
    const res = await db.collection('materials').doc(id).get()
    if (res.data) {
      return { success: true, data: docToMaterial(res.data) }
    }
    return { success: false, message: '素材不存在' }
  } catch (e: any) {
    return { success: false, message: e.message }
  }
}

export async function createMaterial(data: MaterialFormData): Promise<ApiResponse<Material>> {
  try {
    let userInfo = {}; try { userInfo = JSON.parse(localStorage.getItem('user-info') || '{}'); } catch { userInfo = {}; }
    const doc = {
      name: data.name,
      description: data.description || '',
      type: data.type,
      category: data.category,
      tags: data.tags || [],
      status: 'pending' as const,
      createdBy: userInfo.username || 'unknown',
      createdAt: new Date().toISOString(),
      aiGenerated: data.aiGenerated || false
    }
    const res = await db.collection('materials').add(doc)
    return { success: true, data: { id: res.id, ...doc } as Material }
  } catch (e: any) {
    return { success: false, message: e.message }
  }
}

export async function updateMaterial(id: string, data: Partial<MaterialFormData>): Promise<ApiResponse> {
  try {
    await db.collection('materials').doc(id).update(data)
    return { success: true }
  } catch (e: any) {
    return { success: false, message: e.message }
  }
}

export async function deleteMaterial(id: string): Promise<ApiResponse> {
  try {
    await db.collection('materials').doc(id).remove()
    return { success: true }
  } catch (e: any) {
    return { success: false, message: e.message }
  }
}

export async function batchUpdateMaterials(ids: string[], changes: Partial<MaterialFormData>): Promise<ApiResponse> {
  try {
    for (const id of ids) {
      await db.collection('materials').doc(id).update(changes)
    }
    return { success: true }
  } catch (e: any) {
    return { success: false, message: e.message }
  }
}

export const getMaterialList = getMaterials;