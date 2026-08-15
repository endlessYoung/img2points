import assert from "node:assert/strict";
import test from "node:test";
import { createPoint, createVisualScene } from "../../src/representation/visual-ir.ts";
import { createBeadArtRenderer } from "../../src/renderer/bead/index.ts";
import { createSvgRenderer } from "../../src/renderer/SvgRenderer.ts";
import { getRenderer, registerBuiltinRenderers } from "../../src/renderer/registry.ts";

registerBuiltinRenderers();

function scene(points: Array<{ x: number; y: number; color: string }>) {
  return createVisualScene({
    canvas: { width: 100, height: 100, background: "#111111" },
    seed: 1,
    points: points.map((point, index) =>
      createPoint({
        id: `p${index}`,
        x: point.x,
        y: point.y,
        size: 0.1,
        color: point.color,
        opacity: 1,
        style: { depth: 0.5, rotation: 0, shape: "rounded-square" },
      }),
    ),
  });
}

test("bead art renderer is registered independently of svg", () => {
  const renderer = createBeadArtRenderer();
  assert.equal(renderer.id, "bead");
  assert.equal(getRenderer("bead").id, "bead");
  assert.equal(getRenderer("svg").id, "svg");
});

test("renders circular beads as SVG", () => {
  const output = createBeadArtRenderer().render(scene([{ x: 0.5, y: 0.5, color: "#FF0000" }]), {
    gridSize: 20,
    palette: ["#FF0000"],
    beadRadius: 0.45,
  });
  assert.equal(output.kind, "svg");
  assert.equal(output.mimeType, "image/svg+xml");
  assert.match(output.content, /<svg /);
  assert.match(output.content, /class="bead-body"/);
  assert.match(output.content, /<circle /);
  assert.doesNotMatch(output.content, /<rect [^>]*rx=/);
});

test("snaps nearby points onto one grid cell", () => {
  const output = createBeadArtRenderer().render(
    scene([
      { x: 0.11, y: 0.12, color: "#FF0000" },
      { x: 0.14, y: 0.13, color: "#00FF00" },
    ]),
    { gridSize: 10, palette: ["#FF0000", "#00FF00"], beadRadius: 0.45 },
  );
  const beads = [...output.content.matchAll(/class="bead"/g)];
  assert.equal(beads.length, 1);
  assert.match(output.content, /cx="15.00"/);
  assert.match(output.content, /cy="15.00"/);
});

test("quantizes colors onto the limited palette", () => {
  const output = createBeadArtRenderer().render(scene([{ x: 0.5, y: 0.5, color: "#FE0404" }]), {
    gridSize: 10,
    palette: ["#FF0000", "#0000FF"],
    beadRadius: 0.45,
  });
  assert.match(output.content, /fill="#FF0000"/);
  assert.doesNotMatch(output.content, /#FE0404/i);
});

test("beadRadius is a fraction of the cell size", () => {
  const output = createBeadArtRenderer().render(scene([{ x: 0.5, y: 0.5, color: "#FFFFFF" }]), {
    gridSize: 10,
    palette: ["#FFFFFF"],
    beadRadius: 0.45,
  });
  assert.match(output.content, /class="bead-body"[^>]*r="4.50"/);
});

test("does not use the core svg bead preset", () => {
  const ir = scene([{ x: 0.5, y: 0.5, color: "#AABBCC" }]);
  const core = createSvgRenderer().render(ir, { preset: "bead" }).content;
  const art = createBeadArtRenderer().render(ir, {
    gridSize: 20,
    palette: ["#AABBCC"],
    beadRadius: 0.45,
  }).content;
  assert.match(core, /<rect /);
  assert.doesNotMatch(art, /<rect [^>]*rx=/);
  assert.doesNotMatch(art, /feDropShadow/);
  assert.match(art, /class="bead-body"/);
  assert.match(art, /<circle /);
});
