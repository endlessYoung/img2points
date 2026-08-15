import type { ColorSource, PointDocument, PointMeta, PointMetaLayout, PresetName } from "./types.ts";
import { validatePointDocument } from "./point-validator.ts";

export const GENERATOR_ID = "img2points@1.x";

export function createPointMeta(layout: PointMetaLayout, colorSource: ColorSource): PointMeta {
  return {
    layout,
    colorSource,
    generator: GENERATOR_ID,
  };
}

export function parsePointDocument(text: string): PointDocument {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new Error("Invalid Point JSON: file is not valid JSON");
  }
  if (!isPointDocument(value)) {
    throw new Error("Invalid Point JSON: expected version 1.0 with canvas, seed, and points[]");
  }
  validatePointDocument(value);
  return value;
}

function isPointDocument(value: unknown): value is PointDocument {
  if (!value || typeof value !== "object") return false;
  const doc = value as Partial<PointDocument>;
  return (
    doc.version === "1.0" &&
    Boolean(doc.canvas) &&
    typeof doc.canvas?.width === "number" &&
    typeof doc.canvas?.height === "number" &&
    typeof doc.seed === "number" &&
    Array.isArray(doc.points)
  );
}

export function resolveRenderPreset(preset: PresetName | undefined, meta: PointMeta | undefined): PresetName {
  if (preset) return preset;
  if (meta?.layout === "bead") return "bead";
  return "default";
}
