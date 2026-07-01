import { db } from './cloud'
import type { ApiResponse, UserPermissions, UserRole, DelegationRecord } from '../types'

export async function getCurrentUserPermission(): Promise<ApiResponse<UserPermissions>> {
  try {
    let info = {}; try { info = JSON.parse(localStorage.getItem('user-info') || '{}'); } catch { info = {}; }
    const userId = info.userId || info.username || 'unknown'
    const role = info.role || 'employee'

    // Try to get permission from DB, fallback to default
    try {
      const res = await db.collection('permissions').where({ userId }).get()
      if (res.data && res.data.length > 0) {
        const perm = res.data[0]
        return {
          success: true,
          data: {
            userId,
            role: perm.role || role,
            features: perm.features || [],
            canCustomWatermark: perm.canCustomWatermark || false,
            customWatermarkText: perm.customWatermarkText || ''
          }
        }
      }
    } catch (e) {
      // Permission collection may not exist, use default
    }

    // Default permissions by role
    const defaults: Record<string, Partial<UserPermissions>> = {
      super_admin: { features: [], canCustomWatermark: true },
      admin: { features: [], canCustomWatermark: true },
      boss: { features: [], canCustomWatermark: true },
      shop_admin: { features: [], canCustomWatermark: false },
      employee: { features: [], canCustomWatermark: false },
      staff: { features: [], canCustomWatermark: false }
    }

    const d = defaults[role] || defaults.employee
    return {
      success: true,
      data: {
        userId,
        role: role as UserRole,
        features: d.features || [],
        canCustomWatermark: d.canCustomWatermark || false
      }
    }
  } catch (e: any) {
    return { success: false, message: e.message }
  }
}

export async function getUserPermission(userId: string): Promise<ApiResponse<UserPermissions>> {
  try {
    const res = await db.collection('permissions').where({ userId }).get()
    if (res.data && res.data.length > 0) {
      const perm = res.data[0]
      return {
        success: true,
        data: {
          userId,
          role: perm.role,
          features: perm.features || [],
          canCustomWatermark: perm.canCustomWatermark || false
        }
      }
    }
    return {
      success: true,
      data: { userId, role: 'employee' as UserRole, features: [], canCustomWatermark: false }
    }
  } catch (e: any) {
    return { success: false, message: e.message }
  }
}

export async function assignPermission(toRole: UserRole, features: string[]): Promise<ApiResponse> {
  try {
    await db.collection('role_permissions').add({
      role: toRole,
      features,
      updatedAt: new Date().toISOString()
    })
    return { success: true }
  } catch (e: any) {
    return { success: false, message: e.message }
  }
}

export async function grantPermission(userId: string, feature: string): Promise<ApiResponse> {
  try {
    const res = await db.collection('permissions').where({ userId }).get()
    if (res.data && res.data.length > 0) {
      const existing = res.data[0]
      const features = [...(existing.features || []), feature]
      await db.collection('permissions').doc(existing._id).update({ features })
    } else {
      await db.collection('permissions').add({ userId, features: [feature], createdAt: new Date().toISOString() })
    }
    return { success: true }
  } catch (e: any) {
    return { success: false, message: e.message }
  }
}

export async function revokePermission(userId: string, feature: string): Promise<ApiResponse> {
  try {
    const res = await db.collection('permissions').where({ userId }).get()
    if (res.data && res.data.length > 0) {
      const existing = res.data[0]
      const features = (existing.features || []).filter((f: string) => f !== feature)
      await db.collection('permissions').doc(existing._id).update({ features })
    }
    return { success: true }
  } catch (e: any) {
    return { success: false, message: e.message }
  }
}

export async function getDelegationChain(): Promise<ApiResponse<DelegationRecord[]>> {
  try {
    const res = await db.collection('delegations').orderBy('delegatedAt', 'desc').get()
    const items: DelegationRecord[] = (res.data || []).map((doc: any) => ({
      id: doc._id || '',
      fromRole: doc.fromRole || 'admin',
      toRole: doc.toRole || 'employee',
      feature: doc.feature || '',
      delegatedBy: doc.delegatedBy || '',
      delegatedAt: doc.delegatedAt || '',
      status: doc.status || 'active'
    }))
    return { success: true, data: items }
  } catch (e: any) {
    return { success: false, message: e.message, data: [] }
  }
}
