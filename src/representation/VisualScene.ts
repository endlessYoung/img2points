import type { ColorSource, PointMetaLayout } from "../core/types/primitive.ts";
import { assignPointIds, liftPoint, type Point, type PointDraft } from "./Point.ts";

export interface PointCanvas {
  width: number;
  height: number;
  background?: string;
}

export interface PointMeta {
  layout: PointMetaLayout;
  colorSource: ColorSource;
  generator: string;
}

/**
 * Visual Scene IR. The stable document between sampler and any renderer
 * (SVG, Canvas, Particle). Sampler writes this; renderers only read it.
 */
export interface VisualScene {
  version: "1.0";
  canvas: PointCanvas;
  seed: number;
  points: Point[];
  meta?: PointMeta;
}

/** @deprecated Use VisualScene. Kept as an alias for existing imports. */
export type PointDocument = VisualScene;

export function isVisualSceneInput(value: unknown): value is {
  version: "1.0";
  canvas: PointCanvas;
  seed: number;
  points: unknown[];
  meta?: PointMeta;
} {
  if (!value || typeof value !== "object") return false;
  const doc = value as Partial<VisualScene>;
  return (
    doc.version === "1.0" &&
    Boolean(doc.canvas) &&
    typeof doc.canvas?.width === "number" &&
    typeof doc.canvas?.height === "number" &&
    typeof doc.seed === "number" &&
    Array.isArray(doc.points)
  );
}

export function createVisualScene(input: {
  canvas: PointCanvas;
  seed: number;
  points: PointDraft[];
  meta?: PointMeta;
}): VisualScene {
  const scene: VisualScene = {
    version: "1.0",
    canvas: input.canvas,
    seed: input.seed,
    points: assignPointIds(input.points),
  };
  if (input.meta) scene.meta = input.meta;
  return scene;
}

/** Normalize any accepted point document (legacy or IR) into Visual Scene IR. */
export function toVisualScene(raw: unknown): VisualScene {
  if (!isVisualSceneInput(raw)) {
    throw new Error("Invalid Point JSON: expected version 1.0 with canvas, seed, and points[]");
  }
  const scene: VisualScene = {
    version: "1.0",
    canvas: raw.canvas,
    seed: raw.seed,
    points: raw.points.map((point, index) => liftPoint(point, index)),
  };
  if (raw.meta) scene.meta = raw.meta;
  return scene;
}
