import type { Point } from "../../representation/visual-ir.ts";
import { visualDepth } from "../../representation/Point.ts";
import { clamp } from "../../utils/geometry.ts";
import { normalizeHex, snapToPalette } from "../../utils/palette.ts";
import type { OccupiedBead } from "./types.ts";

export function beadGridShape(width: number, height: number, gridSize: number): {
  cols: number;
  rows: number;
  cellW: number;
  cellH: number;
} {
  const cols = Math.max(1, Math.round(gridSize));
  const rows = Math.max(1, Math.round((cols * height) / width));
  return {
    cols,
    rows,
    cellW: width / cols,
    cellH: height / rows,
  };
}

export function snapPointsToBeadGrid(
  points: Point[],
  cols: number,
  rows: number,
  palette: string[],
): OccupiedBead[] {
  const cells = new Map<string, { votes: Map<string, number>; depth: number }>();

  for (const point of points) {
    const col = clamp(Math.floor(point.x * cols), 0, cols - 1);
    const row = clamp(Math.floor(point.y * rows), 0, rows - 1);
    const color = palette.length ? snapToPalette(point.color, palette) : normalizeHex(point.color);
    const key = `${col}:${row}`;
    let cell = cells.get(key);
    if (!cell) {
      cell = { votes: new Map(), depth: visualDepth(point) };
      cells.set(key, cell);
    }
    cell.votes.set(color, (cell.votes.get(color) ?? 0) + 1);
    if (visualDepth(point) >= cell.depth) cell.depth = visualDepth(point);
  }

  const beads: OccupiedBead[] = [];
  for (const [key, cell] of cells) {
    const sep = key.indexOf(":");
    const col = Number(key.slice(0, sep));
    const row = Number(key.slice(sep + 1));
    let best = "";
    let bestCount = -1;
    for (const [color, count] of cell.votes) {
      if (count > bestCount) {
        best = color;
        bestCount = count;
      }
    }
    beads.push({ col, row, color: best as OccupiedBead["color"] });
  }

  beads.sort((a, b) => a.row - b.row || a.col - b.col);
  return beads;
}
