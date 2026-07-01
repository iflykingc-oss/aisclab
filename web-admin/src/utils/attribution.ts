/**
 * Attribution model utilities for multi-touch attribution analysis
 */

export interface TouchPoint {
  channel: string;
  timestamp: number;
  contentId: string;
}

export type AttributionType = "first_touch" | "last_touch" | "linear" | "time_decay" | "position_based";

/** First touch: 100% credit to the first touchpoint */
export function firstTouch(touches: TouchPoint[]): Map<string, number> {
  const weights = new Map<string, number>();
  if (touches.length === 0) return weights;
  const sorted = [...touches].sort((a, b) => a.timestamp - b.timestamp);
  weights.set(sorted[0].channel, 1);
  return weights;
}

/** Last touch: 100% credit to the last touchpoint */
export function lastTouch(touches: TouchPoint[]): Map<string, number> {
  const weights = new Map<string, number>();
  if (touches.length === 0) return weights;
  const sorted = [...touches].sort((a, b) => a.timestamp - b.timestamp);
  weights.set(sorted[sorted.length - 1].channel, 1);
  return weights;
}

/** Linear: equal credit to all touchpoints */
export function linear(touches: TouchPoint[]): Map<string, number> {
  const weights = new Map<string, number>();
  if (touches.length === 0) return weights;
  const share = 1 / touches.length;
  for (const t of touches) {
    weights.set(t.channel, (weights.get(t.channel) || 0) + share);
  }
  return weights;
}

/** Time decay: more credit to recent touchpoints (half-life = 7 days) */
export function timeDecay(touches: TouchPoint[], halfLifeDays: number = 7): Map<string, number> {
  const weights = new Map<string, number>();
  if (touches.length === 0) return weights;
  const sorted = [...touches].sort((a, b) => a.timestamp - b.timestamp);
  const lastTs = sorted[sorted.length - 1].timestamp;
  const halfLifeMs = halfLifeDays * 86400000;
  let total = 0;
  const decayed: Array<{ channel: string; weight: number }> = [];
  for (const t of sorted) {
    const diff = lastTs - t.timestamp;
    const w = Math.pow(0.5, diff / halfLifeMs);
    decayed.push({ channel: t.channel, weight: w });
    total += w;
  }
  for (const d of decayed) {
    weights.set(d.channel, (weights.get(d.channel) || 0) + d.weight / total);
  }
  return weights;
}

/** Position-based (U-shaped): 40% first, 40% last, 20% middle evenly */
export function positionBased(touches: TouchPoint[]): Map<string, number> {
  const weights = new Map<string, number>();
  if (touches.length === 0) return weights;
  if (touches.length === 1) {
    weights.set(touches[0].channel, 1);
    return weights;
  }
  if (touches.length === 2) {
    weights.set(touches[0].channel, 0.5);
    weights.set(touches[1].channel, 0.5);
    return weights;
  }
  const sorted = [...touches].sort((a, b) => a.timestamp - b.timestamp);
  weights.set(sorted[0].channel, (weights.get(sorted[0].channel) || 0) + 0.4);
  weights.set(sorted[sorted.length - 1].channel, (weights.get(sorted[sorted.length - 1].channel) || 0) + 0.4);
  const middleCount = sorted.length - 2;
  const middleShare = 0.2 / middleCount;
  for (let i = 1; i < sorted.length - 1; i++) {
    weights.set(sorted[i].channel, (weights.get(sorted[i].channel) || 0) + middleShare);
  }
  return weights;
}

/** Apply any attribution model */
export function applyAttribution(
  type: AttributionType,
  touches: TouchPoint[]
): Map<string, number> {
  switch (type) {
    case "first_touch": return firstTouch(touches);
    case "last_touch": return lastTouch(touches);
    case "linear": return linear(touches);
    case "time_decay": return timeDecay(touches);
    case "position_based": return positionBased(touches);
    default: return linear(touches);
  }
}

/** Calculate ROI */
export function calculateROI(revenue: number, cost: number): number {
  if (cost === 0) return 0;
  return Math.round(((revenue - cost) / cost) * 10000) / 100;
}

export const ATTRIBUTION_MODEL_LABELS: Record<AttributionType, string> = {
  first_touch: "首次触点归因",
  last_touch: "末次触点归因",
  linear: "线性归因",
  time_decay: "时间衰减归因",
  position_based: "位置归因"
};
