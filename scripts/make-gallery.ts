import { readFileSync } from "node:fs";
import { svgToPng } from "../src/svg-to-png.ts";

function dataUri(path: string): string {
  const buf = readFileSync(path);
  const jpeg = buf[0] === 0xff && buf[1] === 0xd8;
  const mime = jpeg ? "image/jpeg" : "image/png";
  return `data:${mime};base64,${buf.toString("base64")}`;
}

const original = dataUri("examples/portrait-reference.png");
const bead = dataUri("examples/portrait.png");
const dot = dataUri("examples/portrait-dot.png");

const cardW = 360;
const cardH = 536;
const gap = 28;
const padX = 48;
const padTop = 88;
const padBottom = 56;
const width = padX * 2 + cardW * 3 + gap * 2;
const height = padTop + cardH + 44 + padBottom;

const cards = [
  { href: original, label: "Original", x: padX },
  { href: bead, label: "Bead", x: padX + cardW + gap },
  { href: dot, label: "Dot", x: padX + (cardW + gap) * 2 },
];

const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <rect width="${width}" height="${height}" fill="#09090B"/>
  <text x="${width / 2}" y="42" text-anchor="middle" fill="#f8fafc" font-family="Inter, ui-sans-serif, system-ui, sans-serif" font-size="22" font-weight="700">Original → Bead → Dot</text>
  <text x="${width / 2}" y="66" text-anchor="middle" fill="#94a3b8" font-family="Inter, ui-sans-serif, system-ui, sans-serif" font-size="13">Same photo · same seed · different presets</text>
  ${cards
    .map(
      (c) => `
  <rect x="${c.x - 8}" y="${padTop - 8}" width="${cardW + 16}" height="${cardH + 52}" rx="18" fill="#111827" stroke="#1e293b"/>
  <image href="${c.href}" x="${c.x}" y="${padTop}" width="${cardW}" height="${cardH}" preserveAspectRatio="xMidYMid slice"/>
  <text x="${c.x + cardW / 2}" y="${padTop + cardH + 28}" text-anchor="middle" fill="#e2e8f0" font-family="Inter, ui-sans-serif, system-ui, sans-serif" font-size="14" font-weight="600">${c.label}</text>`,
    )
    .join("")}
</svg>`;

svgToPng(svg, "examples/gallery-portrait.png", width);
console.log("wrote examples/gallery-portrait.png", width, height);
