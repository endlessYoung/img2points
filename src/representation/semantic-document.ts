import type { HexColor, PointLayout, SemanticDocument, SemanticRegion } from "../types.ts";

export type SamplingStrategy = "region" | "scatter" | "bead";

export function parseSemanticDocument(text: string): SemanticDocument {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new Error("Invalid Semantic JSON: file is not valid JSON");
  }
  if (!isSemanticDocument(value)) {
    throw new Error("Invalid Semantic JSON: expected version 1.0 or 2.0 with canvas, subject, and regions[]");
  }
  return value;
}

function isSemanticDocument(value: unknown): value is SemanticDocument {
  if (!value || typeof value !== "object") return false;
  const doc = value as Partial<SemanticDocument>;
  return (
    (doc.version === "1.0" || doc.version === "2.0") &&
    Boolean(doc.canvas) &&
    typeof doc.canvas?.aspect_ratio === "number" &&
    Boolean(doc.subject) &&
    Array.isArray(doc.regions)
  );
}

export function flattenSemanticRegions(
  regions: SemanticRegion[],
  parent?: string,
  inheritedPalette?: HexColor[],
): SemanticRegion[] {
  const out: SemanticRegion[] = [];
  for (const region of regions) {
    const palette = region.palette?.length ? region.palette : inheritedPalette;
    if (!palette?.length) {
      throw new Error(`Invalid Semantic JSON: region "${region.id}" needs a palette`);
    }
    const { children, ...rest } = region;
    out.push({
      ...rest,
      palette,
      ...(parent ? { parent } : {}),
    });
    if (children?.length) {
      out.push(...flattenSemanticRegions(children, region.id, palette));
    }
  }
  return out;
}

export function normalizeSemanticDocument(doc: SemanticDocument): SemanticDocument {
  return {
    ...doc,
    composition: doc.scene?.composition ?? doc.composition,
    regions: flattenSemanticRegions(doc.regions, undefined, doc.scene?.palette),
  };
}

export function resolveSamplingStrategy(hasImage: boolean, layout?: PointLayout): SamplingStrategy {
  if (!hasImage) return "region";
  return layout === "bead" ? "bead" : "scatter";
}
