import assert from "node:assert/strict";
import test from "node:test";
import { getRenderer, registerRenderer } from "../src/renderer-registry.ts";
import { resolveRenderStyle } from "../src/render-style.ts";
import { render } from "../src/svg-renderer.ts";
import { createPoint } from "../src/representation/visual-ir.ts";
import type { PointDocument, Renderer } from "../src/types.ts";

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
        style: { depth: 0.7, rotation: 0, shape: "circle" },
      }),
    ],
  };
}

test("named presets expand to material/shape/lighting recipes", () => {
  assert.deepEqual(resolveRenderStyle({ preset: "bead" }), {
    material: "bead",
    shape: "rounded-square",
    lighting: "3d",
    composition: "grid",
  });
  assert.deepEqual(resolveRenderStyle({ preset: "dot" }), {
    material: "pixel",
    shape: "circle",
    lighting: "soft",
    composition: "scatter",
  });
  assert.deepEqual(resolveRenderStyle({ preset: "default" }), {
    material: "ink",
    shape: "auto",
    lighting: "soft",
    composition: "scatter",
  });
});

test("style axes render the same svg as the matching preset", () => {
  const doc = fixtureDoc();
  assert.equal(
    render(doc, { preset: "bead" }),
    render(doc, { material: "bead", shape: "rounded-square", lighting: "3d" }),
  );
  assert.equal(
    render(doc, { preset: "dot" }),
    render(doc, { material: "pixel", shape: "circle", lighting: "soft" }),
  );
  assert.equal(
    render(doc, { preset: "default" }),
    render(doc, { material: "ink", shape: "auto", lighting: "soft" }),
  );
});

test("composition option does not change svg", () => {
  const doc = fixtureDoc();
  const a = render(doc, { preset: "dot" });
  const b = render(doc, { preset: "dot", composition: "grid" });
  assert.equal(a, b);
});

test("flat lighting disables shadows", () => {
  const svg = render(fixtureDoc(), { material: "bead", lighting: "flat" });
  assert.doesNotMatch(svg, /feDropShadow/);
  assert.match(svg, /<rect /);
});

test("svg renderer is registered and custom renderers can be added", () => {
  const svg = getRenderer("svg");
  assert.equal(svg.id, "svg");
  assert.equal(svg.render(fixtureDoc(), { preset: "dot" }).content, render(fixtureDoc(), { preset: "dot" }));

  const fake: Renderer = {
    id: "probe",
    render: () => ({ kind: "svg", mimeType: "image/svg+xml", content: "<svg data-probe=\"1\"/>" }),
  };
  registerRenderer(fake);
  assert.equal(getRenderer("probe").render(fixtureDoc()).content, "<svg data-probe=\"1\"/>");
  assert.throws(() => getRenderer("missing"), /Unknown renderer: missing/);
});
