import assert from "node:assert/strict";
import test from "node:test";
import { createPoint, createVisualScene } from "../../src/representation/visual-ir.ts";
import { createCanvasRenderer } from "../../src/renderer/CanvasRenderer.ts";
import { createParticleRenderer } from "../../src/renderer/ParticleRenderer.ts";
import { createSvgRenderer } from "../../src/renderer/SvgRenderer.ts";
import { getRenderer, registerBuiltinRenderers } from "../../src/renderer/registry.ts";
import { render } from "../../src/svg-renderer.ts";

registerBuiltinRenderers();

function scene() {
  return createVisualScene({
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
  });
}

test("renderer interface consumes VisualScene and returns Output", () => {
  const svg = createSvgRenderer();
  const output = svg.render(scene(), { preset: "dot" });
  assert.equal(svg.id, "svg");
  assert.equal(output.kind, "svg");
  assert.equal(output.mimeType, "image/svg+xml");
  assert.match(output.content, /<svg /);
  assert.equal(output.content, render(scene(), { preset: "dot" }));
});

test("builtin registry exposes svg, bead, canvas, and particle renderers", () => {
  assert.equal(getRenderer("svg").id, "svg");
  assert.equal(getRenderer("bead").id, "bead");
  assert.equal(getRenderer("canvas").id, "canvas");
  assert.equal(getRenderer("particle").id, "particle");
  assert.throws(() => createCanvasRenderer().render(scene()), /not implemented/i);
  assert.throws(() => createParticleRenderer().render(scene()), /not implemented/i);
});

test("pointSize scales glyphs without changing coordinates", () => {
  const base = createSvgRenderer().render(scene(), { preset: "dot" }).content;
  const scaled = createSvgRenderer().render(scene(), { preset: "dot", pointSize: 2 }).content;
  const cx = [...base.matchAll(/data-cx="([\d.]+)"/g)].map((m) => m[1]);
  const scaledCx = [...scaled.matchAll(/data-cx="([\d.]+)"/g)].map((m) => m[1]);
  assert.deepEqual(cx, scaledCx);
  assert.match(base, /r="10.00"/);
  assert.match(scaled, /r="20.00"/);
});

test("animation is opt-in and does not change default svg", () => {
  const renderer = createSvgRenderer();
  const quiet = renderer.render(scene(), { preset: "dot" }).content;
  const moving = renderer.render(scene(), { preset: "dot", animation: true }).content;
  assert.doesNotMatch(quiet, /@keyframes/);
  assert.match(moving, /@keyframes/);
  assert.equal(quiet, render(scene(), { preset: "dot" }));
});

test("style selects a look independently of the sampler", () => {
  const renderer = createSvgRenderer();
  const bead = renderer.render(scene(), { style: "bead" }).content;
  const pixel = renderer.render(scene(), { style: "pixel-art" }).content;
  assert.equal(bead, renderer.render(scene(), { preset: "bead" }).content);
  assert.match(pixel, /<rect /);
  assert.doesNotMatch(pixel, /feDropShadow/);
});
