export type { UserRole, FeaturePermission, ReviewStatus } from './index'

export type FeatureKey = string

export interface ApiResponse<T = any> {
  success: boolean
  data?: T
  message?: string
}

export function formatRoleName(role: string): string {
  const map: Record<string, string> = {
    super_admin: '超级管理员', admin: '管理员', boss: '店长',
    shop_admin: '门店管理员', employee: '店员', staff: '普通员工'
  }
  return map[role] || '未知角色'
}

export function getRoleFeatures(role: string): string[] {
  const defaults: Record<string, string[]> = {
    super_admin: ['*'], admin: ['material:*', 'ai:*'], boss: ['material:read', 'material:write'],
    shop_admin: ['material:read'], employee: ['material:read'], staff: ['material:read']
  }
  return defaults[role] || []
}
