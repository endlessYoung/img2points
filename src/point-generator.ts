import {
  applyComposition,
  bboxArea,
  clamp,
  clamp01,
  lerp,
  pointInEllipse,
  pointInRect,
  roundTo,
} from "./geometry.ts";
import { cornerFill, edgeAt, loadRaster, sampleHex, averageCellHex, type RasterImage } from "./image.ts";
import { pickColor, snapToPalette, loadBeadPalette } from "./palette.ts";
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
  Point,
  PointDocument,
  PointLayout,
  SemanticDocument,
  SemanticRegion,
} from "./types.ts";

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

function defaultMask(region: SemanticRegion): "ellipse" | "rect" {
  if (region.shape) return region.shape;
  return region.type === "background" ? "rect" : "ellipse";
}

function regionCount(region: SemanticRegion): number {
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
  const count = regionCount(region);
  const jitter = lerp(0.5, 0.08, clamp01(region.importance));
  const mask = defaultMask(region);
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

function buildPoint(
  sample: Sample2,
  region: SemanticRegion,
  rng: Rng,
): Point | null {
  const x = clamp01(sample.x);
  const y = clamp01(sample.y);
  if (x !== sample.x && (sample.x < -0.02 || sample.x > 1.02)) return null;
  if (y !== sample.y && (sample.y < -0.02 || sample.y > 1.02)) return null;

  const depth = clamp01(defaultDepth(region) + rng.float(-0.05, 0.05));
  return {
    x: roundTo(x),
    y: roundTo(y),
    size: roundTo(pointSize(region, depth, rng), 5),
    color: pickColor(region.palette, rng),
    opacity: roundTo(pointOpacity(depth, rng), 3),
    depth: roundTo(depth, 3),
    rotation: roundTo(pointRotation(region, rng), 2),
    shape: "circle",
  };
}

function backgroundRegion(semantic: SemanticDocument): SemanticRegion | null {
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

function regionContains(region: SemanticRegion, x: number, y: number): boolean {
  return defaultMask(region) === "rect"
    ? pointInRect(x, y, region.bbox)
    : pointInEllipse(x, y, region.bbox);
}

function hitRegion(regions: SemanticRegion[], x: number, y: number): SemanticRegion | null {
  for (let i = regions.length - 1; i >= 0; i -= 1) {
    const region = regions[i];
    if (region && regionContains(region, x, y)) return region;
  }
  return null;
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

function generateFromRegions(semantic: SemanticDocument, options: GenerateOptions): PointDocument {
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

  const points: Point[] = [];
  for (const region of regions) {
    const samples = sampleRegion(region, rng);
    for (const sample of samples) {
      if (region.type === "background" && pointInRect(sample.x, sample.y, semantic.subject.bbox)) {
        continue;
      }
      const [cx, cy] = applyComposition(sample.x, sample.y, center, scale);
      const point = buildPoint({ x: cx, y: cy }, region, rng);
      if (point) points.push(point);
    }
  }

  return {
    version: "1.0",
    canvas: {
      width,
      height,
      background: semantic.background?.fill ?? "transparent",
    },
    seed,
    points,
  };
}

function pushImagePoint(
  points: Point[],
  image: RasterImage,
  x: number,
  y: number,
  size: number,
  region: SemanticRegion | null,
  rng: Rng,
): void {
  const u = clamp01(x);
  const v = clamp01(y);
  const edge = edgeAt(image, u, v);
  const depth = clamp01((region ? defaultDepth(region) : 0.5) * 0.35 + 0.4 + edge * 0.35);
  points.push({
    x: roundTo(u),
    y: roundTo(v),
    size: roundTo(size, 5),
    color: sampleHex(image, u, v),
    opacity: roundTo(clamp(0.96 + rng.float(-0.02, 0.02), 0.9, 1), 3),
    depth: roundTo(depth, 3),
    rotation: 0,
    shape: "circle",
  });
}

function generateBeadGrid(image: RasterImage, options: GenerateOptions, fill: string): PointDocument {
  const seed = options.seed ?? DEFAULT_SEED;
  const aspect = image.width / image.height;
  const width = options.width ?? DEFAULT_WIDTH;
  const height = options.height ?? Math.max(1, Math.round(width / aspect));
  const target = options.targetPoints ?? DEFAULT_BEAD_POINTS;
  const cols = Math.max(8, Math.round(Math.sqrt(target * aspect)));
  const rows = Math.max(8, Math.round(target / cols));
  const cell = Math.min(1 / cols, 1 / rows);
  const size = cell * 0.84;
  const points: Point[] = [];

  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const x = (col + 0.5) / cols;
      const y = (row + 0.5) / rows;
      const sampled = averageCellHex(image, col, row, cols, rows);
      points.push({
        x: roundTo(x),
        y: roundTo(y),
        size: roundTo(size, 5),
        color: snapToPalette(sampled, BEAD_PALETTE),
        opacity: 1,
        depth: 0.72,
        rotation: 0,
        shape: "rounded-square",
      });
    }
  }

  return {
    version: "1.0",
    canvas: {
      width,
      height,
      background: fill,
    },
    seed,
    points,
  };
}

function generateFromImage(
  semantic: SemanticDocument,
  image: RasterImage,
  options: GenerateOptions,
): PointDocument {
  const layout: PointLayout = options.layout ?? "scatter";
  if (layout === "bead") {
    return generateBeadGrid(image, options, semantic.background?.fill ?? "#1A1A1E");
  }
  const seed = options.seed ?? DEFAULT_SEED;
  const rng = createRng(seed);
  const aspect = image.width / image.height;
  const width = options.width ?? DEFAULT_WIDTH;
  const height = options.height ?? Math.max(1, Math.round(width / aspect));
  const target = options.targetPoints ?? DEFAULT_IMAGE_POINTS;
  const cols = Math.max(8, Math.round(Math.sqrt(target * aspect)));
  const rows = Math.max(8, Math.round(target / cols));
  const cellW = 1 / cols;
  const cellH = 1 / rows;
  const baseSize = Math.max(cellW, cellH) * 1.2;
  const points: Point[] = [];

  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const x = clamp01((col + 0.5) * cellW + rng.float(-0.28, 0.28) * cellW);
      const y = clamp01((row + 0.5) * cellH + rng.float(-0.28, 0.28) * cellH);
      const region = hitRegion(semantic.regions, x, y);
      const edge = edgeAt(image, x, y);
      const importance = region ? clamp01(region.importance) : 0.4;
      const detail = region?.type === "detail" || region?.type === "edge";
      const size = baseSize * lerp(1, 0.62, edge) * (detail ? lerp(1, 0.78, importance) : 1);
      pushImagePoint(points, image, x, y, size, region, rng);

      const extraChance = edge * 0.5 + (detail ? importance * 0.35 : 0);
      if (rng.next() < extraChance) {
        const ex = clamp01(x + rng.float(-0.4, 0.4) * cellW);
        const ey = clamp01(y + rng.float(-0.4, 0.4) * cellH);
        pushImagePoint(points, image, ex, ey, size * 0.72, region, rng);
      }
    }
  }

  return {
    version: "1.0",
    canvas: {
      width,
      height,
      background: semantic.background?.fill ?? cornerFill(image),
    },
    seed,
    points,
  };
}

export function generatePoints(
  semantic: SemanticDocument,
  options: GenerateOptions = {},
): PointDocument {
  const raster = options.raster ?? (options.image ? loadRaster(options.image) : null);
  if (raster) {
    return generateFromImage(semantic, raster, options);
  }
  return generateFromRegions(semantic, options);
}
