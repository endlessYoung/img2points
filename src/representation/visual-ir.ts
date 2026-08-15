export type {
  Point,
  PointStyle,
  PointDraft,
  VisualSemantic,
  CreatePointInput,
} from "./Point.ts";
export {
  VISUAL_SEMANTICS,
  createPoint,
  assignPointIds,
  inferVisualSemantic,
  visualDepth,
  visualShape,
  visualRotation,
  visualHighlight,
  visualShadow,
  liftPoint,
} from "./Point.ts";
export type { VisualScene, PointCanvas, PointMeta, PointDocument } from "./VisualScene.ts";
export { createVisualScene, toVisualScene, isVisualSceneInput } from "./VisualScene.ts";
