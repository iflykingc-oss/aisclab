export interface Material {
  _id: string;
  name: string;
  description?: string;
  type?: string;
  category?: string;
  price: number;
  tags: string[];
  custom_fields: { key: string; value: string }[];
  image_url: string;
  fileUrl?: string;
  aiGenerated?: boolean;
  watermarkText?: string;
  status: "pending" | "active" | "archived" | "deleted";
  createdBy?: string;
  createdAt: number;
  updatedAt: number;
  deletedAt?: number;
  reviewComment?: string;
  reviewedAt?: number;
  reviewedBy?: string;
  reviewerName?: string;
}

export interface MaterialVersion {
  _id: string;
  materialId: string;
  version: number;
  snapshot: Partial<Material>;
  changes: Record<string, { old: unknown; new: unknown }>;
  createdBy: string;
  createdByName?: string;
  createdAt: number;
  comment?: string;
}

export interface MaterialFavorite {
  _id: string;
  userId: string;
  materialId: string;
  folderId?: string;
  createdAt: number;
}

export interface FavoriteFolder {
  _id: string;
  userId: string;
  name: string;
  description?: string;
  color?: string;
  createdAt: number;
  updatedAt: number;
}

export interface MaterialOperationLog {
  _id: string;
  materialId: string;
  materialName?: string;
  action: "upload" | "edit" | "delete" | "restore" | "share" | "review" | "batch_op" | "favorite" | "version_rollback";
  detail?: string;
  operatorId: string;
  operatorName?: string;
  createdAt: number;
  ip?: string;
}

export interface BatchOperationParams {
  ids: string[];
  action: string;
  data?: Record<string, unknown>;
  operatorId: string;
  operatorName?: string;
}
