import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { clamp, clamp01 } from "./geometry.ts";
import type { HexColor } from "../types.ts";

const require = createRequire(import.meta.url);
const { PNG } = require("pngjs") as {
  PNG: { sync: { read: (buffer: Buffer) => { width: number; height: number; data: Buffer } } };
};
const jpeg = require("jpeg-js") as {
  decode: (buffer: Buffer, options?: { useTArray?: boolean }) => {
    width: number;
    height: number;
    data: Uint8Array;
  };
};

export interface RasterImage {
  width: number;
  height: number;
  data: Uint8Array;
}

export function rgbToHex(r: number, g: number, b: number): HexColor {
  const hex = [r, g, b]
    .map((channel) => clamp(Math.round(channel), 0, 255).toString(16).padStart(2, "0"))
    .join("");
  return `#${hex.toUpperCase()}`;
}

export function loadRaster(path: string): RasterImage {
  const buffer = readFileSync(path);
  return decodeRaster(buffer);
}

export function decodeRaster(buffer: Buffer): RasterImage {
  if (buffer.length >= 8 && buffer[0] === 0x89 && buffer[1] === 0x50) {
    const png = PNG.sync.read(buffer);
    return { width: png.width, height: png.height, data: png.data };
  }
  if (buffer.length >= 2 && buffer[0] === 0xff && buffer[1] === 0xd8) {
    const jpg = jpeg.decode(buffer, { useTArray: true });
    return { width: jpg.width, height: jpg.height, data: jpg.data };
  }
  throw new Error("Unsupported image format. Use PNG or JPEG.");
}

function pixel(image: RasterImage, x: number, y: number): [number, number, number, number] {
  const px = clamp(x, 0, image.width - 1);
  const py = clamp(y, 0, image.height - 1);
  const i = (py * image.width + px) * 4;
  return [image.data[i] ?? 0, image.data[i + 1] ?? 0, image.data[i + 2] ?? 0, image.data[i + 3] ?? 255];
}

export function sampleRgba(image: RasterImage, u: number, v: number): [number, number, number, number] {
  const x = clamp01(u) * (image.width - 1);
  const y = clamp01(v) * (image.height - 1);
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const x1 = Math.min(x0 + 1, image.width - 1);
  const y1 = Math.min(y0 + 1, image.height - 1);
  const tx = x - x0;
  const ty = y - y0;
  const a = pixel(image, x0, y0);
  const b = pixel(image, x1, y0);
  const c = pixel(image, x0, y1);
  const d = pixel(image, x1, y1);
  const mix = (i: number) =>
    a[i] * (1 - tx) * (1 - ty) + b[i] * tx * (1 - ty) + c[i] * (1 - tx) * ty + d[i] * tx * ty;
  return [mix(0), mix(1), mix(2), mix(3)];
}

export function sampleHex(image: RasterImage, u: number, v: number): HexColor {
  const [r, g, b] = sampleRgba(image, u, v);
  return rgbToHex(r, g, b);
}

export function luminance(r: number, g: number, b: number): number {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function edgeAt(image: RasterImage, u: number, v: number): number {
  const sx = 1 / Math.max(1, image.width);
  const sy = 1 / Math.max(1, image.height);
  const lumAt = (x: number, y: number) => {
    const [r, g, b] = sampleRgba(image, x, y);
    return luminance(r, g, b);
  };
  const nw = lumAt(u - sx, v - sy);
  const n = lumAt(u, v - sy);
  const ne = lumAt(u + sx, v - sy);
  const w = lumAt(u - sx, v);
  const e = lumAt(u + sx, v);
  const sw = lumAt(u - sx, v + sy);
  const s = lumAt(u, v + sy);
  const se = lumAt(u + sx, v + sy);
  const gx = -nw + ne - 2 * w + 2 * e - sw + se;
  const gy = -nw - 2 * n - ne + sw + 2 * s + se;
  return clamp01(Math.hypot(gx, gy) / 255);
}

export function cornerFill(image: RasterImage): HexColor {
  return sampleHex(image, 0.01, 0.01);
}

export function averageCellHex(
  image: RasterImage,
  col: number,
  row: number,
  cols: number,
  rows: number,
): HexColor {
  const x0 = Math.floor((col / cols) * image.width);
  const x1 = Math.max(x0 + 1, Math.floor(((col + 1) / cols) * image.width));
  const y0 = Math.floor((row / rows) * image.height);
  const y1 = Math.max(y0 + 1, Math.floor(((row + 1) / rows) * image.height));
  let r = 0;
  let g = 0;
  let b = 0;
  let n = 0;
  for (let y = y0; y < y1; y += 1) {
    for (let x = x0; x < x1; x += 1) {
      const i = (y * image.width + x) * 4;
      r += image.data[i] ?? 0;
      g += image.data[i + 1] ?? 0;
      b += image.data[i + 2] ?? 0;
      n += 1;
    }
  }
  if (n === 0) return sampleHex(image, (col + 0.5) / cols, (row + 0.5) / rows);
  return rgbToHex(r / n, g / n, b / n);
}
