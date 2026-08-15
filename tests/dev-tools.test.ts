import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { parseArgs, runCli } from "../src/cli.ts";
import { makeDebugViewerHtml } from "../src/debug-viewer.ts";
import { inspectPointDocument } from "../src/inspect.ts";
import { validateInputJson } from "../src/validate-input.ts";
import { render } from "../src/svg-renderer.ts";
import { createPoint } from "../src/representation/visual-ir.ts";
import type { PointDocument } from "../src/types.ts";

const root = dirname(fileURLToPath(import.meta.url));

function fixture(): PointDocument {
  return {
    version: "1.0",
    canvas: { width: 100, height: 100, background: "#000" },
    seed: 1,
    points: [
      createPoint({
        id: "p0", x: 0.1, y: 0.1, size: 0.02, color: "#FF0000", opacity: 1,
        style: { depth: 0.5, rotation: 0, shape: "circle" },
        region: "face", layer: "detail", semantic: "face", importance: 1,
      }),
      createPoint({
        id: "p1", x: 0.2, y: 0.1, size: 0.02, color: "#FF0000", opacity: 1,
        style: { depth: 0.5, rotation: 0, shape: "circle" },
        region: "face", layer: "detail", semantic: "face", importance: 1,
      }),
      createPoint({
        id: "p2", x: 0.8, y: 0.8, size: 0.03, color: "#00FF00", opacity: 1,
        style: { depth: 0.2, rotation: 0, shape: "circle" },
        region: "bg", layer: "mass", semantic: "background", importance: 0.2,
      }),
      createPoint({
        id: "p3", x: 0.9, y: 0.9, size: 0.03, color: "#0000FF", opacity: 1,
        style: { depth: 0.2, rotation: 0, shape: "circle" },
      }),
    ],
  };
}

test("inspect reports point, region, layer, and occupancy density", () => {
  const report = inspectPointDocument(fixture());
  assert.equal(report.pointCount, 4);
  assert.equal(report.regionCount, 2);
  assert.equal(report.regions.face, 2);
  assert.equal(report.regions.bg, 1);
  assert.equal(report.untagged, 1);
  assert.equal(report.layers.detail, 2);
  assert.equal(report.layers.mass, 1);
  assert.equal(report.density.overall, 4);
  assert.equal(report.density.occupancy.length, 64);
  assert.ok(report.density.occupancy.some((count) => count > 0));
});

test("validate accepts semantic and point json and rejects junk", () => {
  const semantic = readFileSync(join(root, "../examples/semantic.json"), "utf8");
  const points = readFileSync(join(root, "../examples/portrait-points.json"), "utf8");
  const sem = validateInputJson(semantic);
  assert.equal(sem.kind, "semantic");
  assert.ok(sem.regionCount >= 1);
  const pt = validateInputJson(points);
  assert.equal(pt.kind, "point");
  assert.ok(pt.pointCount > 0);
  assert.throws(() => validateInputJson("{}"), /Invalid/);
  assert.throws(() => validateInputJson("not json"), /not valid JSON/);
});

test("debug viewer html is a debug tool with zoom pan layers regions", () => {
  const html = makeDebugViewerHtml(fixture(), { preset: "dot" });
  assert.match(html, /img2points debug/);
  assert.match(html, /data-region="face"/);
  assert.match(html, /data-layer="detail"/);
  assert.match(html, /wheel/);
  assert.match(html, /pointerdown/);
  assert.match(html, /data-layer-toggle/);
  assert.match(html, /data-region-btn/);
  assert.match(html, /show-points/);
  assert.doesNotMatch(html, /dashboard|login|editor/i);
});

test("default svg render does not add debug region attributes", () => {
  const svg = render(fixture(), { preset: "dot" });
  assert.doesNotMatch(svg, /data-region=/);
  assert.doesNotMatch(svg, /data-layer=/);
});

test("CLI inspect and validate do not require --image", () => {
  assert.equal(parseArgs(["--inspect", "a.json"]).inspect, "a.json");
  assert.equal(parseArgs(["--validate", "b.json"]).validate, "b.json");
  assert.equal(parseArgs(["--from-points", "a.json", "--viewer", "out.html"]).viewer, "out.html");
});

test("CLI inspect prints json report", () => {
  const file = join(root, "../out/inspect-fixture.json");
  mkdirSync(join(root, "../out"), { recursive: true });
  writeFileSync(file, `${JSON.stringify(fixture(), null, 2)}\n`);
  const lines: string[] = [];
  const original = console.log;
  console.log = (...args: unknown[]) => lines.push(args.map(String).join(" "));
  try {
    runCli(["--inspect", file]);
  } finally {
    console.log = original;
  }
  const report = JSON.parse(lines.join("\n"));
  assert.equal(report.pointCount, 4);
  assert.equal(report.regionCount, 2);
});
