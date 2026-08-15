import type { RenderOutput, Renderer, VisualScene, RenderOptions } from "../types.ts";

export function createParticleRenderer(): Renderer {
  return {
    id: "particle",
    render(_scene: VisualScene, _options?: RenderOptions): RenderOutput {
      throw new Error("Particle renderer is not implemented yet");
    },
  };
}
