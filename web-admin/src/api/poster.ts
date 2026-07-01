import { callFunction } from "@/utils/cloudbase";

export interface PosterItem {
  id: string;
  title: string;
  imageUrl: string;
  status: string;
  createTime: string;
  aiGenerated?: boolean;
  watermarkText?: string;
}

export interface PosterListParams {
  page?: number;
  pageSize?: number;
  status?: string;
}

export interface PosterMetadata {
  aiGenerated: boolean;
  watermarkText: string;
  watermarkEnabled: boolean;
  generatedAt: string;
  generator: string;
}

export async function getPosterList(params: PosterListParams) {
  return callFunction("product-service", {
    action: "getPosterList",
    data: params
  });
}

export async function generatePoster(data: {
  templateId: string;
  text: string;
  metadata?: PosterMetadata;
}) {
  return callFunction("ai-service", {
    action: "generatePoster",
    data
  });
}

export async function exportPosters(ids: string[]) {
  return callFunction("product-service", {
    action: "exportPosters",
    data: { ids }
  });
}