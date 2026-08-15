import type { ColorSource, PointDocument, PointMeta, PointMetaLayout, PresetName } from "../types.ts";
import { isVisualSceneInput, toVisualScene } from "./VisualScene.ts";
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
  if (!isVisualSceneInput(value)) {
    throw new Error("Invalid Point JSON: expected version 1.0 with canvas, seed, and points[]");
  }
  const scene = toVisualScene(value);
  validatePointDocument(scene);
  return scene;
}

export function resolveRenderPreset(preset: PresetName | undefined, meta: PointMeta | undefined): PresetName {
  if (preset) return preset;
  if (meta?.layout === "bead") return "bead";
  return "default";
}
