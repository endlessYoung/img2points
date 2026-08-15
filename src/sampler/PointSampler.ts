import {
  applyComposition,
  clamp01,
  lerp,
  pointInRect,
} from "../utils/geometry.ts";
import { cornerFill, edgeAt, loadRaster, type RasterImage } from "../utils/image.ts";
import { createPointMeta } from "../representation/point-document.ts";
import { createVisualScene, type PointDraft } from "../representation/visual-ir.ts";
import { normalizeSemanticDocument, resolveSamplingStrategy } from "../representation/semantic-document.ts";
import { createDensityCalculator, extraSampleCount } from "./DensityCalculator.ts";
import { resolveSamplingConfig, type SamplingStrategy } from "./SamplingStrategy.ts";
import {
  createImportanceSamplingField,
  hitSemanticRegion,
  regionMask,
} from "./sampling-field.ts";
import {
  backgroundRegion,
  createImagePoint,
  createRegionPoint,
  generateBeadGrid,
  generateRegionPoints,
  generateScatterPoints,
  regionPointCount,
} from "./point-generator.ts";
import {
  createRng,
  sampleEllipseEdge,
  sampleEllipseFill,
  sampleRectFill,
  type Rng,
  type Sample2,
} from "./sampling.ts";
import type { GenerateOptions, PointDocument, SemanticDocument, SemanticRegion } from "../types.ts";

export interface PointSampler {
  sample(semantic: SemanticDocument, options?: GenerateOptions): PointDocument;
}

const DEFAULT_REGION_POINTS = 10000;
const DEFAULT_IMAGE_POINTS = 11000;
const DEFAULT_BEAD_POINTS = 6400;
const DEFAULT_WIDTH = 800;
const DEFAULT_SEED = 42;

function fallbackTotal(layout: "region" | "scatter" | "bead"): number {
  if (layout === "bead") return DEFAULT_BEAD_POINTS;
  if (layout === "region") return DEFAULT_REGION_POINTS;
  return DEFAULT_IMAGE_POINTS;
}

function sampleRegionPositions(region: SemanticRegion, count: number, rng: Rng): Sample2[] {
  const jitter = lerp(0.5, 0.08, clamp01(region.importance));
  const mask = regionMask(region);
  if (region.type === "edge") return sampleEllipseEdge(region.bbox, count, jitter, rng);
  if (mask === "rect") return sampleRectFill(region.bbox, count, jitter, rng);
  return sampleEllipseFill(region.bbox, count, jitter, rng);
}

function sampleSemanticRegions(
  semantic: SemanticDocument,
  options: GenerateOptions,
  _config: SamplingStrategy,
): PointDocument {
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
    const base = regionPointCount(region);
    const lift = Math.max(0, clamp01(region.importance) - 0.35);
    const extra = Math.round(base * lift * 1.5);
    const samples = sampleRegionPositions(region, base + extra, rng);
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

function sampleSemanticScatter(
  image: RasterImage,
  overlay: SemanticDocument,
  options: GenerateOptions,
  config: SamplingStrategy,
): PointDocument {
  const semantic = overlay;
  const field = options.field ?? createImportanceSamplingField(semantic);
  const calculator = createDensityCalculator({
    field,
    densityMode: "semantic",
    preserveEdges: config.preserveEdges,
    edgeAt: config.preserveEdges ? (x, y) => edgeAt(image, x, y) : undefined,
  });
  const seed = options.seed ?? DEFAULT_SEED;
  const rng = createRng(seed);
  const aspect = image.width / image.height;
  const width = options.width ?? DEFAULT_WIDTH;
  const height = options.height ?? Math.max(1, Math.round(width / aspect));
  const cols = Math.max(8, Math.round(Math.sqrt(config.totalPoints * aspect)));
  const rows = Math.max(8, Math.round(config.totalPoints / cols));
  const cellW = 1 / cols;
  const cellH = 1 / rows;
  const baseSize = Math.max(cellW, cellH) * 1.2;
  const points: PointDraft[] = [];

  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const x = clamp01((col + 0.5) * cellW + rng.float(-0.28, 0.28) * cellW);
      const y = clamp01((row + 0.5) * cellH + rng.float(-0.28, 0.28) * cellH);
      const region = hitSemanticRegion(semantic.regions, x, y);
      const edge = config.preserveEdges ? edgeAt(image, x, y) : 0;
      const importance = field.getImportance(x, y);
      const size = baseSize * lerp(1, 0.62, edge) * lerp(1, 0.78, importance);
      points.push(createImagePoint(image, x, y, size, region, rng));

      const extras = extraSampleCount(calculator.extraIntensity(x, y), () => rng.next());
      for (let k = 0; k < extras; k += 1) {
        const reach = 0.32 + k * 0.12;
        const ex = clamp01(x + rng.float(-reach, reach) * cellW);
        const ey = clamp01(y + rng.float(-reach, reach) * cellH);
        const extraRegion = hitSemanticRegion(semantic.regions, ex, ey) ?? region;
        points.push(createImagePoint(image, ex, ey, size * 0.72, extraRegion, rng));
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

export function generatePoints(semantic: SemanticDocument, options: GenerateOptions = {}): PointDocument {
  const normalized = normalizeSemanticDocument(semantic);
  const raster = options.raster ?? (options.image ? loadRaster(options.image) : null);
  const layout = resolveSamplingStrategy(Boolean(raster), options.layout);
  const config = resolveSamplingConfig(options, fallbackTotal(layout));

  if (layout === "bead") {
    return generateBeadGrid(raster as RasterImage, options, normalized.background?.fill ?? "#1A1A1E");
  }
  if (config.densityMode === "semantic") {
    if (layout === "region") return sampleSemanticRegions(normalized, options, config);
    return sampleSemanticScatter(
      raster as RasterImage,
      normalized,
      options,
      config,
    );
  }
  if (layout === "region") return generateRegionPoints(normalized, options);
  return generateScatterPoints(raster as RasterImage, normalized, options);
}

export function createPointSampler(): PointSampler {
  return {
    sample(semantic, options) {
      return generatePoints(semantic, options);
    },
  };
}
