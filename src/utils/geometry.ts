import type { BBox } from "../types.ts";

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function clamp01(value: number): number {
  return clamp(value, 0, 1);
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function bboxArea(bbox: BBox): number {
  return Math.max(0, bbox[2]) * Math.max(0, bbox[3]);
}

export function bboxCenter(bbox: BBox): [number, number] {
  return [bbox[0] + bbox[2] / 2, bbox[1] + bbox[3] / 2];
}

export function pointInRect(x: number, y: number, bbox: BBox): boolean {
  return (
    x >= bbox[0] &&
    y >= bbox[1] &&
    x <= bbox[0] + bbox[2] &&
    y <= bbox[1] + bbox[3]
  );
}

export function pointInEllipse(x: number, y: number, bbox: BBox): boolean {
  const [cx, cy] = bboxCenter(bbox);
  const rx = bbox[2] / 2;
  const ry = bbox[3] / 2;
  if (rx <= 0 || ry <= 0) return false;
  const nx = (x - cx) / rx;
  const ny = (y - cy) / ry;
  return nx * nx + ny * ny <= 1;
}

export function applyComposition(
  x: number,
  y: number,
  center: [number, number],
  scale: number,
): [number, number] {
  return [center[0] + (x - center[0]) * scale, center[1] + (y - center[1]) * scale];
}

export function compositionIsActive(composition?: {
  center?: [number, number];
  scale?: number;
}): boolean {
  if (!composition) return false;
  const [cx, cy] = composition.center ?? [0.5, 0.5];
  const scale = composition.scale ?? 1;
  return Math.abs(cx - 0.5) > 1e-9 || Math.abs(cy - 0.5) > 1e-9 || Math.abs(scale - 1) > 1e-9;
}

export function roundTo(value: number, digits = 4): number {
  const f = 10 ** digits;
  return Math.round(value * f) / f;
}
