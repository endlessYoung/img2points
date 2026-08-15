export type {
  SemanticDocument,
  PointDocument,
  PointMeta,
  GenerateOptions,
  RenderOptions,
  RenderStyle,
  Renderer,
  SamplingField,
} from "./types.ts";
export {
  generatePoints,
  generateRegionPoints,
  generateScatterPoints,
  generateBeadGrid,
  defaultSemantic,
} from "./point-generator.ts";
export { resolveLayout } from "./layout.ts";
export { parsePointDocument, resolveRenderPreset, GENERATOR_ID } from "./point-document.ts";
export { validatePointDocument, validatePoint } from "./point-validator.ts";
export {
  parseSemanticDocument,
  normalizeSemanticDocument,
  flattenSemanticRegions,
  resolveSamplingStrategy,
} from "./semantic-document.ts";
export { createSemanticSamplingField } from "./sampling-field.ts";
export { registerRenderer, getRenderer } from "./renderer-registry.ts";
export { resolveRenderStyle, compileRenderStyle } from "./render-style.ts";
export { warnSemanticUsage } from "./semantic-usage.ts";
export { loadRaster } from "./image.ts";
export { render, getPreset } from "./svg-renderer.ts";
export { renderSvg, exportPng, exportHtml } from "./output.ts";
export { inspectPointDocument } from "./inspect.ts";
export { validateInputJson } from "./validate-input.ts";
export { makeDebugViewerHtml } from "./debug-viewer.ts";
export { makeInteractiveHtml } from "./interactive.ts";
