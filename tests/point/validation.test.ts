import assert from "node:assert/strict";
import test from "node:test";
import { parsePointDocument } from "../../src/point-document.ts";
import { validatePointDocument } from "../../src/point-validator.ts";
import { createPoint } from "../../src/representation/visual-ir.ts";
import type { Point, PointDocument, PointShape } from "../../src/types.ts";

function basePoint(overrides: Partial<Point> = {}): Point {
  return {
    ...createPoint({
      id: "p0",
      x: 0.5,
      y: 0.5,
      size: 0.1,
      color: "#FF0000",
      opacity: 1,
      style: { depth: 0.5, rotation: 0, shape: "circle" },
    }),
    ...overrides,
  };
}

function baseDoc(overrides: Partial<PointDocument> = {}): PointDocument {
  return {
    version: "1.0",
    canvas: { width: 8, height: 8 },
    seed: 1,
    points: [basePoint()],
    ...overrides,
  };
}

test("rejects missing required point fields", () => {
  assert.throws(
    () => parsePointDocument(JSON.stringify({ version: "1.0", canvas: { width: 8, height: 8 }, seed: 1 })),
    /points\[\]/,
  );
  const doc = baseDoc();
  (doc.points[0] as { x?: number }).x = undefined;
  assert.throws(() => validatePointDocument(doc), /points\[0\]\.x/);
});

test("rejects out-of-range values", () => {
  assert.throws(() => validatePointDocument(baseDoc({ points: [basePoint({ x: 1.2 })] })), /points\[0\]\.x/);
  assert.throws(() => validatePointDocument(baseDoc({ points: [basePoint({ size: 0 })] })), /points\[0\]\.size/);
  assert.throws(() => validatePointDocument(baseDoc({ points: [basePoint({ opacity: -0.1 })] })), /points\[0\]\.opacity/);
  assert.throws(() => validatePointDocument(baseDoc({ points: [basePoint({ importance: 2 })] })), /points\[0\]\.importance/);
});

test("rejects invalid color and shape", () => {
  assert.throws(() => validatePointDocument(baseDoc({ points: [basePoint({ color: "red" })] })), /color/);
  assert.throws(
    () =>
      validatePointDocument(
        baseDoc({
          points: [basePoint({ style: { depth: 0.5, rotation: 0, shape: "triangle" as PointShape } })],
        }),
      ),
    /shape/,
  );
});

test("rejects empty region labels", () => {
  assert.throws(() => validatePointDocument(baseDoc({ points: [basePoint({ region: "" })] })), /region/);
});
