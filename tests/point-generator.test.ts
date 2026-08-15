import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { generatePoints } from "../src/point-generator.ts";
import type { SemanticDocument } from "../src/types.ts";

const root = dirname(fileURLToPath(import.meta.url));

function loadExample(): SemanticDocument {
  return JSON.parse(readFileSync(join(root, "../examples/semantic.json"), "utf8")) as SemanticDocument;
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

test("same seed produces identical point json", () => {
  const semantic = loadExample();
  const a = generatePoints(semantic, { seed: 42 });
  const b = generatePoints(semantic, { seed: 42 });
  assert.deepEqual(a, b);
});

test("different seeds change point positions", () => {
  const semantic = loadExample();
  const a = generatePoints(semantic, { seed: 1 });
  const b = generatePoints(semantic, { seed: 2 });
  assert.notEqual(JSON.stringify(a.points), JSON.stringify(b.points));
});

test("higher density increases point count", () => {
  const low = clone(loadExample());
  const high = clone(loadExample());
  for (const region of low.regions) region.density = 0.2;
  for (const region of high.regions) region.density = 0.9;
  const lowPoints = generatePoints(low, { seed: 7 });
  const highPoints = generatePoints(high, { seed: 7 });
  assert.ok(highPoints.points.length > lowPoints.points.length);
});

test("point colors come from region palettes", () => {
  const semantic = loadExample();
  const allowed = new Set(
    [
      ...(semantic.background?.palette ?? []),
      ...semantic.regions.flatMap((region) => region.palette),
    ].map((color) => color.toUpperCase()),
  );
  const doc = generatePoints(semantic, { seed: 42 });
  assert.ok(doc.points.length > 100);
  for (const point of doc.points) {
    assert.ok(allowed.has(point.color), `unexpected color ${point.color}`);
  }
});

test("changing palette changes colors", () => {
  const original = loadExample();
  const recolored = clone(original);
  for (const region of recolored.regions) region.palette = ["#112233"];
  if (recolored.background) recolored.background.palette = ["#112233"];
  const a = generatePoints(original, { seed: 42 });
  const b = generatePoints(recolored, { seed: 42 });
  assert.ok(a.points.some((point) => point.color !== "#112233"));
  assert.ok(b.points.every((point) => point.color === "#112233"));
});

test("canvas pixel size does not change normalized composition", () => {
  const semantic = loadExample();
  const a = generatePoints(semantic, { seed: 42, width: 400, height: 400 });
  const b = generatePoints(semantic, { seed: 42, width: 1600, height: 1600 });
  assert.equal(a.points.length, b.points.length);
  for (let i = 0; i < a.points.length; i += 1) {
    assert.equal(a.points[i]?.x, b.points[i]?.x);
    assert.equal(a.points[i]?.y, b.points[i]?.y);
    assert.equal(a.points[i]?.size, b.points[i]?.size);
  }
});

test("coordinates stay in 0-1", () => {
  const doc = generatePoints(loadExample(), { seed: 42 });
  for (const point of doc.points) {
    assert.ok(point.x >= 0 && point.x <= 1);
    assert.ok(point.y >= 0 && point.y <= 1);
    assert.ok(point.size > 0 && point.size <= 1);
  }
});

test("composition scale changes region-path positions", () => {
  const original = loadExample();
  const scaled = clone(original);
  scaled.composition = { center: [0.5, 0.5], scale: 0.6 };
  const a = generatePoints(original, { seed: 42 });
  const b = generatePoints(scaled, { seed: 42 });
  assert.equal(a.points.length, b.points.length);
  assert.notEqual(JSON.stringify(a.points.map((p) => [p.x, p.y])), JSON.stringify(b.points.map((p) => [p.x, p.y])));
});
