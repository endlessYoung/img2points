import type { PointDocument, RenderOptions } from "../types.ts";
import { toVisualScene } from "../representation/VisualScene.ts";
import { createSvgRenderer, getPreset } from "./SvgRenderer.ts";
import { registerBuiltinRenderers } from "./registry.ts";

registerBuiltinRenderers();

const svgRenderer = createSvgRenderer();

/** Convenience: SVG renderer as a string. Prefer Renderer.render(scene) for new code. */
export function render(scene: PointDocument, options: RenderOptions = {}): string {
  return svgRenderer.render(toVisualScene(scene), options).content;
}

export { getPreset, createSvgRenderer };
