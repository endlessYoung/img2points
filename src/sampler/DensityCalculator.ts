import { clamp01 } from "../utils/geometry.ts";
import type { DensityMode, SamplingField } from "../core/types/sampling.ts";

export interface DensityCalculator {
  weight(x: number, y: number): number;
  /** Expected extra samples on top of the covering grid. Background stays near 0. */
  extraIntensity(x: number, y: number): number;
}

export function createDensityCalculator(input: {
  field: SamplingField;
  densityMode: DensityMode;
  preserveEdges: boolean;
  edgeAt?: (x: number, y: number) => number;
}): DensityCalculator {
  return {
    weight(x: number, y: number) {
      if (input.densityMode === "uniform") return 1;
      const importance = clamp01(input.field.getImportance(x, y));
      const density = clamp01(input.field.getDensity(x, y));
      let weight = Math.max(0.05, importance) * (0.35 + 0.65 * Math.max(density, 0.15));
      if (input.preserveEdges && input.edgeAt) {
        weight *= 1 + input.edgeAt(x, y) * 1.8;
      }
      return weight;
    },
    extraIntensity(x: number, y: number) {
      if (input.densityMode === "uniform") return 0;
      const importance = clamp01(input.field.getImportance(x, y));
      const density = clamp01(input.field.getDensity(x, y));
      const edge = input.preserveEdges && input.edgeAt ? clamp01(input.edgeAt(x, y)) : 0;
      const lift = Math.max(0, importance - 0.35);
      return lift * 2.6 + lift * density * 0.9 + edge * (0.35 + 1.1 * importance);
    },
  };
}

export function extraSampleCount(intensity: number, random: () => number): number {
  const capped = Math.min(4, Math.max(0, intensity));
  const whole = Math.floor(capped);
  return whole + (random() < capped - whole ? 1 : 0);
}
