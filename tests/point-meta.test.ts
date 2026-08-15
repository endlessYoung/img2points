import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { GENERATOR_ID, parsePointDocument, resolveRenderPreset } from "../src/point-document.ts";
import { defaultSemantic, generatePoints } from "../src/point-generator.ts";
import { render } from "../src/svg-renderer.ts";
import type { SemanticDocument } from "../src/types.ts";

const root = dirname(fileURLToPath(import.meta.url));

function loadExample(): SemanticDocument {
  return JSON.parse(readFileSync(join(root, "../examples/semantic.json"), "utf8")) as SemanticDocument;
}

function splitRaster(width: number, height: number) {
  const data = new Uint8Array(width * height * 4);
  data.fill(255);
  return { width, height, data };
}

test("region generation writes palette meta without changing point fields", () => {
  const doc = generatePoints(loadExample(), { seed: 42 });
  assert.deepEqual(doc.meta, {
    layout: "region",
    colorSource: "palette",
    generator: GENERATOR_ID,
  });
  const keys = Object.keys(doc.points[0] ?? {});
  assert.deepEqual(keys, ["id", "x", "y", "color", "size", "opacity", "layer", "semantic", "region", "importance", "style"]);
  assert.equal(typeof doc.points[0]?.region, "string");
});

test("scatter image generation records pixel color source", () => {
  const doc = generatePoints(defaultSemantic(1), {
    seed: 1,
    raster: splitRaster(8, 8),
    layout: "scatter",
    targetPoints: 64,
  });
  assert.equal(doc.meta?.layout, "scatter");
  assert.equal(doc.meta?.colorSource, "pixel");
});

test("bead grid records snapped palette and still stores unused seed", () => {
  const doc = generatePoints(defaultSemantic(1), {
    seed: 99,
    raster: splitRaster(8, 8),
    layout: "bead",
    targetPoints: 64,
  });
  assert.equal(doc.meta?.layout, "bead");
  assert.equal(doc.meta?.colorSource, "snapped-palette");
  assert.equal(doc.seed, 99);
});

test("legacy point json without meta still renders", () => {
  const raw = readFileSync(join(root, "../examples/portrait-points.json"), "utf8");
  const doc = parsePointDocument(raw);
  assert.equal(doc.meta, undefined);
  const svg = render(doc, { preset: "bead", width: 80, height: 80 });
  assert.match(svg, /<svg /);
  assert.match(svg, /data-cx=/);
});

test("from-points uses bead preset from meta only when --preset is omitted", () => {
  assert.equal(resolveRenderPreset(undefined, { layout: "bead", colorSource: "snapped-palette", generator: GENERATOR_ID }), "bead");
  assert.equal(resolveRenderPreset("dot", { layout: "bead", colorSource: "snapped-palette", generator: GENERATOR_ID }), "dot");
  assert.equal(resolveRenderPreset(undefined, undefined), "default");
  assert.equal(resolveRenderPreset(undefined, { layout: "scatter", colorSource: "pixel", generator: GENERATOR_ID }), "default");
});
