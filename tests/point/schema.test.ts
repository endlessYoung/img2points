import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { parsePointDocument } from "../../src/point-document.ts";
import { defaultSemantic, generatePoints } from "../../src/point-generator.ts";
import { validatePointDocument } from "../../src/point-validator.ts";
import type { PointDocument, SemanticDocument } from "../../src/types.ts";

const root = dirname(fileURLToPath(import.meta.url));

function loadExample(): SemanticDocument {
  return JSON.parse(readFileSync(join(root, "../../examples/semantic.json"), "utf8")) as SemanticDocument;
}

test("generated region points include optional semantic fields", () => {
  const doc = generatePoints(loadExample(), { seed: 42, width: 200, height: 200 });
  validatePointDocument(doc);
  assert.ok(doc.points.every((point) => point.region && point.layer && point.weight != null));
  assert.ok(doc.points.some((point) => point.layer === "detail"));
});

test("legacy point json without semantic fields still validates", () => {
  const raw = readFileSync(join(root, "../../examples/portrait-points.json"), "utf8");
  const doc = parsePointDocument(raw);
  assert.equal(doc.points[0]?.region, undefined);
  assert.equal(doc.points[0]?.layer, undefined);
  assert.equal(doc.points[0]?.weight, undefined);
});

test("schema allows metadata object on a point", () => {
  const doc: PointDocument = {
    version: "1.0",
    canvas: { width: 10, height: 10 },
    seed: 1,
    points: [
      {
        x: 0.5,
        y: 0.5,
        size: 0.1,
        color: "#AABBCC",
        opacity: 1,
        depth: 0.5,
        rotation: 0,
        shape: "circle",
        region: "face",
        layer: "detail",
        weight: 0.9,
        metadata: { note: "debug" },
      },
    ],
  };
  validatePointDocument(doc);
});

test("bead grid omits region tags", () => {
  const raster = { width: 8, height: 8, data: new Uint8Array(8 * 8 * 4).fill(255) };
  const doc = generatePoints(defaultSemantic(1), { seed: 1, raster, layout: "bead", targetPoints: 64 });
  validatePointDocument(doc);
  assert.ok(doc.points.every((point) => point.region === undefined));
});
