import type { RenderOptions, Renderer } from "../types.ts";
import { createBeadArtRenderer } from "./bead/index.ts";
import { createCanvasRenderer } from "./CanvasRenderer.ts";
import { createParticleRenderer } from "./ParticleRenderer.ts";
import { createSvgRenderer } from "./SvgRenderer.ts";

const renderers = new Map<string, Renderer>();

export function registerRenderer(renderer: Renderer): void {
  renderers.set(renderer.id, renderer);
}

export function getRenderer(id = "svg"): Renderer {
  const renderer = renderers.get(id);
  if (!renderer) throw new Error(`Unknown renderer: ${id}`);
  return renderer;
}

let builtinsRegistered = false;

export function registerBuiltinRenderers(): void {
  if (builtinsRegistered) return;
  builtinsRegistered = true;
  registerRenderer(createSvgRenderer());
  registerRenderer(createBeadArtRenderer());
  registerRenderer(createCanvasRenderer());
  registerRenderer(createParticleRenderer());
}

export function createRenderer(id: string, options?: RenderOptions): Renderer {
  registerBuiltinRenderers();
  if (options?.renderer) return getRenderer(options.renderer);
  return getRenderer(id);
}
