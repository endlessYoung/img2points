import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { generatePoints, generateRegionPoints } from "../src/point-generator.ts";
import {
  flattenSemanticRegions,
  normalizeSemanticDocument,
  parseSemanticDocument,
  resolveSamplingStrategy,
} from "../src/semantic-document.ts";
import type { SemanticDocument } from "../src/types.ts";

const root = dirname(fileURLToPath(import.meta.url));

function load(path: string): SemanticDocument {
  return parseSemanticDocument(readFileSync(join(root, path), "utf8"));
}

test("v1 semantic still parses and flatten keeps region order", () => {
  const doc = load("../examples/semantic.json");
  assert.equal(doc.version, "1.0");
  const flat = flattenSemanticRegions(doc.regions);
  assert.equal(flat.length, doc.regions.length);
  assert.deepEqual(flat.map((region) => region.id), doc.regions.map((region) => region.id));
  assert.ok(flat.every((region) => region.parent === undefined));
});

test("v1 generatePoints matches flatten-then-generate coordinates", () => {
  const doc = load("../examples/semantic.json");
  const viaGenerate = generatePoints(doc, { seed: 42, width: 400, height: 400 });
  const viaFlatten = generateRegionPoints(normalizeSemanticDocument(doc), {
    seed: 42,
    width: 400,
    height: 400,
  });
  const viaOriginal = generateRegionPoints(doc, { seed: 42, width: 400, height: 400 });
  assert.equal(viaGenerate.points.length, viaOriginal.points.length);
  assert.equal(viaGenerate.points.length, viaFlatten.points.length);
  for (let i = 0; i < viaGenerate.points.length; i++) {
    const a = viaGenerate.points[i];
    const b = viaOriginal.points[i];
    assert.equal(a.x, b.x);
    assert.equal(a.y, b.y);
    assert.equal(a.size, b.size);
    assert.equal(a.color, b.color);
  }
  assert.deepEqual(
    viaGenerate.points.map((p) => [p.x, p.y, p.size, p.color]),
    viaFlatten.points.map((p) => [p.x, p.y, p.size, p.color]),
  );
});

test("v2 nested regions flatten with parent ids and inherited palette", () => {
  const doc = load("../examples/semantic-v2/animal.json");
  const normalized = normalizeSemanticDocument(doc);
  const ids = normalized.regions.map((region) => region.id);
  assert.ok(ids.includes("cat"));
  assert.ok(ids.includes("left-eye"));
  const eye = normalized.regions.find((region) => region.id === "left-eye");
  assert.equal(eye?.parent, "head");
  const chest = normalized.regions.find((region) => region.id === "chest");
  assert.equal(chest?.parent, "body");
  assert.deepEqual(normalized.composition, { center: [0.5, 0.5], scale: 0.92 });

  const inherited = normalizeSemanticDocument({
    version: "2.0",
    canvas: { aspect_ratio: 1 },
    subject: { type: "object", description: "palette inherit", bbox: [0, 0, 1, 1] },
    scene: { palette: ["#111111"] },
    regions: [
      {
        id: "parent",
        type: "mass",
        bbox: [0, 0, 1, 1],
        density: 0.5,
        importance: 0.5,
        children: [
          {
            id: "child",
            type: "detail",
            bbox: [0.2, 0.2, 0.2, 0.2],
            density: 0.8,
            importance: 1,
          },
        ],
      },
    ],
  });
  assert.deepEqual(inherited.regions.find((region) => region.id === "parent")?.palette, ["#111111"]);
  assert.deepEqual(inherited.regions.find((region) => region.id === "child")?.palette, ["#111111"]);
  assert.equal(inherited.regions.find((region) => region.id === "child")?.parent, "parent");
});

test("v2 animal generates points tagged with child regions", () => {
  const doc = load("../examples/semantic-v2/animal.json");
  const points = generatePoints(doc, { seed: 42, width: 400, height: 400 });
  const regions = new Set(points.points.map((point) => point.region));
  assert.ok(regions.has("left-eye"));
  assert.ok(points.points.some((point) => point.metadata?.parent === "head"));
});

test("sampling strategy is region without image and layout-driven with image", () => {
  assert.equal(resolveSamplingStrategy(false), "region");
  assert.equal(resolveSamplingStrategy(true, "bead"), "bead");
  assert.equal(resolveSamplingStrategy(true, "scatter"), "scatter");
  assert.equal(resolveSamplingStrategy(true), "scatter");
});

test("v2 examples all parse", () => {
  for (const file of ["portrait.json", "animal.json", "landscape.json"]) {
    const doc = load(`../examples/semantic-v2/${file}`);
    assert.equal(doc.version, "2.0");
    assert.ok(normalizeSemanticDocument(doc).regions.length >= doc.regions.length);
  }
});
