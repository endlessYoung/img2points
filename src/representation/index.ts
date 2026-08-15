export type {
  Point,
  PointStyle,
  PointDraft,
  VisualSemantic,
  VisualScene,
  PointCanvas,
  PointMeta,
  PointDocument,
} from "./visual-ir.ts";
export {
  createPoint,
  assignPointIds,
  inferVisualSemantic,
  visualDepth,
  visualShape,
  visualRotation,
  visualHighlight,
  visualShadow,
  liftPoint,
  createVisualScene,
  toVisualScene,
} from "./visual-ir.ts";
export {
  parsePointDocument,
  createPointMeta,
  resolveRenderPreset,
  GENERATOR_ID,
} from "./point-document.ts";
export { validatePointDocument, validatePoint } from "./point-validator.ts";
export { inspectPointDocument } from "./inspect.ts";
export {
  parseSemanticDocument,
  normalizeSemanticDocument,
  flattenSemanticRegions,
  resolveSamplingStrategy,
} from "./semantic-document.ts";
export { validateInputJson } from "./validate-input.ts";
