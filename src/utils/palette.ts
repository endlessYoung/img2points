import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { HexColor } from "../types.ts";
import type { Rng } from "../sampler/sampling.ts";

const HEX = /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/;

export function normalizeHex(color: string): HexColor {
  const value = color.trim();
  if (!HEX.test(value)) return "#888888";
  if (value.length === 4) {
    const r = value[1];
    const g = value[2];
    const b = value[3];
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return value.toUpperCase();
}

export function pickColor(palette: string[], rng: Rng): HexColor {
  if (!palette.length) return "#888888";
  const index = rng.int(0, palette.length);
  return normalizeHex(palette[index] ?? palette[0]);
}

export function hexToRgb(color: string): [number, number, number] {
  const hex = normalizeHex(color).slice(1);
  return [
    Number.parseInt(hex.slice(0, 2), 16),
    Number.parseInt(hex.slice(2, 4), 16),
    Number.parseInt(hex.slice(4, 6), 16),
  ];
}

export function snapToPalette(color: string, palette: string[]): HexColor {
  if (!palette.length) return normalizeHex(color);
  const [r, g, b] = hexToRgb(color);
  let best = normalizeHex(palette[0] ?? "#888888");
  let bestDist = Infinity;
  for (const candidate of palette) {
    const [cr, cg, cb] = hexToRgb(candidate);
    const dist = (r - cr) ** 2 + (g - cg) ** 2 + (b - cb) ** 2;
    if (dist < bestDist) {
      bestDist = dist;
      best = normalizeHex(candidate);
    }
  }
  return best;
}

export function loadBeadPalette(): HexColor[] {
  const file = join(dirname(fileURLToPath(import.meta.url)), "../../presets/bead-palette.json");
  const raw = JSON.parse(readFileSync(file, "utf8")) as string[];
  return raw.map((color) => normalizeHex(color));
}
