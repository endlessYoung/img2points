import type { SamplingEngine } from "../core/types/sampling.ts";
import { createPointSampler } from "./PointSampler.ts";

export function createSamplingEngine(): SamplingEngine {
  return createPointSampler();
}
