import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { runCli } from "../src/cli.ts";
import { parsePointDocument } from "../src/point-document.ts";
import { parseSemanticDocument } from "../src/semantic-document.ts";

const root = dirname(fileURLToPath(import.meta.url));

test("invalid point json has a clear error", () => {
  assert.throws(() => parsePointDocument("{"), /Invalid Point JSON: file is not valid JSON/);
  assert.throws(
    () => parsePointDocument("{}"),
    /Invalid Point JSON: expected version 1.0 with canvas, seed, and points\[\]/,
  );
});

test("invalid semantic json has a clear error", () => {
  assert.throws(() => parseSemanticDocument("not json"), /Invalid Semantic JSON: file is not valid JSON/);
  assert.throws(
    () => parseSemanticDocument("{}"),
    /Invalid Semantic JSON: expected version 1.0 or 2.0 with canvas, subject, and regions\[\]/,
  );
});

test("examples/semantic.json parses as semantic document", () => {
  const doc = parseSemanticDocument(readFileSync(join(root, "../examples/semantic.json"), "utf8"));
  assert.equal(doc.version, "1.0");
  assert.ok(doc.regions.length > 0);
});

test("from-svg exports a png", () => {
  const dir = join(root, "../out");
  mkdirSync(dir, { recursive: true });
  const svgPath = join(dir, "test-from-svg.svg");
  const pngPath = join(dir, "test-from-svg.png");
  writeFileSync(
    svgPath,
    `<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"><rect width="8" height="8" fill="#112233"/></svg>\n`,
    "utf8",
  );
  runCli(["--from-svg", svgPath, "--png", pngPath]);
  const png = readFileSync(pngPath);
  assert.equal(png[0], 0x89);
  assert.equal(png[1], 0x50);
});
