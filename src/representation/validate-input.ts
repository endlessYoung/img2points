import { parsePointDocument } from "./point-document.ts";
import { normalizeSemanticDocument, parseSemanticDocument } from "./semantic-document.ts";

export type ValidateResult =
  | { kind: "semantic"; version: string; regionCount: number }
  | { kind: "point"; version: string; pointCount: number };

export function validateInputJson(text: string): ValidateResult {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new Error("Invalid JSON: file is not valid JSON");
  }
  if (!value || typeof value !== "object") {
    throw new Error("Invalid JSON: expected an object");
  }
  const doc = value as Record<string, unknown>;
  if (Array.isArray(doc.points)) {
    const points = parsePointDocument(text);
    return { kind: "point", version: points.version, pointCount: points.points.length };
  }
  if (Array.isArray(doc.regions)) {
    const semantic = normalizeSemanticDocument(parseSemanticDocument(text));
    const ids = new Set<string>();
    for (const region of semantic.regions) {
      if (ids.has(region.id)) {
        throw new Error(`Invalid Semantic JSON: duplicate region id "${region.id}"`);
      }
      ids.add(region.id);
    }
    return { kind: "semantic", version: semantic.version, regionCount: semantic.regions.length };
  }
  throw new Error("Invalid JSON: expected Point JSON (points[]) or Semantic JSON (regions[])");
}
