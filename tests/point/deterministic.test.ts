import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { defaultSemantic, generatePoints } from "../../src/point-generator.ts";
import type { SemanticDocument } from "../../src/types.ts";

const root = dirname(fileURLToPath(import.meta.url));

function loadExample(): SemanticDocument {
  return JSON.parse(readFileSync(join(root, "../../examples/semantic.json"), "utf8")) as SemanticDocument;
}

test("same semantic and seed produce identical point json including region tags", () => {
  const semantic = loadExample();
  const a = generatePoints(semantic, { seed: 42 });
  const b = generatePoints(semantic, { seed: 42 });
  assert.deepEqual(a, b);
  assert.equal(a.points[0]?.region, b.points[0]?.region);
});

test("same raster config and seed produce identical scatter points", () => {
  const raster = { width: 8, height: 8, data: new Uint8Array(8 * 8 * 4).fill(180) };
  const a = generatePoints(defaultSemantic(1), { seed: 7, raster, layout: "scatter", targetPoints: 64 });
  const b = generatePoints(defaultSemantic(1), { seed: 7, raster, layout: "scatter", targetPoints: 64 });
  assert.deepEqual(a, b);
});
