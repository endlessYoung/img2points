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

test("CLI rejects unknown preset, layout, and density mode", () => {
  assert.throws(() => parseArgs(["--image", "a.png", "--preset", "neon"]), /Unknown preset: neon/);
  assert.throws(() => parseArgs(["--image", "a.png", "--layout", "hex"]), /Unknown layout: hex/);
  assert.throws(() => parseArgs(["--image", "a.png", "--density-mode", "random"]), /Unknown density mode: random/);
});

test("CLI does not expose pooling renderer flags", () => {
  assert.throws(() => parseArgs(["--image", "a.png", "--renderer", "bead"]), /Unknown argument: --renderer/);
  assert.throws(() => parseArgs(["--image", "a.png", "--grid-size", "20"]), /Unknown argument: --grid-size/);
  assert.throws(() => parseArgs(["--image", "a.png", "--bead-radius", "0.45"]), /Unknown argument: --bead-radius/);
});
