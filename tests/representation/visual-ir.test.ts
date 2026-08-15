import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import {
  createPoint,
  inferVisualSemantic,
  liftPoint,
  toVisualScene,
  visualDepth,
  visualShape,
} from "../../src/representation/visual-ir.ts";
import { parsePointDocument } from "../../src/point-document.ts";
import { defaultSemantic, generatePoints } from "../../src/point-generator.ts";
import { validatePointDocument } from "../../src/point-validator.ts";
import type { SemanticDocument } from "../../src/types.ts";

const root = dirname(fileURLToPath(import.meta.url));

function loadExample(): SemanticDocument {
  return JSON.parse(readFileSync(join(root, "../../examples/semantic.json"), "utf8")) as SemanticDocument;
}

test("canonical point carries visual semantics instead of renderer primitives", () => {
  const point = createPoint({
    id: "p0",
    x: 0.4,
    y: 0.5,
    color: "#AABBCC",
    size: 0.02,
    opacity: 0.9,
    layer: "detail",
    semantic: "eye",
    region: "left-eye",
    importance: 0.95,
    style: { shape: "circle", rotation: 12, depth: 0.8 },
  });
  assert.equal(point.id, "p0");
  assert.equal(point.semantic, "eye");
  assert.equal(point.region, "left-eye");
  assert.equal(point.importance, 0.95);
  assert.equal(point.style.shape, "circle");
  assert.equal(visualShape(point), "circle");
  assert.equal(visualDepth(point), 0.8);
  assert.equal("depth" in point, false);
  assert.equal("shape" in point, false);
  assert.equal("weight" in point, false);
  validatePointDocument({
    version: "1.0",
    canvas: { width: 10, height: 10 },
    seed: 1,
    points: [point],
  });
});

test("legacy flat point json lifts into Visual IR", () => {
  const lifted = liftPoint(
    {
      x: 0.1,
      y: 0.2,
      size: 0.05,
      color: "#112233",
      opacity: 1,
      depth: 0.72,
      rotation: 8,
      shape: "rounded-square",
      region: "face",
      layer: "detail",
      weight: 0.9,
    },
    3,
  );
  assert.equal(lifted.id, "p3");
  assert.equal(lifted.region, "face");
  assert.equal(lifted.importance, 0.9);
  assert.equal(lifted.style.depth, 0.72);
  assert.equal(lifted.style.rotation, 8);
  assert.equal(lifted.style.shape, "rounded-square");
  assert.equal("depth" in lifted, false);
  assert.equal("weight" in lifted, false);
});

test("toVisualScene is idempotent and is the only renderer input", () => {
  const scene = toVisualScene({
    version: "1.0",
    canvas: { width: 8, height: 8 },
    seed: 1,
    points: [
      {
        x: 0.5,
        y: 0.5,
        size: 0.1,
        color: "#FF0000",
        opacity: 1,
        depth: 0.5,
        rotation: 0,
        shape: "circle",
      },
    ],
  });
  assert.deepEqual(toVisualScene(scene), scene);
  assert.equal(scene.points[0]?.id, "p0");
  assert.equal(scene.points[0]?.style.shape, "circle");
});

test("inferVisualSemantic maps object class from region identity", () => {
  assert.equal(inferVisualSemantic("left-eye"), "eye");
  assert.equal(inferVisualSemantic("face"), "face");
  assert.equal(inferVisualSemantic("hair-left"), "hair");
  assert.equal(inferVisualSemantic("background"), "background");
  assert.equal(inferVisualSemantic("bg-orange-upper"), "background");
  assert.equal(inferVisualSemantic("tail"), "object");
  assert.equal(inferVisualSemantic("head"), "face");
});

test("generated region points are Visual IR documents", () => {
  const doc = generatePoints(loadExample(), { seed: 42, width: 200, height: 200 });
  validatePointDocument(doc);
  assert.ok(doc.points.length > 0);
  assert.ok(
    doc.points.every(
      (point) =>
        point.id &&
        point.style &&
        point.region &&
        point.layer &&
        point.semantic &&
        point.importance != null &&
        !("depth" in point) &&
        !("weight" in point),
    ),
  );
  assert.ok(doc.points.some((point) => point.semantic === "eye"));
  assert.ok(doc.points.some((point) => point.semantic === "face"));
  assert.ok(doc.points.some((point) => point.semantic === "object"));
});

test("schema example is a valid Visual IR document", () => {
  const raw = readFileSync(join(root, "../../examples/visual-ir.json"), "utf8");
  const doc = parsePointDocument(raw);
  assert.equal(doc.points.length, 3);
  assert.deepEqual(
    doc.points.map((point) => point.semantic),
    ["face", "eye", "background"],
  );
  assert.ok(doc.points.every((point) => point.style.shape === "circle"));
});
