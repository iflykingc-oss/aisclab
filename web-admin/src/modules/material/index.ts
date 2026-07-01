/**
 * Material module - Material management
 * Re-exports from existing locations for feature-based structure
 */

// API
export * from "@/api/material";
export { getCategoryList as getCategoryListFull } from "@/api/category";
export * from "@/api/tag";
export * from "@/api/upload";
export * from "@/api/templates";
export * from "@/api/poster";
export * from "@/api/review";
export * from "@/api/batchCampaign";
export * from "@/api/crossStoreShare";
export { getMarketList, likeItem, collectItem } from "@/api/shareMarket";
export * from "@/api/market";
export * from "@/api/compliance";
export * from "@/api/photoRecognition";
export * from "@/api/ai-copywriting";
