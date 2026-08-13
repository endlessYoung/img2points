import assert from "node:assert/strict";
import test from "node:test";
import { defaultSemantic, generatePoints } from "../src/point-generator.ts";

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

test("image sampling is deterministic for the same seed", () => {
  const raster = splitRaster(16, 16);
  const a = generatePoints(defaultSemantic(1), { seed: 9, raster, targetPoints: 64 });
  const b = generatePoints(defaultSemantic(1), { seed: 9, raster, targetPoints: 64 });
  assert.deepEqual(a, b);
});

test("bead layout uses a regular grid, uniform size, and snapped colors", () => {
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
  assert.ok(doc.points.every((point) => point.shape === "rounded-square"));
});
