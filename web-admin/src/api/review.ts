import { db } from './cloud'
import type { ApiResponse, ReviewRecord, ReviewAction, PageResponse } from '../types'

export async function getPendingReviews(): Promise<ApiResponse<PageResponse<ReviewRecord>>> {
  try {
    // Query materials with pending status
    const materialsRes = await db.collection('materials')
      .where({ status: 'pending' })
      .orderBy('createdAt', 'asc')
      .get()

    const items: ReviewRecord[] = (materialsRes.data || []).map((doc: any) => ({
      id: doc._id || '',
      materialId: doc._id || '',
      materialName: doc.name || '',
      reviewerId: '',
      reviewerName: '',
      status: 'approved' as const,
      comment: '',
      reviewedAt: doc.createdAt || ''
    }))

    return { success: true, data: { items, total: items.length, page: 1, pageSize: items.length } }
  } catch (e: any) {
    console.error('获取待审核列表失败:', e)
    return { success: false, message: e.message, data: { items: [], total: 0, page: 1, pageSize: 10 } }
  }
}

export async function submitReview(action: ReviewAction): Promise<ApiResponse> {
  try {
    let userInfo = {}; try { userInfo = JSON.parse(localStorage.getItem('user-info') || '{}'); } catch { userInfo = {}; }
    const reviewDoc = {
      materialId: action.materialId,
      reviewerId: userInfo.userId || '',
      reviewerName: userInfo.name || userInfo.username || 'unknown',
      action: action.action,
      comment: action.comment || '',
      createdAt: new Date().toISOString()
    }

    // Add review record
    await db.collection('reviews').add(reviewDoc)

    // Update material status
    const newStatus = action.action === 'approve' ? 'approved' : 'rejected'
    await db.collection('materials').doc(action.materialId).update({
      status: newStatus,
      reviewedAt: new Date().toISOString(),
      reviewedBy: userInfo.userId || '',
      reviewComment: action.comment || ''
    })

    return { success: true }
  } catch (e: any) {
    return { success: false, message: e.message }
  }
}

export async function getReviewHistory(): Promise<ApiResponse<PageResponse<ReviewRecord>>> {
  try {
    const res = await db.collection('reviews')
      .orderBy('createdAt', 'desc')
      .limit(100)
      .get()

    const items: ReviewRecord[] = (res.data || []).map((doc: any) => ({
      id: doc._id || '',
      materialId: doc.materialId || '',
      materialName: doc.materialName || '',
      reviewerId: doc.reviewerId || '',
      reviewerName: doc.reviewerName || '',
      status: doc.action === 'approve' ? 'approved' : 'rejected',
      comment: doc.comment || '',
      reviewedAt: doc.createdAt || ''
    }))

    return { success: true, data: { items, total: items.length, page: 1, pageSize: items.length } }
  } catch (e: any) {
    console.error('获取审核历史失败:', e)
    return { success: false, message: e.message, data: { items: [], total: 0, page: 1, pageSize: 10 } }
  }
}
