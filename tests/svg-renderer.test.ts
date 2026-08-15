import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { generatePoints } from "../src/point-generator.ts";
import { exportHtml, exportPng, renderSvg } from "../src/output.ts";
import { render } from "../src/svg-renderer.ts";
import { createPoint } from "../src/representation/visual-ir.ts";
import type { PointDocument, RendererPreset, SemanticDocument } from "../src/types.ts";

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

test("same point json keeps coordinates when preset changes", () => {
  const points = samplePoints();
  const bead = render(points, { preset: "bead", width: 800, height: 800, background: "transparent" });
  const dot = render(points, { preset: "dot", width: 800, height: 800, background: "transparent" });
  const beadCx = [...bead.matchAll(/data-cx="([\d.]+)"/g)].map((m) => m[1]);
  const dotCx = [...dot.matchAll(/data-cx="([\d.]+)"/g)].map((m) => m[1]);
  const beadCy = [...bead.matchAll(/data-cy="([\d.]+)"/g)].map((m) => m[1]);
  const dotCy = [...dot.matchAll(/data-cy="([\d.]+)"/g)].map((m) => m[1]);
  assert.deepEqual(beadCx, dotCx);
  assert.deepEqual(beadCy, dotCy);
  assert.match(bead, /<rect /);
  assert.doesNotMatch(dot, /<rect /);
  assert.match(dot, /<circle /);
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
  assert.match(svg, /data-point="1"/);
});

test("renderer is a pure function of inputs", () => {
  const points = samplePoints();
  const first = render(points, { preset: "default", background: "#ABCDEF" });
  const second = render(points, { preset: "default", background: "#ABCDEF" });
  assert.equal(first, second);
  assert.match(first, /fill="#ABCDEF"/);
});

const injectedPreset: RendererPreset = {
  name: "injected",
  shapeOverride: "square",
  cornerRadius: 0,
  shadow: { enabled: false, dx: 0, dy: 0, blur: 0, opacity: 0 },
  highlight: { enabled: false, opacity: 0, offset: 0, scale: 0 },
  depth: { size: 0, shadow: 0, opacity: 0, highlight: 0 },
};

function fixtureDoc(): PointDocument {
  return {
    version: "1.0",
    canvas: { width: 100, height: 100, background: "transparent" },
    seed: 1,
    points: [
      createPoint({
        id: "p0",
        x: 0.5,
        y: 0.5,
        size: 0.2,
        color: "#FF0000",
        opacity: 1,
        style: { depth: 0.5, rotation: 0, shape: "circle" },
      }),
    ],
  };
}

test("injected preset is used without reading preset files", () => {
  const svg = render(fixtureDoc(), {
    preset: "injected",
    presets: { injected: injectedPreset },
    background: "transparent",
  });
  assert.match(svg, /<rect /);
  assert.doesNotMatch(svg, /\srx="/);
  assert.doesNotMatch(svg, /feDropShadow/);
  assert.match(svg, /data-point="1"/);
  assert.match(svg, /class="bead"/);
});

test("html adapter keeps data-cx and strips shadow filters", () => {
  const svg = renderSvg(samplePoints(), { preset: "bead" });
  assert.match(svg, /filter="url\(#img2points-shadow\)"/);
  const html = exportHtml(svg);
  assert.match(html, /data-cx=/);
  assert.match(html, /data-point="1"/);
  assert.match(html, /querySelectorAll\("\[data-point\]"\)/);
  assert.doesNotMatch(html, /filter="url\(#img2points-shadow\)"/);
});

test("png adapter accepts data-point attributes", () => {
  const svg = renderSvg(fixtureDoc(), {
    preset: "injected",
    presets: { injected: injectedPreset },
    background: "transparent",
  });
  const outPath = join(root, "../out/test-smoke.png");
  exportPng(svg, outPath, 100);
  const png = readFileSync(outPath);
  assert.equal(png[0], 0x89);
  assert.equal(png[1], 0x50);
});
