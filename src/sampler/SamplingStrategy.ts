import type { DensityMode, GenerateOptions } from "../core/types/sampling.ts";

export type { DensityMode };

export interface SamplingStrategy {
  densityMode: DensityMode;
  totalPoints: number;
  preserveEdges: boolean;
}

export function resolveSamplingConfig(options: GenerateOptions, fallbackTotal: number): SamplingStrategy {
  const densityMode = options.densityMode ?? "uniform";
  if (densityMode !== "uniform" && densityMode !== "semantic") {
    throw new Error(`Unknown densityMode: ${String(densityMode)}. Use uniform|semantic`);
  }
  const total = options.totalPoints ?? options.targetPoints ?? fallbackTotal;
  if (typeof total !== "number" || !Number.isFinite(total) || total < 1) {
    throw new Error("totalPoints must be a positive number");
  }
  return {
    densityMode,
    totalPoints: Math.max(1, Math.round(total)),
    preserveEdges: options.preserveEdges ?? true,
  };
}

export function resolvePointBudget(options: GenerateOptions, fallback: number): number {
  return resolveSamplingConfig(options, fallback).totalPoints;
}

/** Largest-remainder allocation so counts sum to `total`. */
export function allocateCounts(weights: number[], total: number): number[] {
  const n = weights.length;
  const counts = Array.from({ length: n }, () => 0);
  if (n === 0 || total <= 0) return counts;

  const safe = weights.map((weight) => (Number.isFinite(weight) && weight > 0 ? weight : 0));
  const sum = safe.reduce((acc, weight) => acc + weight, 0);
  if (sum <= 0) {
    const base = Math.floor(total / n);
    let rem = total - base * n;
    for (let i = 0; i < n; i += 1) {
      counts[i] = base + (rem > 0 ? 1 : 0);
      rem -= 1;
    }
    return counts;
  }

  const raw = safe.map((weight) => (weight / sum) * total);
  let assigned = 0;
  for (let i = 0; i < n; i += 1) {
    counts[i] = Math.floor(raw[i] ?? 0);
    assigned += counts[i] ?? 0;
  }
  const order = raw
    .map((value, index) => ({ index, frac: value - Math.floor(value) }))
    .sort((a, b) => b.frac - a.frac);
  let rem = total - assigned;
  for (let i = 0; i < rem; i += 1) {
    const index = order[i % order.length]?.index ?? 0;
    counts[index] = (counts[index] ?? 0) + 1;
  }
  return counts;
}
