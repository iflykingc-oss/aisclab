export type UserRole = 'super_admin' | 'admin' | 'boss' | 'shop_admin' | 'employee' | 'staff'
export type ReviewStatus = 'pending' | 'approved' | 'rejected' | 'draft'
export type FeatureKey = string

export interface ApiResponse<T = any> {
  success: boolean
  data?: T
  message?: string
  code?: number
}

export interface PageResponse<T> {
  items: T[]
  total: number
  page: number
  pageSize: number
}

export interface Category {
  id: string
  name: string
  description?: string
  parentId?: string
  sort: number
  status?: number
  createdAt: string
}

export interface CategoryFormData {
  name: string
  description?: string
  parentId?: string
  sort?: number
  code?: string
  status?: number
  id?: string
}

export interface Tag {
  id: string
  name: string
  color?: string
  count?: number
  createdAt?: string
}

export interface Material {
  id: string
  name: string
  description?: string
  type: 'image' | 'text' | 'video' | 'layout'
  category: string
  tags: string[]
  thumbnail?: string
  fileUrl?: string
  status: ReviewStatus
  createdBy: string
  createdAt: string
  reviewedAt?: string
  reviewedBy?: string
  reviewComment?: string
  aiGenerated?: boolean
  watermarkText?: string
  generatedAt?: string
}

export interface MaterialFormData {
  name: string
  description?: string
  type: string
  category: string
  tags?: string[]
  fileUrl?: string
  aiGenerated?: boolean
}

export interface MaterialQueryParams {
  keyword?: string
  category?: string
  status?: string
  type?: string
  page?: number
  pageSize?: number
}

export interface PosterMetadata {
  title: string
  subtitle?: string
  product: string
  price?: string
  templateId: number
  aiGenerated: boolean
  watermarkText: string
  generatedAt: string
  createdBy: string
}

export interface QuotationItem {
  name: string
  price: number
  quantity: number
}

export interface Quotation {
  id: string
  customer: string
  date: string
  products: QuotationItem[]
  total: number
  note?: string
  createdBy: string
  createdAt: string
}

export interface ReviewRecord {
  id: string
  materialId: string
  materialName: string
  reviewerId: string
  reviewerName: string
  status: 'approved' | 'rejected'
  comment?: string
  reviewedAt: string
}

export interface ReviewAction {
  materialId: string
  action: 'approve' | 'reject'
  comment?: string
}

export interface FeaturePermission {
  feature: string
  canAccess: boolean
  canDelegate: boolean
  delegatedBy?: string
}

export interface UserPermissions {
  userId: string
  role: UserRole
  features: FeaturePermission[]
  canCustomWatermark: boolean
  customWatermarkText?: string
}

export interface DelegationRecord {
  id: string
  fromRole: UserRole
  toRole: UserRole
  feature: string
  delegatedBy: string
  delegatedAt: string
  status: 'active' | 'revoked'
}
