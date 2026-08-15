import assert from "node:assert/strict";
import test from "node:test";
import { defaultSemantic, generatePoints } from "../../src/point-generator.ts";
import { createDensityCalculator } from "../../src/sampler/DensityCalculator.ts";
import { resolveSamplingConfig } from "../../src/sampler/SamplingStrategy.ts";
import { createPointSampler } from "../../src/sampler/PointSampler.ts";
import { createImportanceSamplingField } from "../../src/sampler/sampling-field.ts";
import type { SemanticDocument } from "../../src/types.ts";

function grayRaster(width: number, height: number) {
  const data = new Uint8Array(width * height * 4);
  data.fill(140);
  for (let i = 3; i < data.length; i += 4) data[i] = 255;
  return { width, height, data };
}

function splitEdgeRaster(width: number, height: number) {
  const data = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const i = (y * width + x) * 4;
      const left = x < width / 2;
      data[i] = left ? 240 : 10;
      data[i + 1] = left ? 240 : 10;
      data[i + 2] = left ? 240 : 10;
      data[i + 3] = 255;
    }
  }
  return { width, height, data };
}

function portraitScene(): SemanticDocument {
  return {
    version: "1.0",
    canvas: { aspect_ratio: 1 },
    subject: { type: "portrait", description: "face on a wall", bbox: [0.3, 0.2, 0.4, 0.45] },
    composition: { center: [0.5, 0.5], scale: 1 },
    background: { fill: "#F4EFE6" },
    regions: [
      {
        id: "background",
        type: "background",
        bbox: [0, 0, 1, 1],
        density: 0.4,
        importance: 0.2,
        palette: ["#E8E0D2"],
        shape: "rect",
      },
      {
        id: "face",
        type: "mass",
        bbox: [0.3, 0.2, 0.4, 0.45],
        density: 0.9,
        importance: 1,
        palette: ["#E4A45A"],
        shape: "rect",
      },
    ],
  };
}

test("default sampling config is uniform and keeps current scatter output", () => {
  const config = resolveSamplingConfig({}, 11000);
  assert.equal(config.densityMode, "uniform");
  assert.equal(config.totalPoints, 11000);
  assert.equal(config.preserveEdges, true);

  const raster = grayRaster(16, 16);
  const semantic = defaultSemantic(1);
  const current = generatePoints(semantic, { seed: 9, raster, layout: "scatter", targetPoints: 64 });
  const uniform = generatePoints(semantic, {
    seed: 9,
    raster,
    layout: "scatter",
    targetPoints: 64,
    densityMode: "uniform",
  });
  assert.deepEqual(uniform, current);
});

test("semantic density calculator weights face higher than background", () => {
  const field = createImportanceSamplingField(portraitScene());
  const calc = createDensityCalculator({
    field,
    densityMode: "semantic",
    preserveEdges: false,
  });
  const uniform = createDensityCalculator({
    field,
    densityMode: "uniform",
    preserveEdges: false,
  });
  assert.equal(uniform.weight(0.5, 0.4), uniform.weight(0.05, 0.05));
  assert.ok(calc.weight(0.5, 0.4) > calc.weight(0.05, 0.05) * 2);
  assert.ok(calc.extraIntensity(0.05, 0.05) < 0.05);
  assert.ok(calc.extraIntensity(0.5, 0.4) > 1);
  assert.equal(uniform.extraIntensity(0.5, 0.4), 0);
  assert.ok(Math.abs(field.getImportance(0.5, 0.4) - 1) < 1e-9);
  assert.ok(Math.abs(field.getImportance(0.05, 0.05) - 0.2) < 1e-9);
});

test("semantic sampling adds face detail without stripping the background", () => {
  const raster = grayRaster(32, 32);
  const semantic = portraitScene();
  const options = {
    seed: 3,
    raster,
    layout: "scatter" as const,
    totalPoints: 400,
    preserveEdges: false,
  };
  const uniform = generatePoints(semantic, { ...options, densityMode: "uniform" });
  const driven = generatePoints(semantic, { ...options, densityMode: "semantic" });
  const inFace = (x: number, y: number) => x >= 0.3 && x <= 0.7 && y >= 0.2 && y <= 0.65;
  const faceOf = (doc: typeof driven) => doc.points.filter((point) => inFace(point.x, point.y));
  const bgOf = (doc: typeof driven) => doc.points.filter((point) => !inFace(point.x, point.y));
  assert.ok(driven.points.length > uniform.points.length);
  assert.ok(faceOf(driven).length > faceOf(uniform).length);
  assert.ok(bgOf(driven).length >= bgOf(uniform).length * 0.9);
  assert.ok(driven.points.every((point) => point.id && point.style && point.semantic));
});

test("PointSampler emits Visual Point IR", () => {
  const scene = createPointSampler().sample(portraitScene(), {
    seed: 1,
    width: 80,
    height: 80,
    densityMode: "semantic",
    totalPoints: 200,
    preserveEdges: false,
  });
  assert.equal(scene.version, "1.0");
  assert.ok(scene.points.length > 0);
  assert.ok(scene.points.every((point) => point.id && point.style && !("depth" in point)));
});

test("preserveEdges raises density along a high-contrast edge", () => {
  const raster = splitEdgeRaster(32, 32);
  const semantic = defaultSemantic(1);
  semantic.regions[0] = {
    ...semantic.regions[0]!,
    importance: 0.5,
    density: 0.5,
    shape: "rect",
  };
  const options = {
    seed: 4,
    raster,
    layout: "scatter" as const,
    totalPoints: 400,
    densityMode: "semantic" as const,
  };
  const withEdges = generatePoints(semantic, { ...options, preserveEdges: true });
  const withoutEdges = generatePoints(semantic, { ...options, preserveEdges: false });
  const nearEdge = (doc: typeof withEdges) =>
    doc.points.filter((point) => point.x > 0.42 && point.x < 0.58).length;
  const awayFromEdge = (doc: typeof withEdges) =>
    doc.points.filter((point) => point.x < 0.2 || point.x > 0.8).length;
  assert.ok(nearEdge(withEdges) > nearEdge(withoutEdges));
  assert.ok(awayFromEdge(withEdges) >= awayFromEdge(withoutEdges) * 0.9);
});
