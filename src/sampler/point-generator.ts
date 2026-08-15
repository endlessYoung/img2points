import {
  applyComposition,
  bboxArea,
  clamp,
  clamp01,
  lerp,
  pointInRect,
  roundTo,
} from "../utils/geometry.ts";
import { cornerFill, edgeAt, sampleHex, averageCellHex, type RasterImage } from "../utils/image.ts";
import { pickColor, snapToPalette, loadBeadPalette } from "../utils/palette.ts";
import { createPointMeta } from "../representation/point-document.ts";
import {
  createPoint,
  createVisualScene,
  inferVisualSemantic,
  type PointDraft,
} from "../representation/visual-ir.ts";
import { resolvePointBudget } from "./SamplingStrategy.ts";
import {
  createSemanticSamplingField,
  hitSemanticRegion,
  regionMask,
} from "./sampling-field.ts";
import {
  createRng,
  sampleEllipseEdge,
  sampleEllipseFill,
  sampleRectFill,
  type Rng,
  type Sample2,
} from "./sampling.ts";
import type {
  GenerateOptions,
  PointDocument,
  SemanticDocument,
  SemanticRegion,
} from "../types.ts";

const BASE_POINTS_PER_AREA = 4000;
const DEFAULT_SEED = 42;
const DEFAULT_WIDTH = 800;
const DEFAULT_IMAGE_POINTS = 11000;
const DEFAULT_BEAD_POINTS = 6400;
const BEAD_PALETTE = loadBeadPalette();

function defaultDepth(region: SemanticRegion): number {
  if (region.depth != null) return region.depth;
  if (region.type === "detail") return 0.88;
  if (region.type === "edge") return 0.8;
  if (region.type === "background") return 0.12;
  return 0.58;
}

function defaultDetail(region: SemanticRegion): number {
  if (region.detail_level != null) return region.detail_level;
  if (region.type === "detail") return 1;
  if (region.type === "edge") return 0.75;
  if (region.type === "background") return 0.2;
  return 0.55;
}

export function regionPointCount(region: SemanticRegion): number {
  const area = bboxArea(region.bbox);
  const importanceBoost = 0.45 + 0.55 * clamp01(region.importance);
  const detailBoost = 0.75 + 0.5 * clamp01(defaultDetail(region));
  const n =
    BASE_POINTS_PER_AREA *
    area *
    clamp01(region.density) *
    importanceBoost *
    detailBoost;
  const min = region.type === "detail" ? 8 : region.type === "edge" ? 12 : 3;
  return Math.max(min, Math.round(n));
}

function sampleRegion(region: SemanticRegion, rng: Rng): Sample2[] {
  const count = regionPointCount(region);
  const jitter = lerp(0.5, 0.08, clamp01(region.importance));
  const mask = regionMask(region);
  if (region.type === "edge") {
    return sampleEllipseEdge(region.bbox, count, jitter, rng);
  }
  if (mask === "rect") {
    return sampleRectFill(region.bbox, count, jitter, rng);
  }
  return sampleEllipseFill(region.bbox, count, jitter, rng);
}

function pointSize(region: SemanticRegion, depth: number, rng: Rng): number {
  const density = clamp01(region.density);
  const importance = clamp01(region.importance);
  const base = lerp(0.016, 0.009, density);
  const depthScale = lerp(0.9, 1.12, depth);
  const importanceScale = lerp(1.05, 0.92, importance);
  const noise = rng.float(0.92, 1.08);
  return clamp(base * depthScale * importanceScale * noise, 0.004, 0.03);
}

function pointOpacity(depth: number, rng: Rng): number {
  return clamp(0.82 + depth * 0.14 + rng.float(-0.03, 0.03), 0.55, 1);
}

function pointRotation(region: SemanticRegion, rng: Rng): number {
  if (region.type === "detail") return rng.float(-8, 8);
  return rng.float(0, 360);
}

export function visualTags(region: SemanticRegion): Pick<PointDraft, "region" | "layer" | "semantic" | "importance" | "metadata"> {
  const tags: Pick<PointDraft, "region" | "layer" | "semantic" | "importance" | "metadata"> = {
    region: region.id,
    layer: region.type,
    semantic: inferVisualSemantic(region.id, region.type),
    importance: roundTo(clamp01(region.importance), 3),
  };
  if (region.parent) tags.metadata = { parent: region.parent };
  return tags;
}

export function createRegionPoint(
  sample: Sample2,
  region: SemanticRegion,
  rng: Rng,
): PointDraft | null {
  const x = clamp01(sample.x);
  const y = clamp01(sample.y);
  if (x !== sample.x && (sample.x < -0.02 || sample.x > 1.02)) return null;
  if (y !== sample.y && (sample.y < -0.02 || sample.y > 1.02)) return null;

  const depth = clamp01(defaultDepth(region) + rng.float(-0.05, 0.05));
  return createPoint({
    x: roundTo(x),
    y: roundTo(y),
    size: roundTo(pointSize(region, depth, rng), 5),
    color: pickColor(region.palette ?? [], rng),
    opacity: roundTo(pointOpacity(depth, rng), 3),
    style: {
      depth: roundTo(depth, 3),
      rotation: roundTo(pointRotation(region, rng), 2),
      shape: "circle",
    },
    ...visualTags(region),
  });
}

export function backgroundRegion(semantic: SemanticDocument): SemanticRegion | null {
  const bg = semantic.background;
  if (!bg?.palette?.length) return null;
  const density = bg.density ?? 0;
  if (density <= 0) return null;
  return {
    id: "background",
    type: "background",
    bbox: [0, 0, 1, 1],
    density,
    importance: 0.15,
    palette: bg.palette,
    depth: 0.1,
    detail_level: 0.15,
    shape: "rect",
  };
}

export function defaultSemantic(aspect = 1): SemanticDocument {
  return {
    version: "1.0",
    canvas: { aspect_ratio: aspect },
    subject: {
      type: "scene",
      description: "full source image",
      bbox: [0, 0, 1, 1],
    },
    composition: { center: [0.5, 0.5], scale: 1 },
    background: { fill: "transparent" },
    regions: [
      {
        id: "full",
        type: "mass",
        bbox: [0, 0, 1, 1],
        density: 0.85,
        importance: 0.5,
        palette: ["#888888"],
        depth: 0.5,
        shape: "rect",
      },
    ],
  };
}

export function generateRegionPoints(semantic: SemanticDocument, options: GenerateOptions = {}): PointDocument {
  const seed = options.seed ?? DEFAULT_SEED;
  const rng = createRng(seed);
  const aspect = semantic.canvas.aspect_ratio || 1;
  const width = options.width ?? DEFAULT_WIDTH;
  const height = options.height ?? Math.max(1, Math.round(width / aspect));
  const center = semantic.composition?.center ?? [0.5, 0.5];
  const scale = semantic.composition?.scale ?? 1;

  const regions = [...semantic.regions];
  const background = backgroundRegion(semantic);
  if (background) regions.unshift(background);

  const points: PointDraft[] = [];
  for (const region of regions) {
    const samples = sampleRegion(region, rng);
    for (const sample of samples) {
      if (region.type === "background" && pointInRect(sample.x, sample.y, semantic.subject.bbox)) {
        continue;
      }
      const [cx, cy] = applyComposition(sample.x, sample.y, center, scale);
      const point = createRegionPoint({ x: cx, y: cy }, region, rng);
      if (point) points.push(point);
    }
  }

  return createVisualScene({
    canvas: {
      width,
      height,
      background: semantic.background?.fill ?? "transparent",
    },
    seed,
    points,
    meta: createPointMeta("region", "palette"),
  });
}

export function createImagePoint(
  image: RasterImage,
  x: number,
  y: number,
  size: number,
  region: SemanticRegion | null,
  rng: Rng,
): PointDraft {
  const u = clamp01(x);
  const v = clamp01(y);
  const edge = edgeAt(image, u, v);
  const depth = clamp01((region ? defaultDepth(region) : 0.5) * 0.35 + 0.4 + edge * 0.35);
  return createPoint({
    x: roundTo(u),
    y: roundTo(v),
    size: roundTo(size, 5),
    color: sampleHex(image, u, v),
    opacity: roundTo(clamp(0.96 + rng.float(-0.02, 0.02), 0.9, 1), 3),
    style: {
      depth: roundTo(depth, 3),
      rotation: 0,
      shape: "circle",
    },
    ...(region ? visualTags(region) : {}),
  });
}

function pushImagePoint(
  points: PointDraft[],
  image: RasterImage,
  x: number,
  y: number,
  size: number,
  region: SemanticRegion | null,
  rng: Rng,
): void {
  points.push(createImagePoint(image, x, y, size, region, rng));
}

export function generateBeadGrid(
  image: RasterImage,
  options: GenerateOptions = {},
  fill = "#1A1A1E",
): PointDocument {
  // Bead grid samples the raster only. Semantic regions, palette, and composition are ignored.
  const seed = options.seed ?? DEFAULT_SEED;
  const aspect = image.width / image.height;
  const width = options.width ?? DEFAULT_WIDTH;
  const height = options.height ?? Math.max(1, Math.round(width / aspect));
  const target = resolvePointBudget(options, DEFAULT_BEAD_POINTS);
  const cols = Math.max(8, Math.round(Math.sqrt(target * aspect)));
  const rows = Math.max(8, Math.round(target / cols));
  const cell = Math.min(1 / cols, 1 / rows);
  const size = cell * 0.84;
  const points: PointDraft[] = [];

  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const x = (col + 0.5) / cols;
      const y = (row + 0.5) / rows;
      const sampled = averageCellHex(image, col, row, cols, rows);
      points.push(
        createPoint({
          x: roundTo(x),
          y: roundTo(y),
          size: roundTo(size, 5),
          color: snapToPalette(sampled, BEAD_PALETTE),
          opacity: 1,
          style: {
            depth: 0.72,
            rotation: 0,
            shape: "rounded-square",
          },
        }),
      );
    }
  }

  return createVisualScene({
    canvas: {
      width,
      height,
      background: fill,
    },
    seed,
    points,
    meta: createPointMeta("bead", "snapped-palette"),
  });
}

export function generateScatterPoints(
  image: RasterImage,
  overlay: SemanticDocument | undefined,
  options: GenerateOptions = {},
): PointDocument {
  // Overlay placement stays a jittered grid. Density/importance extras come from SamplingField.
  const semantic = overlay ?? defaultSemantic(image.width / image.height);
  const field = options.field ?? createSemanticSamplingField(semantic);
  const seed = options.seed ?? DEFAULT_SEED;
  const rng = createRng(seed);
  const aspect = image.width / image.height;
  const width = options.width ?? DEFAULT_WIDTH;
  const height = options.height ?? Math.max(1, Math.round(width / aspect));
  const target = resolvePointBudget(options, DEFAULT_IMAGE_POINTS);
  const cols = Math.max(8, Math.round(Math.sqrt(target * aspect)));
  const rows = Math.max(8, Math.round(target / cols));
  const cellW = 1 / cols;
  const cellH = 1 / rows;
  const baseSize = Math.max(cellW, cellH) * 1.2;
  const points: PointDraft[] = [];

  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const x = clamp01((col + 0.5) * cellW + rng.float(-0.28, 0.28) * cellW);
      const y = clamp01((row + 0.5) * cellH + rng.float(-0.28, 0.28) * cellH);
      const region = hitSemanticRegion(semantic.regions, x, y);
      const edge = edgeAt(image, x, y);
      const importance = field.getImportance(x, y);
      const density = field.getDensity(x, y);
      const size = baseSize * lerp(1, 0.62, edge) * lerp(1, 0.78, importance);
      pushImagePoint(points, image, x, y, size, region, rng);

      const extraChance = edge * 0.5 + importance * 0.35 + density * 0.2;
      if (rng.next() < extraChance) {
        const ex = clamp01(x + rng.float(-0.4, 0.4) * cellW);
        const ey = clamp01(y + rng.float(-0.4, 0.4) * cellH);
        pushImagePoint(points, image, ex, ey, size * 0.72, region, rng);
      }
    }
  }

  return createVisualScene({
    canvas: {
      width,
      height,
      background: semantic.background?.fill ?? cornerFill(image),
    },
    seed,
    points,
    meta: createPointMeta("scatter", "pixel"),
  });
}

export { generatePoints } from "./PointSampler.ts";
