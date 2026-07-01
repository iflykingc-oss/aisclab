/**
 * AI module - AI features
 * Re-exports from existing locations for feature-based structure
 */

// API
export * from "@/api/ai";
export { generateCopy as generateCopyChat } from "@/api/chatai";
export * from "@/api/model-config";
export { getPracticeTasks, generateCoachScenario, startPracticeSession, sendPracticeMessage, endPracticeSession, getPracticeStats } from "@/api/aiPractice";
