export type {
  SemanticDocument,
  Point,
  PointStyle,
  VisualScene,
  PointDocument,
  PointMeta,
  GenerateOptions,
  DensityMode,
  RenderOptions,
  RenderOutput,
  RendererParams,
  RenderStyle,
  Renderer,
  SamplingField,
  SamplingEngine,
} from "./types.ts";
export {
  createPoint,
  createVisualScene,
  toVisualScene,
  inferVisualSemantic,
  visualDepth,
  visualShape,
} from "./representation/visual-ir.ts";
export type { SemanticAnalyzer, AnalyzeInput } from "./analyzer/types.ts";
export { createPassthroughAnalyzer } from "./analyzer/passthrough.ts";
export { runPipeline } from "./core/pipeline/run.ts";
export type { PipelineInput, PipelineResult } from "./core/pipeline/run.ts";
export {
  generatePoints,
  generateRegionPoints,
  generateScatterPoints,
  generateBeadGrid,
  defaultSemantic,
} from "./sampler/point-generator.ts";
export { createSamplingEngine } from "./sampler/engine.ts";
export { createPointSampler } from "./sampler/PointSampler.ts";
export { createDensityCalculator } from "./sampler/DensityCalculator.ts";
export { resolveSamplingConfig } from "./sampler/SamplingStrategy.ts";
export { resolveLayout } from "./sampler/layout.ts";
export { parsePointDocument, resolveRenderPreset, GENERATOR_ID } from "./representation/point-document.ts";
export { validatePointDocument, validatePoint } from "./representation/point-validator.ts";
export {
  parseSemanticDocument,
  normalizeSemanticDocument,
  flattenSemanticRegions,
  resolveSamplingStrategy,
} from "./representation/semantic-document.ts";
export { createSemanticSamplingField, createImportanceSamplingField } from "./sampler/sampling-field.ts";
export { registerRenderer, getRenderer, createRenderer } from "./renderer/registry.ts";
export { createSvgRenderer } from "./renderer/SvgRenderer.ts";
/** Internal pooling renderer; not exposed via CLI. */
export { createBeadArtRenderer } from "./renderer/bead/index.ts";
export type { BeadArtParams, BeadArtRenderOptions, BeadArtRenderer } from "./renderer/bead/index.ts";
export { createCanvasRenderer } from "./renderer/CanvasRenderer.ts";
export { createParticleRenderer } from "./renderer/ParticleRenderer.ts";
export { resolveRenderStyle, compileRenderStyle } from "./renderer/render-style.ts";
export { warnSemanticUsage } from "./analyzer/semantic-usage.ts";
export { loadRaster } from "./utils/image.ts";
export { render, getPreset } from "./renderer/svg-renderer.ts";
export { renderSvg, exportPng, exportHtml } from "./renderer/output.ts";
export { inspectPointDocument } from "./representation/inspect.ts";
export { validateInputJson } from "./representation/validate-input.ts";
export { makeDebugViewerHtml } from "./renderer/debug-viewer.ts";
export { makeInteractiveHtml } from "./renderer/interactive.ts";
