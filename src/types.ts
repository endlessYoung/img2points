export type BBox = [number, number, number, number];
export type Vec2 = [number, number];
export type HexColor = string;

export type RegionType = "mass" | "detail" | "edge" | "background";
export type RegionMask = "ellipse" | "rect";
export type PointShape = "circle" | "square" | "rounded-square";
export type PresetName = "default" | "bead" | "dot";
export type PointLayout = "scatter" | "bead";
export type PointMetaLayout = PointLayout | "region";
export type ColorSource = "palette" | "pixel" | "snapped-palette";

export interface SemanticCanvas {
  aspect_ratio: number;
}

export interface SemanticSubject {
  type: string;
  description: string;
  bbox: BBox;
}

export interface SemanticComposition {
  center?: Vec2;
  scale?: number;
}

export interface SemanticBackground {
  fill?: string;
  palette?: HexColor[];
  density?: number;
}

export interface SemanticRegion {
  id: string;
  type: RegionType;
  bbox: BBox;
  density: number;
  importance: number;
  palette?: HexColor[];
  depth?: number;
  detail_level?: number;
  shape?: RegionMask;
  children?: SemanticRegion[];
  /** Filled when nested regions are flattened. Not required in authored JSON. */
  parent?: string;
}

export interface SemanticScene {
  composition?: SemanticComposition;
  style?: string;
  palette?: HexColor[];
}

export interface SemanticDocument {
  version: "1.0" | "2.0";
  canvas: SemanticCanvas;
  subject: SemanticSubject;
  composition?: SemanticComposition;
  scene?: SemanticScene;
  background?: SemanticBackground;
  regions: SemanticRegion[];
}

export interface Point {
  /** Normalized 0–1. Independent of canvas pixel size. */
  x: number;
  /** Normalized 0–1. Independent of canvas pixel size. */
  y: number;
  /** Normalized diameter relative to min(canvas width, height). */
  size: number;
  color: HexColor;
  opacity: number;
  /** 0 = far, 1 = near. Renderer may derive size, shadow, highlight, z-order. */
  depth: number;
  /** Degrees clockwise. */
  rotation: number;
  shape: PointShape;
  highlight?: boolean;
  shadow?: boolean;
  /** Semantic region id. Optional; omitted in old JSON and bead-grid output. */
  region?: string;
  /** Semantic layer, typically region type. Renderer ignores this. */
  layer?: string;
  /** Visual weight 0–1, typically region importance. Renderer ignores this. */
  weight?: number;
  /** Opaque extras for tools. Renderer ignores this. */
  metadata?: Record<string, unknown>;
}

export interface PointCanvas {
  width: number;
  height: number;
  background?: string;
}

export interface PointMeta {
  layout: PointMetaLayout;
  colorSource: ColorSource;
  generator: string;
}

export interface PointDocument {
  version: "1.0";
  canvas: PointCanvas;
  seed: number;
  points: Point[];
  meta?: PointMeta;
}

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
  layout?: PointLayout;
  /** Optional sampling field. Scatter uses this instead of reading region density/importance directly. */
  field?: SamplingField;
}

export type MaterialName = "bead" | "ink" | "pixel";
export type LightingName = "flat" | "soft" | "3d";
export type RenderComposition = "grid" | "scatter";
export type RenderShape = PointShape | "auto";

export interface RenderStyle {
  material: MaterialName;
  shape: RenderShape;
  lighting: LightingName;
  composition: RenderComposition;
}

export interface Renderer {
  id: string;
  render(points: PointDocument, options?: RenderOptions): string;
}

export interface RenderOptions {
  width?: number;
  height?: number;
  preset?: string;
  presets?: Record<string, RendererPreset>;
  background?: string;
  material?: MaterialName;
  shape?: RenderShape;
  lighting?: LightingName;
  composition?: RenderComposition;
  renderer?: string;
  /** Debug viewer only. Adds data-region / data-layer. Default SVG omits these. */
  annotate?: boolean;
}

export interface ShadowPreset {
  enabled: boolean;
  dx: number;
  dy: number;
  blur: number;
  opacity: number;
}

export interface HighlightPreset {
  enabled: boolean;
  opacity: number;
  offset: number;
  scale: number;
}

export interface DepthPreset {
  size: number;
  shadow: number;
  opacity: number;
  highlight: number;
}

export interface RendererPreset {
  name: string;
  shapeOverride: PointShape | null;
  cornerRadius: number;
  shadow: ShadowPreset;
  highlight: HighlightPreset;
  depth: DepthPreset;
}
