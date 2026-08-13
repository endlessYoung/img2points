import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { generatePoints } from "../src/point-generator.ts";
import { render } from "../src/svg-renderer.ts";
import type { PointDocument, SemanticDocument } from "../src/types.ts";

const root = dirname(fileURLToPath(import.meta.url));

function loadExample(): SemanticDocument {
  return JSON.parse(readFileSync(join(root, "../examples/semantic.json"), "utf8")) as SemanticDocument;
}

function samplePoints(): PointDocument {
  return generatePoints(loadExample(), { seed: 42, width: 800, height: 800 });
}

test("render returns standalone svg", () => {
  const svg = render(samplePoints(), { preset: "bead" });
  assert.match(svg, /^<\?xml version="1.0"/);
  assert.match(svg, /<svg xmlns="http:\/\/www.w3.org\/2000\/svg"/);
  assert.match(svg, /<\/svg>\s*$/);
  assert.doesNotMatch(svg, /react/i);
});

test("same points json always renders the same svg", () => {
  const points = samplePoints();
  const a = render(points, { preset: "default", width: 800, height: 800 });
  const b = render(points, { preset: "default", width: 800, height: 800 });
  assert.equal(a, b);
});

test("saved point json can be rendered again", () => {
  const points = samplePoints();
  const serialized = JSON.parse(JSON.stringify(points)) as PointDocument;
  assert.equal(
    render(points, { preset: "dot" }),
    render(serialized, { preset: "dot" }),
  );
});

test("changing canvas size keeps composition via viewBox mapping", () => {
  const points = samplePoints();
  const small = render(points, { width: 400, height: 400, preset: "dot" });
  const large = render(points, { width: 800, height: 800, preset: "dot" });
  const smallX = [...small.matchAll(/cx="([\d.]+)"/g)].map((m) => Number(m[1]) / 400);
  const largeX = [...large.matchAll(/cx="([\d.]+)"/g)].map((m) => Number(m[1]) / 800);
  assert.equal(smallX.length, largeX.length);
  assert.ok(smallX.length > 0);
  for (let i = 0; i < smallX.length; i += 1) {
    assert.ok(Math.abs((smallX[i] ?? 0) - (largeX[i] ?? 0)) < 0.01);
  }
});

test("bead preset uses rounded squares and shadow", () => {
  const svg = render(samplePoints(), { preset: "bead" });
  assert.match(svg, /<rect /);
  assert.match(svg, /feDropShadow/);
  assert.match(svg, /fill="#FFFFFF"/);
});

test("dot preset stays mostly flat circles", () => {
  const svg = render(samplePoints(), { preset: "dot", background: "transparent" });
  assert.match(svg, /<circle /);
  assert.doesNotMatch(svg, /<rect /);
  assert.match(svg, /class="bead"/);
});

test("renderer is a pure function of inputs", () => {
  const points = samplePoints();
  const first = render(points, { preset: "default", background: "#ABCDEF" });
  const second = render(points, { preset: "default", background: "#ABCDEF" });
  assert.equal(first, second);
  assert.match(first, /fill="#ABCDEF"/);
});
