/**
 * Type-safe el-tag type converter
 * Converts arbitrary string to valid Element Plus Tag type
 */
export type TagType = "primary" | "success" | "warning" | "danger" | "info"

const VALID_TAG_TYPES: TagType[] = ["primary", "success", "warning", "danger", "info"]

export function safeTagType(type: string | undefined | null): TagType {
  return VALID_TAG_TYPES.includes(type as TagType) ? (type as TagType) : "info"
}
