/** Grid-pooling bead renderer. Kept internally; not exposed via CLI. */
import type { RenderOutput, Renderer, VisualScene } from "../../types.ts";
import { loadBeadPalette } from "../../utils/palette.ts";
import { beadGridShape, snapPointsToBeadGrid } from "./grid.ts";
import type { BeadArtParams, BeadArtRenderOptions } from "./types.ts";

export interface BeadArtRenderer extends Renderer {
  render(scene: VisualScene, options?: BeadArtRenderOptions): RenderOutput;
}

const DEFAULT_GRID_SIZE = 20;
const DEFAULT_BEAD_RADIUS = 0.45;

function fmt(value: number, digits = 2): string {
  return value.toFixed(digits);
}

function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function resolveParams(defaults: BeadArtParams, options: BeadArtRenderOptions): Required<BeadArtParams> {
  const gridSize = options.gridSize ?? defaults.gridSize ?? DEFAULT_GRID_SIZE;
  const beadRadius = options.beadRadius ?? defaults.beadRadius ?? DEFAULT_BEAD_RADIUS;
  const palette = options.palette ?? defaults.palette ?? loadBeadPalette();
  return {
    gridSize: Number.isFinite(gridSize) && gridSize > 0 ? gridSize : DEFAULT_GRID_SIZE,
    beadRadius: Number.isFinite(beadRadius) && beadRadius > 0 ? beadRadius : DEFAULT_BEAD_RADIUS,
    palette,
  };
}

export function createBeadArtRenderer(defaults: BeadArtParams = {}): BeadArtRenderer {
  return {
    id: "bead",
    render(scene: VisualScene, options: BeadArtRenderOptions = {}): RenderOutput {
      const params = resolveParams(defaults, options);
      const width = options.width ?? scene.canvas.width;
      const height = options.height ?? scene.canvas.height;
      const background = options.background ?? scene.canvas.background ?? "#111111";
      const { cols, rows, cellW, cellH } = beadGridShape(width, height, params.gridSize);
      const radius = params.beadRadius * Math.min(cellW, cellH);
      const beads = snapPointsToBeadGrid(scene.points, cols, rows, params.palette);
      const highlightR = radius * 0.28;
      const highlightOff = radius * 0.22;

      const glyphs = beads.map((bead) => {
        const cx = (bead.col + 0.5) * cellW;
        const cy = (bead.row + 0.5) * cellH;
        const fill = escapeXml(bead.color);
        return [
          `<g class="bead">`,
          `<circle class="bead-body" cx="${fmt(cx)}" cy="${fmt(cy)}" r="${fmt(radius)}" fill="${fill}"/>`,
          `<circle class="bead-highlight" cx="${fmt(cx - highlightOff)}" cy="${fmt(cy - highlightOff)}" r="${fmt(highlightR)}" fill="#FFFFFF" opacity="0.42"/>`,
          `</g>`,
        ].join("");
      });

      const content = [
        `<?xml version="1.0" encoding="UTF-8"?>`,
        `<svg xmlns="http://www.w3.org/2000/svg" width="${fmt(width, 0)}" height="${fmt(height, 0)}" viewBox="0 0 ${fmt(width, 0)} ${fmt(height, 0)}">`,
        `<rect width="100%" height="100%" fill="${escapeXml(background)}"/>`,
        ...glyphs,
        `</svg>`,
      ].join("");

      return {
        kind: "svg",
        mimeType: "image/svg+xml",
        content,
      };
    },
  };
}
