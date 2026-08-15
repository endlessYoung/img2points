import assert from "node:assert/strict";
import test from "node:test";
import { PRESET_LAYOUT_DEFAULT_WARNING, resolveLayout } from "../src/layout.ts";
import { defaultSemantic, generateBeadGrid, generatePoints, generateScatterPoints } from "../src/point-generator.ts";
import { visualShape } from "../src/representation/visual-ir.ts";
import {
  COMPOSITION_IMAGE_WARNING,
  LAYOUT_WITHOUT_IMAGE_WARNING,
  warnSemanticUsage,
} from "../src/semantic-usage.ts";

function splitRaster(width: number, height: number) {
  const data = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const i = (y * width + x) * 4;
      const left = x < width / 2;
      data[i] = left ? 220 : 20;
      data[i + 1] = left ? 30 : 40;
      data[i + 2] = left ? 30 : 210;
      data[i + 3] = 255;
    }
  }
  return { width, height, data };
}

test("explicit layout wins over bead preset", () => {
  assert.equal(resolveLayout({ preset: "bead", layout: "scatter" }), "scatter");
  assert.equal(resolveLayout({ preset: "dot", layout: "bead" }), "bead");
});

test("omitted layout still defaults bead preset to bead layout with a warning", () => {
  const warnings: string[] = [];
  assert.equal(
    resolveLayout({
      preset: "bead",
      warn: (message) => warnings.push(message),
    }),
    "bead",
  );
  assert.deepEqual(warnings, [PRESET_LAYOUT_DEFAULT_WARNING]);
});

test("omitted layout defaults non-bead presets to scatter without warning", () => {
  const warnings: string[] = [];
  const warn = (message: string) => warnings.push(message);
  assert.equal(resolveLayout({ preset: "dot", warn }), "scatter");
  assert.equal(resolveLayout({ preset: "default", warn }), "scatter");
  assert.equal(warnings.length, 0);
});

test("preset bead with explicit scatter layout differs from default bead layout", () => {
  const raster = splitRaster(32, 32);
  const semantic = defaultSemantic(1);
  const scatterLayout = resolveLayout({ preset: "bead", layout: "scatter" });
  const defaultLayout = resolveLayout({ preset: "bead" });
  const scatter = generatePoints(semantic, {
    seed: 1,
    raster,
    layout: scatterLayout,
    targetPoints: 64,
  });
  const bead = generatePoints(semantic, {
    seed: 1,
    raster,
    layout: defaultLayout,
    targetPoints: 64,
  });
  assert.equal(scatterLayout, "scatter");
  assert.equal(defaultLayout, "bead");
  assert.notEqual(scatter.points.length, bead.points.length);
  assert.notEqual(JSON.stringify(scatter.points.map((p) => [p.x, p.y])), JSON.stringify(bead.points.map((p) => [p.x, p.y])));
});

test("scatter and bead generators stay independent entry points", () => {
  const raster = splitRaster(16, 16);
  const scatter = generateScatterPoints(raster, defaultSemantic(1), { seed: 4, targetPoints: 64 });
  const bead = generateBeadGrid(raster, { seed: 4, targetPoints: 64 });
  assert.ok(scatter.points.length > 0);
  assert.equal(bead.points.length, 64);
  assert.ok(bead.points.every((point) => visualShape(point) === "rounded-square"));
  assert.ok(scatter.points.every((point) => visualShape(point) === "circle"));
});

test("warns that composition is ignored on the image path", () => {
  const warnings: string[] = [];
  warnSemanticUsage({
    hasImage: true,
    layout: "scatter",
    composition: { center: [0.5, 0.48], scale: 0.96 },
    warn: (message) => warnings.push(message),
  });
  assert.deepEqual(warnings, [COMPOSITION_IMAGE_WARNING]);
});

test("does not warn for identity composition on the image path", () => {
  const warnings: string[] = [];
  warnSemanticUsage({
    hasImage: true,
    layout: "scatter",
    composition: { center: [0.5, 0.5], scale: 1 },
    warn: (message) => warnings.push(message),
  });
  assert.equal(warnings.length, 0);
});

test("warns that layout is ignored without an image", () => {
  const warnings: string[] = [];
  warnSemanticUsage({
    hasImage: false,
    layout: "bead",
    warn: (message) => warnings.push(message),
  });
  assert.deepEqual(warnings, [LAYOUT_WITHOUT_IMAGE_WARNING]);
});
