import type { PointDocument } from "../types.ts";

export interface InspectReport {
  pointCount: number;
  regionCount: number;
  regions: Record<string, number>;
  layers: Record<string, number>;
  untagged: number;
  density: {
    overall: number;
    occupancy: number[];
  };
}

export function inspectPointDocument(doc: PointDocument): InspectReport {
  const regions: Record<string, number> = {};
  const layers: Record<string, number> = {};
  let untagged = 0;
  const occupancy = Array.from({ length: 64 }, () => 0);

  for (const point of doc.points) {
    if (point.region) regions[point.region] = (regions[point.region] ?? 0) + 1;
    else untagged += 1;
    if (point.layer) layers[point.layer] = (layers[point.layer] ?? 0) + 1;
    const col = Math.min(7, Math.max(0, Math.floor(point.x * 8)));
    const row = Math.min(7, Math.max(0, Math.floor(point.y * 8)));
    occupancy[row * 8 + col] += 1;
  }

  return {
    pointCount: doc.points.length,
    regionCount: Object.keys(regions).length,
    regions,
    layers,
    untagged,
    density: {
      overall: doc.points.length,
      occupancy,
    },
  };
}
