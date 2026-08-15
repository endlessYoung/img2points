import type { Renderer } from "./types.ts";

const renderers = new Map<string, Renderer>();

export function registerRenderer(renderer: Renderer): void {
  renderers.set(renderer.id, renderer);
}

export function getRenderer(id = "svg"): Renderer {
  const renderer = renderers.get(id);
  if (!renderer) throw new Error(`Unknown renderer: ${id}`);
  return renderer;
}
