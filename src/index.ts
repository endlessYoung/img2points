export type { SemanticDocument, PointDocument, GenerateOptions, RenderOptions } from "./types.ts";
export { generatePoints, defaultSemantic } from "./point-generator.ts";
export { loadRaster } from "./image.ts";
export { render, getPreset } from "./svg-renderer.ts";
export { makeInteractiveHtml } from "./interactive.ts";
