import assert from "node:assert/strict";
import test from "node:test";
import { defaultSemantic, generatePoints } from "../src/point-generator.ts";
import {
  createSemanticSamplingField,
  type SamplingField,
} from "../src/sampling-field.ts";
import type { SemanticDocument } from "../src/types.ts";

function splitRaster(width: number, height: number) {
  const data = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const i = (y * width + x) * 4;
      data[i] = 120;
      data[i + 1] = 120;
      data[i + 2] = 120;
      data[i + 3] = 255;
    }
  }
  return { width, height, data };
}

function patch(
  type: "mass" | "detail",
  bbox: [number, number, number, number],
  density: number,
  importance: number,
): SemanticDocument {
  const semantic = defaultSemantic(1);
  semantic.regions = [
    {
      id: "patch",
      type,
      bbox,
      density,
      importance,
      palette: ["#888888"],
      shape: "rect",
    },
  ];
  return semantic;
}

function constantField(density: number, importance: number): SamplingField {
  return {
    getDensity: () => density,
    getImportance: () => importance,
  };
}

test("semantic field is zero on mass and positive on detail", () => {
  const mass = createSemanticSamplingField(patch("mass", [0.2, 0.2, 0.6, 0.6], 0.9, 0.8));
  assert.equal(mass.getDensity(0.5, 0.5), 0);
  assert.equal(mass.getImportance(0.5, 0.5), 0);

  const detail = createSemanticSamplingField(patch("detail", [0.2, 0.2, 0.6, 0.6], 0.9, 0.8));
  assert.equal(detail.getDensity(0.5, 0.5), 0.9);
  assert.equal(detail.getImportance(0.5, 0.5), 0.8);
  assert.equal(detail.getDensity(0.05, 0.05), 0);
  assert.equal(detail.getImportance(0.05, 0.05), 0);
});

test("nested child region wins in the sampling field", () => {
  const field = createSemanticSamplingField({
    version: "2.0",
    canvas: { aspect_ratio: 1 },
    subject: { type: "object", description: "nested", bbox: [0, 0, 1, 1] },
    scene: { palette: ["#111111"] },
    regions: [
      {
        id: "body",
        type: "mass",
        bbox: [0, 0, 1, 1],
        density: 0.2,
        importance: 0.2,
        palette: ["#111111"],
        shape: "rect",
        children: [
          {
            id: "eye",
            type: "detail",
            bbox: [0.4, 0.4, 0.2, 0.2],
            density: 1,
            importance: 1,
            palette: ["#111111"],
            shape: "rect",
          },
        ],
      },
    ],
  });
  assert.equal(field.getDensity(0.5, 0.5), 1);
  assert.equal(field.getImportance(0.5, 0.5), 1);
  assert.equal(field.getDensity(0.1, 0.1), 0);
});

test("injected field changes scatter extras without reading region type", () => {
  const raster = splitRaster(32, 32);
  const semantic = defaultSemantic(1);
  const sparse = generatePoints(semantic, {
    seed: 5,
    raster,
    layout: "scatter",
    targetPoints: 256,
    field: constantField(0, 0),
  });
  const dense = generatePoints(semantic, {
    seed: 5,
    raster,
    layout: "scatter",
    targetPoints: 256,
    field: constantField(1, 1),
  });
  assert.ok(dense.points.length > sparse.points.length);
});

test("same image with different semantic fields changes point distribution", () => {
  const raster = splitRaster(32, 32);
  const left = generatePoints(patch("detail", [0, 0, 0.5, 1], 1, 1), {
    seed: 5,
    raster,
    layout: "scatter",
    targetPoints: 256,
  });
  const right = generatePoints(patch("detail", [0.5, 0, 0.5, 1], 1, 1), {
    seed: 5,
    raster,
    layout: "scatter",
    targetPoints: 256,
  });
  const leftCount = (doc: typeof left) => doc.points.filter((point) => point.x < 0.5).length;
  assert.ok(leftCount(left) > leftCount(right));
  assert.ok(right.points.filter((point) => point.x > 0.5).length > left.points.filter((point) => point.x > 0.5).length);
});
