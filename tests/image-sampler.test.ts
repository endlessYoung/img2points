import assert from "node:assert/strict";
import test from "node:test";
import { defaultSemantic, generatePoints } from "../src/point-generator.ts";
import { visualShape } from "../src/representation/visual-ir.ts";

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

test("image sampling keeps left/right colors from pixels", () => {
  const raster = splitRaster(32, 32);
  const doc = generatePoints(defaultSemantic(1), {
    seed: 3,
    raster,
    targetPoints: 256,
  });
  const left = doc.points.filter((point) => point.x < 0.4);
  const right = doc.points.filter((point) => point.x > 0.6);
  assert.ok(left.length > 20);
  assert.ok(right.length > 20);
  assert.ok(left.every((point) => point.color.startsWith("#D") || point.color.startsWith("#C") || point.color.startsWith("#E")));
  assert.ok(right.every((point) => point.color.startsWith("#1") || point.color.startsWith("#14") || point.color.startsWith("#0")));
});

test("image palette overlay does not replace sampled pixel colors", () => {
  const raster = splitRaster(32, 32);
  const overlay = defaultSemantic(1);
  overlay.regions[0]!.palette = ["#00FF00"];
  const doc = generatePoints(overlay, {
    seed: 3,
    raster,
    targetPoints: 256,
  });
  assert.ok(doc.points.every((point) => point.color !== "#00FF00"));
});

test("image sampling is deterministic for the same seed", () => {
  const raster = splitRaster(16, 16);
  const a = generatePoints(defaultSemantic(1), { seed: 9, raster, targetPoints: 64 });
  const b = generatePoints(defaultSemantic(1), { seed: 9, raster, targetPoints: 64 });
  assert.deepEqual(a, b);
});

test("bead layout uses a regular grid, uniform size, and cell-center pixel colors", () => {
  const raster = splitRaster(32, 32);
  const doc = generatePoints(defaultSemantic(1), {
    seed: 1,
    raster,
    layout: "bead",
    targetPoints: 64,
  });
  assert.equal(doc.points.length, 64);
  const xs = [...new Set(doc.points.map((point) => point.x))];
  const ys = [...new Set(doc.points.map((point) => point.y))];
  assert.equal(xs.length, 8);
  assert.equal(ys.length, 8);
  assert.ok(doc.points.every((point) => point.size === doc.points[0]?.size));
  assert.ok(doc.points.every((point) => visualShape(point) === "rounded-square"));
  const left = doc.points.filter((point) => point.x < 0.4);
  const right = doc.points.filter((point) => point.x > 0.6);
  assert.ok(left.length > 0 && left.every((point) => point.color === "#DC1E1E"));
  assert.ok(right.length > 0 && right.every((point) => point.color === "#1428D2"));
});

function overlayPatch(type: "mass" | "detail", density: number, importance: number) {
  const semantic = defaultSemantic(1);
  semantic.composition = { center: [0.2, 0.2], scale: 0.5 };
  semantic.regions = [
    {
      id: "patch",
      type,
      bbox: [0.2, 0.2, 0.6, 0.6],
      density,
      importance,
      palette: ["#00FF00"],
      shape: "rect",
    },
  ];
  return semantic;
}

test("scatter detail overlay adds more points than the same-area mass", () => {
  const raster = splitRaster(32, 32);
  const mass = generatePoints(overlayPatch("mass", 0.9, 1), {
    seed: 5,
    raster,
    layout: "scatter",
    targetPoints: 256,
  });
  const detail = generatePoints(overlayPatch("detail", 0.9, 1), {
    seed: 5,
    raster,
    layout: "scatter",
    targetPoints: 256,
  });
  assert.ok(detail.points.length > mass.points.length);
});

test("scatter detail density increases extra points", () => {
  const raster = splitRaster(32, 32);
  const sparse = generatePoints(overlayPatch("detail", 0.1, 1), {
    seed: 5,
    raster,
    layout: "scatter",
    targetPoints: 256,
  });
  const dense = generatePoints(overlayPatch("detail", 1, 1), {
    seed: 5,
    raster,
    layout: "scatter",
    targetPoints: 256,
  });
  assert.ok(dense.points.length > sparse.points.length);
});

test("scatter ignores composition from semantic overlay", () => {
  const raster = splitRaster(16, 16);
  const identity = defaultSemantic(1);
  const shifted = overlayPatch("mass", 0.5, 0.5);
  const a = generatePoints(identity, { seed: 2, raster, layout: "scatter", targetPoints: 64 });
  const b = generatePoints(shifted, { seed: 2, raster, layout: "scatter", targetPoints: 64 });
  assert.equal(a.points.length, b.points.length);
  for (let i = 0; i < a.points.length; i += 1) {
    assert.equal(a.points[i]?.x, b.points[i]?.x);
    assert.equal(a.points[i]?.y, b.points[i]?.y);
  }
});

test("bead layout ignores region overlay", () => {
  const raster = splitRaster(16, 16);
  const a = generatePoints(defaultSemantic(1), { seed: 2, raster, layout: "bead", targetPoints: 64 });
  const b = generatePoints(overlayPatch("detail", 1, 1), { seed: 2, raster, layout: "bead", targetPoints: 64 });
  assert.equal(a.points.length, b.points.length);
  assert.deepEqual(
    a.points.map((point) => [point.x, point.y, point.color]),
    b.points.map((point) => [point.x, point.y, point.color]),
  );
});
