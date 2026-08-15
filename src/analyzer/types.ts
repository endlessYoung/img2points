import type { SemanticDocument } from "../core/types/semantic.ts";

export interface AnalyzeInput {
  image?: {
    width: number;
    height: number;
    data: Uint8Array;
  };
  semantic?: SemanticDocument;
}

/** Semantic Analyzer: Image (and/or authored Semantic JSON) → Semantic document. */
export interface SemanticAnalyzer {
  analyze(input: AnalyzeInput): SemanticDocument;
}
