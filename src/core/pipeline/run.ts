import { createPassthroughAnalyzer } from "../../analyzer/passthrough.ts";
import { createSamplingEngine } from "../../sampler/engine.ts";
import { loadRaster } from "../../utils/image.ts";
import { render } from "../../renderer/svg-renderer.ts";
import type { GenerateOptions, RenderOptions, SemanticDocument } from "../types/index.ts";
import type { PointDocument } from "../../representation/visual-ir.ts";

export interface PipelineInput {
  image?: string;
  raster?: GenerateOptions["raster"];
  semantic?: SemanticDocument;
  generate?: GenerateOptions;
  render?: RenderOptions;
}

export interface PipelineResult {
  semantic: SemanticDocument;
  points: PointDocument;
  svg?: string;
}

/**
 * Image → Semantic Analysis → Visual IR → Sampling Engine → Renderer
 *
 * Analyzer and sampler are injectable later; defaults match today's CLI behavior.
 */
export function runPipeline(input: PipelineInput): PipelineResult {
  const raster = input.raster ?? (input.image ? loadRaster(input.image) : undefined);
  const analyzer = createPassthroughAnalyzer();
  const sampler = createSamplingEngine();
  const semantic = analyzer.analyze({
    image: raster,
    semantic: input.semantic,
  });
  const points = sampler.sample(semantic, {
    ...input.generate,
    image: input.image,
    raster,
  });
  const svg = input.render ? render(points, input.render) : undefined;
  return { semantic, points, svg };
}
