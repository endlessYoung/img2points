import type { PointLayout } from "./primitive.ts";
import type { SemanticDocument } from "./semantic.ts";
import type { PointDocument } from "../../representation/visual-ir.ts";

export type DensityMode = "uniform" | "semantic";

export interface SamplingField {
  getDensity(x: number, y: number): number;
  getImportance(x: number, y: number): number;
}

export interface GenerateOptions {
  seed?: number;
  width?: number;
  height?: number;
  image?: string;
  raster?: {
    width: number;
    height: number;
    data: Uint8Array;
  };
  targetPoints?: number;
  /** Alias of targetPoints. Semantic sampling treats this as a global budget. */
  totalPoints?: number;
  /** uniform keeps the current grid; semantic redistributes by region importance. */
  densityMode?: DensityMode;
  /** When true, image edges add extra local density. Default true. */
  preserveEdges?: boolean;
  layout?: PointLayout;
  /** Optional sampling field. Scatter uses this instead of reading region density/importance directly. */
  field?: SamplingField;
}

/** Sampling Engine: Semantic (+ optional image) → Visual IR. */
export interface SamplingEngine {
  sample(semantic: SemanticDocument, options?: GenerateOptions): PointDocument;
}
