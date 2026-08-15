import type { HexColor, PointShape } from "../core/types/primitive.ts";

export const VISUAL_SEMANTICS = ["face", "eye", "hair", "background", "object"] as const;
export type VisualSemantic = (typeof VISUAL_SEMANTICS)[number];

/**
 * Renderer-agnostic appearance. SVG, Canvas, and Particle renderers all read
 * this object. None of these fields are SVG- or DOM-specific.
 */
export interface PointStyle {
  shape: PointShape;
  /** Degrees clockwise. */
  rotation: number;
  /** 0 = far, 1 = near. Renderers may derive size, lighting, and z-order. */
  depth: number;
  highlight?: boolean;
  shadow?: boolean;
}

/**
 * Visual Point IR. A point is a visual sample with semantics, not a renderer primitive.
 */
export interface Point {
  id: string;
  /** Normalized 0–1. Independent of canvas pixel size. */
  x: number;
  /** Normalized 0–1. Independent of canvas pixel size. */
  y: number;
  color: HexColor;
  /** Normalized diameter relative to min(canvas width, height). */
  size: number;
  opacity: number;
  /** Semantic layer, typically region type. Renderers ignore this. */
  layer?: string;
  /** Visual object class, e.g. face / eye / hair / background / object. */
  semantic?: string;
  /** Spatial region id. */
  region?: string;
  /** Visual importance 0–1. Sampling may use this for density. */
  importance?: number;
  style: PointStyle;
  /** Opaque extras for tools. Renderers ignore this. */
  metadata?: Record<string, unknown>;
}

export type PointDraft = Omit<Point, "id"> & { id?: string };

export interface CreatePointInput {
  id?: string;
  x: number;
  y: number;
  color: HexColor;
  size: number;
  opacity: number;
  layer?: string;
  semantic?: string;
  region?: string;
  importance?: number;
  style?: Partial<PointStyle>;
  metadata?: Record<string, unknown>;
}

export function inferVisualSemantic(regionId: string, regionType?: string): VisualSemantic {
  const key = regionId.toLowerCase();
  if (regionType === "background" || key === "background" || key === "bg" || key.startsWith("bg-")) {
    return "background";
  }
  if (key.includes("eye") || key.includes("pupil")) return "eye";
  if (key.includes("hair")) return "hair";
  if (
    key.includes("face") ||
    key.includes("head") ||
    key.includes("nose") ||
    key.includes("lip") ||
    key.includes("mouth") ||
    key.includes("muzzle") ||
    key.includes("forehead") ||
    key.includes("brow") ||
    key.includes("skin")
  ) {
    return "face";
  }
  return "object";
}

export function createPoint(input: CreatePointInput): Point {
  const style: PointStyle = {
    shape: input.style?.shape ?? "circle",
    rotation: input.style?.rotation ?? 0,
    depth: input.style?.depth ?? 0.5,
  };
  if (input.style?.highlight !== undefined) style.highlight = input.style.highlight;
  if (input.style?.shadow !== undefined) style.shadow = input.style.shadow;

  const point: Point = {
    id: input.id ?? "",
    x: input.x,
    y: input.y,
    color: input.color,
    size: input.size,
    opacity: input.opacity,
  };
  if (input.layer) point.layer = input.layer;
  if (input.semantic) point.semantic = input.semantic;
  if (input.region) point.region = input.region;
  if (input.importance != null) point.importance = input.importance;
  point.style = style;
  if (input.metadata) point.metadata = input.metadata;
  return point;
}

export function assignPointIds(points: PointDraft[]): Point[] {
  return points.map((point, index) => ({
    ...point,
    id: point.id && point.id.length > 0 ? point.id : `p${index}`,
  }));
}

export function visualDepth(point: Point): number {
  return point.style.depth;
}

export function visualShape(point: Point): PointShape {
  return point.style.shape;
}

export function visualRotation(point: Point): number {
  return point.style.rotation;
}

export function visualHighlight(point: Point): boolean | undefined {
  return point.style.highlight;
}

export function visualShadow(point: Point): boolean | undefined {
  return point.style.shadow;
}

function asFiniteNumber(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

/**
 * Lift a legacy flat point or an already-canonical IR point into Visual Point IR.
 */
export function liftPoint(raw: unknown, index: number): Point {
  if (!raw || typeof raw !== "object") {
    throw new Error(`Invalid Point JSON: points[${index}] is missing`);
  }
  const source = raw as Record<string, unknown>;
  const styleRaw =
    source.style && typeof source.style === "object" && !Array.isArray(source.style)
      ? (source.style as Record<string, unknown>)
      : {};
  const highlight = styleRaw.highlight ?? source.highlight;
  const shadow = styleRaw.shadow ?? source.shadow;
  const importance =
    source.importance != null
      ? asFiniteNumber(source.importance, Number.NaN)
      : source.weight != null
        ? asFiniteNumber(source.weight, Number.NaN)
        : undefined;

  return createPoint({
    id: typeof source.id === "string" && source.id.length > 0 ? source.id : `p${index}`,
    x: asFiniteNumber(source.x, Number.NaN),
    y: asFiniteNumber(source.y, Number.NaN),
    color: typeof source.color === "string" ? source.color : "",
    size: asFiniteNumber(source.size, Number.NaN),
    opacity: asFiniteNumber(source.opacity, Number.NaN),
    layer: typeof source.layer === "string" ? source.layer : undefined,
    semantic: typeof source.semantic === "string" ? source.semantic : undefined,
    region: typeof source.region === "string" ? source.region : undefined,
    importance: importance != null && Number.isFinite(importance) ? importance : undefined,
    style: {
      shape: (typeof styleRaw.shape === "string" ? styleRaw.shape : typeof source.shape === "string" ? source.shape : "circle") as PointShape,
      rotation: asFiniteNumber(styleRaw.rotation ?? source.rotation, 0),
      depth: asFiniteNumber(styleRaw.depth ?? source.depth, 0.5),
      highlight: typeof highlight === "boolean" ? highlight : undefined,
      shadow: typeof shadow === "boolean" ? shadow : undefined,
    },
    metadata:
      source.metadata && typeof source.metadata === "object" && !Array.isArray(source.metadata)
        ? (source.metadata as Record<string, unknown>)
        : undefined,
  });
}
