import type { SemanticAnalyzer } from "./types.ts";
import { normalizeSemanticDocument } from "../representation/semantic-document.ts";
import { defaultSemantic } from "../sampler/point-generator.ts";

/**
 * Current analyzer: does not run a vision model.
 * Uses authored Semantic JSON, or a full-frame default overlay when only an image is present.
 */
export function createPassthroughAnalyzer(): SemanticAnalyzer {
  return {
    analyze(input) {
      if (input.semantic) return normalizeSemanticDocument(input.semantic);
      const aspect = input.image ? input.image.width / input.image.height : 1;
      return defaultSemantic(aspect);
    },
  };
}
