import { clamp01, pointInEllipse, pointInRect } from "../utils/geometry.ts";
import { flattenSemanticRegions } from "../representation/semantic-document.ts";
import type { SamplingField, SemanticDocument, SemanticRegion } from "../types.ts";

export type { SamplingField };

export function regionMask(region: SemanticRegion): "ellipse" | "rect" {
  if (region.shape) return region.shape;
  return region.type === "background" ? "rect" : "ellipse";
}

export function regionContains(region: SemanticRegion, x: number, y: number): boolean {
  return regionMask(region) === "rect"
    ? pointInRect(x, y, region.bbox)
    : pointInEllipse(x, y, region.bbox);
}

export function hitSemanticRegion(regions: SemanticRegion[], x: number, y: number): SemanticRegion | null {
  for (let i = regions.length - 1; i >= 0; i -= 1) {
    const region = regions[i];
    if (region && regionContains(region, x, y)) return region;
  }
  return null;
}

function overlayContribution(region: SemanticRegion | null): { density: number; importance: number } {
  if (!region) return { density: 0, importance: 0 };
  if (region.type !== "detail" && region.type !== "edge") {
    return { density: 0, importance: 0 };
  }
  return {
    density: clamp01(region.density),
    importance: clamp01(region.importance),
  };
}

function importanceContribution(region: SemanticRegion | null): { density: number; importance: number } {
  if (!region) return { density: 0.2, importance: 0.05 };
  return {
    density: clamp01(region.density),
    importance: clamp01(region.importance),
  };
}

export function createSemanticSamplingField(semantic: SemanticDocument): SamplingField {
  const regions = flattenSemanticRegions(semantic.regions, undefined, semantic.scene?.palette);
  return {
    getDensity(x: number, y: number) {
      return overlayContribution(hitSemanticRegion(regions, x, y)).density;
    },
    getImportance(x: number, y: number) {
      return overlayContribution(hitSemanticRegion(regions, x, y)).importance;
    },
  };
}

/** Sampling field for semantic-driven density: every region type contributes importance. */
export function createImportanceSamplingField(semantic: SemanticDocument): SamplingField {
  const regions = flattenSemanticRegions(semantic.regions, undefined, semantic.scene?.palette);
  return {
    getDensity(x: number, y: number) {
      return importanceContribution(hitSemanticRegion(regions, x, y)).density;
    },
    getImportance(x: number, y: number) {
      return importanceContribution(hitSemanticRegion(regions, x, y)).importance;
    },
  };
}
