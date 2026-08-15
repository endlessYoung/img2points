export interface Rng {
  next(): number;
  float(min?: number, max?: number): number;
  int(min: number, maxExclusive: number): number;
}

export function createRng(seed: number): Rng {
  let state = seed >>> 0;
  if (state === 0) state = 1;

  const next = (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  return {
    next,
    float(min = 0, max = 1) {
      return min + next() * (max - min);
    },
    int(min: number, maxExclusive: number) {
      if (maxExclusive <= min) return min;
      return min + Math.floor(next() * (maxExclusive - min));
    },
  };
}

export interface Sample2 {
  x: number;
  y: number;
}

export function jitteredGrid(
  bbox: [number, number, number, number],
  count: number,
  jitter: number,
  rng: Rng,
): Sample2[] {
  if (count <= 0) return [];
  const [x, y, w, h] = bbox;
  if (w <= 0 || h <= 0) return [];

  const ratio = w / h;
  const cols = Math.max(1, Math.round(Math.sqrt(count * ratio)));
  const rows = Math.max(1, Math.ceil(count / cols));
  const cellW = w / cols;
  const cellH = h / rows;
  const points: Sample2[] = [];

  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      if (points.length >= count) break;
      const jx = rng.float(-0.5, 0.5) * jitter;
      const jy = rng.float(-0.5, 0.5) * jitter;
      points.push({
        x: x + (col + 0.5 + jx) * cellW,
        y: y + (row + 0.5 + jy) * cellH,
      });
    }
  }

  return points;
}

export function sampleEllipseFill(
  bbox: [number, number, number, number],
  count: number,
  jitter: number,
  rng: Rng,
): Sample2[] {
  const target = Math.ceil(count / (Math.PI / 4));
  return jitteredGrid(bbox, target, jitter, rng).filter((p) => {
    const [cx, cy] = [bbox[0] + bbox[2] / 2, bbox[1] + bbox[3] / 2];
    const rx = bbox[2] / 2;
    const ry = bbox[3] / 2;
    if (rx <= 0 || ry <= 0) return false;
    const nx = (p.x - cx) / rx;
    const ny = (p.y - cy) / ry;
    return nx * nx + ny * ny <= 1;
  }).slice(0, count);
}

export function sampleRectFill(
  bbox: [number, number, number, number],
  count: number,
  jitter: number,
  rng: Rng,
): Sample2[] {
  return jitteredGrid(bbox, count, jitter, rng);
}

export function sampleEllipseEdge(
  bbox: [number, number, number, number],
  count: number,
  jitter: number,
  rng: Rng,
): Sample2[] {
  if (count <= 0) return [];
  const cx = bbox[0] + bbox[2] / 2;
  const cy = bbox[1] + bbox[3] / 2;
  const rx = bbox[2] / 2;
  const ry = bbox[3] / 2;
  const points: Sample2[] = [];
  for (let i = 0; i < count; i += 1) {
    const t = (i / count) * Math.PI * 2 + rng.float(-0.15, 0.15) * jitter;
    const radial = 1 + rng.float(-0.04, 0.04) * jitter;
    points.push({
      x: cx + Math.cos(t) * rx * radial,
      y: cy + Math.sin(t) * ry * radial,
    });
  }
  return points;
}
