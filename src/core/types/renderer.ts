import type { PointShape } from "./primitive.ts";
import type { VisualScene } from "../../representation/visual-ir.ts";

export type MaterialName = "bead" | "ink" | "pixel";
export type LightingName = "flat" | "soft" | "3d";
export type RenderComposition = "grid" | "scatter";
export type RenderShape = PointShape | "auto";
export type RenderOutputKind = "svg" | "canvas" | "particle" | "html";
export type RenderLook = "bead" | "dot" | "default" | "pixel-art" | "watercolor" | "particle";

export interface RenderStyle {
  material: MaterialName;
  shape: RenderShape;
  lighting: LightingName;
  composition: RenderComposition;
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

export interface RenderAnimation {
  enabled?: boolean;
  durationMs?: number;
}

/** Renderer-only knobs. Sampler and VisualScene stay unchanged. */
export interface RendererParams {
  pointSize?: number;
  animation?: boolean | RenderAnimation;
  style?: string;
}

export interface RenderOptions extends RendererParams {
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

export interface RenderOutput {
  kind: RenderOutputKind;
  mimeType: string;
  content: string;
}

/**
 * Renderer reads VisualScene only. It does not own Point generation
 * and must not depend on Semantic or sampler types.
 */
export interface Renderer {
  id: string;
  render(scene: VisualScene, options?: RenderOptions): RenderOutput;
}
