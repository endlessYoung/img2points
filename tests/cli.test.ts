import assert from "node:assert/strict";
import test from "node:test";
import { parseArgs } from "../src/cli.ts";
import { PRESET_LAYOUT_DEFAULT_WARNING, resolveLayout } from "../src/layout.ts";

function matrix(argv: string[]) {
  const options = parseArgs(argv);
  const warnings: string[] = [];
  const layout = resolveLayout({
    layout: options.layout,
    preset: options.preset,
    warn: (message) => warnings.push(message),
  });
  return { options, layout, warnings };
}

test("CLI layout x preset matrix", () => {
  const cases: Array<{ argv: string[]; layout: string; warn: boolean }> = [
    { argv: ["--image", "a.png", "--preset", "bead"], layout: "bead", warn: true },
    { argv: ["--image", "a.png", "--preset", "bead", "--layout", "scatter"], layout: "scatter", warn: false },
    { argv: ["--image", "a.png", "--preset", "bead", "--layout", "bead"], layout: "bead", warn: false },
    { argv: ["--image", "a.png", "--preset", "dot"], layout: "scatter", warn: false },
    { argv: ["--image", "a.png", "--preset", "dot", "--layout", "bead"], layout: "bead", warn: false },
    { argv: ["--image", "a.png", "--preset", "default", "--layout", "scatter"], layout: "scatter", warn: false },
  ];
  for (const item of cases) {
    const result = matrix(item.argv);
    assert.equal(result.layout, item.layout, item.argv.join(" "));
    assert.equal(result.warnings.length > 0, item.warn, item.argv.join(" "));
    if (item.warn) assert.equal(result.warnings[0], PRESET_LAYOUT_DEFAULT_WARNING);
  }
});

test("CLI rejects unknown preset, layout, density mode, and renderer", () => {
  assert.throws(() => parseArgs(["--image", "a.png", "--preset", "neon"]), /Unknown preset: neon/);
  assert.throws(() => parseArgs(["--image", "a.png", "--layout", "hex"]), /Unknown layout: hex/);
  assert.throws(() => parseArgs(["--image", "a.png", "--density-mode", "random"]), /Unknown density mode: random/);
  assert.throws(() => parseArgs(["--image", "a.png", "--renderer", "canvas"]), /Unknown renderer: canvas/);
});

test("CLI bead renderer flags do not select the svg bead preset", () => {
  const options = parseArgs([
    "--image",
    "a.png",
    "--renderer",
    "bead",
    "--grid-size",
    "20",
    "--bead-radius",
    "0.45",
  ]);
  assert.equal(options.renderer, "bead");
  assert.equal(options.gridSize, 20);
  assert.equal(options.beadRadius, 0.45);
  assert.equal(options.preset, undefined);
});
