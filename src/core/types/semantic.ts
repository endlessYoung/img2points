import type { BBox, HexColor, RegionMask, RegionType, Vec2 } from "./primitive.ts";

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
