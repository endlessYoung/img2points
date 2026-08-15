/**
 * Internal pooling demo (not a public CLI path).
 * Image → Visual Point IR → grid-pooled circular beads.
 *
 *   npx tsx examples/bead-art/demo.ts [image] [out.svg]
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { defaultSemantic, generatePoints } from "../../src/sampler/point-generator.ts";
import { createBeadArtRenderer } from "../../src/renderer/bead/index.ts";
import { loadBeadPalette } from "../../src/utils/palette.ts";
import { svgToPng } from "../../src/renderer/svg-to-png.ts";
import { loadRaster } from "../../src/utils/image.ts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const image = resolve(process.argv[2] ?? resolve(root, "examples/portrait-reference.png"));
const outSvg = resolve(process.argv[3] ?? resolve(root, "out/bead-art.svg"));
const outPng = outSvg.replace(/\.svg$/i, ".png");

const raster = loadRaster(image);
const scene = generatePoints(defaultSemantic(raster.width / raster.height), {
  image,
  seed: 42,
  width: 800,
  layout: "bead",
});

const svg = createBeadArtRenderer().render(scene, {
  gridSize: 20,
  palette: loadBeadPalette(),
  beadRadius: 0.45,
  background: "#111111",
}).content;

mkdirSync(dirname(outSvg), { recursive: true });
writeFileSync(outSvg, svg, "utf8");
svgToPng(svg, outPng, 800);
console.log(`wrote ${outSvg}`);
console.log(`wrote ${outPng}`);
