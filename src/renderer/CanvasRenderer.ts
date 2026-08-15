import type { RenderOutput, Renderer, VisualScene, RenderOptions } from "../types.ts";

export function createCanvasRenderer(): Renderer {
  return {
    id: "canvas",
    render(_scene: VisualScene, _options?: RenderOptions): RenderOutput {
      throw new Error("Canvas renderer is not implemented yet");
    },
  };
}
