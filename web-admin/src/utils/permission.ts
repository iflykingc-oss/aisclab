import type { UserRole, FeaturePermission } from '../types'

const ROLE_LEVEL: Record<UserRole, number> = {
  super_admin: 3, admin: 2, boss: 2, shop_admin: 2, employee: 1, staff: 1
}

const DELEGATION_MAP: Record<string, UserRole[]> = {
  super_admin: ['admin', 'boss', 'shop_admin', 'employee', 'staff'],
  admin: ['employee', 'staff'], boss: ['employee', 'staff'],
  shop_admin: ['employee', 'staff'], employee: [], staff: []
}

const DEFAULT_FEATURES: Record<UserRole, string[]> = {
  super_admin: ['*'],
  admin: ['material:read', 'material:write', 'material:review', 'material:delete', 'ai:generate', 'ai:custom_watermark', 'user:manage', 'kanban:view', 'quota:manage'],
  boss: ['material:read', 'material:write', 'material:review', 'ai:generate', 'ai:custom_watermark', 'kanban:view', 'quota:view'],
  shop_admin: ['material:read', 'material:write', 'material:review', 'ai:generate', 'ai:custom_watermark', 'kanban:view', 'quota:view'],
  employee: ['material:read', 'material:write', 'ai:generate', 'kanban:view'],
  staff: ['material:read', 'material:write', 'kanban:view']
}

export function hasRole(userRole: UserRole, targetRole: UserRole): boolean {
  return ROLE_LEVEL[userRole] >= ROLE_LEVEL[targetRole]
}

export function canDelegate(fromRole: UserRole, toRole: UserRole): boolean {
  return DELEGATION_MAP[fromRole]?.includes(toRole) || false
}

export function hasFeature(userRole: UserRole, feature: string): boolean {
  if (ROLE_LEVEL[userRole] >= 3) return true
  return DEFAULT_FEATURES[userRole]?.includes(feature) || DEFAULT_FEATURES[userRole]?.includes('*') || false
}

export function hasFeatureAccess(userRole: UserRole, feature: string): boolean {
  return hasFeature(userRole, feature)
}

export function canCustomizeWatermark(userRole: UserRole): boolean {
  return hasFeature(userRole, 'ai:custom_watermark')
}

export function getUserFeatures(userRole: UserRole): string[] {
  if (ROLE_LEVEL[userRole] >= 3) return ['*']
  return DEFAULT_FEATURES[userRole] || []
}

export function getAllFeatures(): string[] {
  return ['material:read', 'material:write', 'material:review', 'material:delete', 'ai:generate', 'ai:custom_watermark', 'user:manage', 'kanban:view', 'quota:manage', 'quota:view']
}

export function canAssignFeature(fromRole: UserRole, feature: string, toRole: UserRole): boolean {
  if (!canDelegate(fromRole, toRole)) return false
  if (feature === 'ai:custom_watermark') return hasFeature(fromRole, 'ai:custom_watermark')
  return hasFeature(fromRole, feature) || hasFeature(fromRole, '*')
}

export function filterNoPermissionTree(routes: any[], userRole: UserRole): any[] {
  return routes.filter(route => {
    const meta = route.meta || {}
    if (!meta.roles) return true
    return meta.roles.includes(userRole) || userRole === 'super_admin'
  }).map(route => {
    if (route.children) return { ...route, children: filterNoPermissionTree(route.children, userRole) }
    return route
  })
}

export function filterRoutesByRole(routes: any[], userRole: UserRole): any[] {
  return filterNoPermissionTree(routes, userRole)
}
