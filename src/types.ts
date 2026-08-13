export type BBox = [number, number, number, number];
export type Vec2 = [number, number];
export type HexColor = string;

export type RegionType = "mass" | "detail" | "edge" | "background";
export type RegionMask = "ellipse" | "rect";
export type PointShape = "circle" | "square" | "rounded-square";
export type PresetName = "default" | "bead" | "dot";
export type PointLayout = "scatter" | "bead";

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
  palette: HexColor[];
  depth?: number;
  detail_level?: number;
  shape?: RegionMask;
}

export interface SemanticDocument {
  version: "1.0";
  canvas: SemanticCanvas;
  subject: SemanticSubject;
  composition?: SemanticComposition;
  background?: SemanticBackground;
  regions: SemanticRegion[];
}

export interface Point {
  x: number;
  y: number;
  size: number;
  color: HexColor;
  opacity: number;
  depth: number;
  rotation: number;
  shape: PointShape;
  highlight?: boolean;
  shadow?: boolean;
}

export interface PointCanvas {
  width: number;
  height: number;
  background?: string;
}

export interface PointDocument {
  version: "1.0";
  canvas: PointCanvas;
  seed: number;
  points: Point[];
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
}

export interface RenderOptions {
  width?: number;
  height?: number;
  preset?: PresetName;
  background?: string;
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
  name: PresetName;
  shapeOverride: PointShape | null;
  cornerRadius: number;
  shadow: ShadowPreset;
  highlight: HighlightPreset;
  depth: DepthPreset;
}
