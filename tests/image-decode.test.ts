import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { decodeRaster, loadRaster } from "../src/image.ts";

const root = dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const { PNG } = require("pngjs") as {
  PNG: {
    new (options: { width: number; height: number }): { data: Buffer };
    sync: { write: (png: { data: Buffer; width: number; height: number }) => Buffer };
  };
};

test("portrait-reference.png is JPEG magic and still decodes", () => {
  const path = join(root, "../examples/portrait-reference.png");
  const buffer = readFileSync(path);
  assert.equal(buffer[0], 0xff);
  assert.equal(buffer[1], 0xd8);
  const raster = loadRaster(path);
  assert.ok(raster.width > 100);
  assert.ok(raster.height > 100);
  assert.equal(raster.data.length, raster.width * raster.height * 4);
});

test("png buffer decodes via magic bytes", () => {
  const png = new PNG({ width: 2, height: 1 });
  png.data[0] = 220;
  png.data[1] = 30;
  png.data[2] = 30;
  png.data[3] = 255;
  png.data[4] = 20;
  png.data[5] = 40;
  png.data[6] = 210;
  png.data[7] = 255;
  const raster = decodeRaster(PNG.sync.write(png));
  assert.equal(raster.width, 2);
  assert.equal(raster.height, 1);
  assert.equal(raster.data[0], 220);
  assert.equal(raster.data[6], 210);
});

test("unsupported image format throws a clear error", () => {
  assert.throws(() => decodeRaster(Buffer.from("not-an-image")), /Unsupported image format/);
});
