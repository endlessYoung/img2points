export type { SamplingEngine, SamplingField, GenerateOptions, DensityMode } from "../core/types/sampling.ts";
export { createSamplingEngine } from "./engine.ts";
export {
  generatePoints,
  generateRegionPoints,
  generateScatterPoints,
  generateBeadGrid,
  defaultSemantic,
} from "./point-generator.ts";
export { createPointSampler } from "./PointSampler.ts";
export type { PointSampler } from "./PointSampler.ts";
export { resolveSamplingConfig, allocateCounts } from "./SamplingStrategy.ts";
export type { SamplingStrategy } from "./SamplingStrategy.ts";
export { createDensityCalculator } from "./DensityCalculator.ts";
export type { DensityCalculator } from "./DensityCalculator.ts";
export {
  createSemanticSamplingField,
  createImportanceSamplingField,
  hitSemanticRegion,
  regionMask,
} from "./sampling-field.ts";
export { resolveLayout, PRESET_LAYOUT_DEFAULT_WARNING } from "./layout.ts";
export { createRng } from "./sampling.ts";
