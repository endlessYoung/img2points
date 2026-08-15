import type { HexColor, RenderOptions } from "../../types.ts";

export interface BeadArtParams {
  /** Number of bead columns. Rows follow canvas aspect. Default 20. */
  gridSize?: number;
  /** Limited bead colors. Default: presets/bead-palette.json */
  palette?: string[];
  /** Circle radius as a fraction of cell size. Default 0.45. */
  beadRadius?: number;
}

export interface BeadArtRenderOptions extends RenderOptions, BeadArtParams {}

export interface OccupiedBead {
  col: number;
  row: number;
  color: HexColor;
}
