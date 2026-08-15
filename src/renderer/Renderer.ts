import type { RenderOptions } from "../types.ts";

export function animationEnabled(options: RenderOptions = {}): boolean {
  const value = options.animation;
  if (value === true) return true;
  if (value && typeof value === "object") return value.enabled !== false;
  return false;
}

export function animationDurationMs(options: RenderOptions = {}): number {
  const value = options.animation;
  if (value && typeof value === "object" && typeof value.durationMs === "number") {
    return value.durationMs;
  }
  return 2400;
}

export function pointSizeScale(options: RenderOptions = {}): number {
  const scale = options.pointSize ?? 1;
  return Number.isFinite(scale) && scale > 0 ? scale : 1;
}
