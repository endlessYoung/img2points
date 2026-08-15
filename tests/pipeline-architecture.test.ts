import assert from "node:assert/strict";
import test from "node:test";
import { createPassthroughAnalyzer } from "../src/analyzer/passthrough.ts";
import { runPipeline } from "../src/core/pipeline/run.ts";
import { defaultSemantic } from "../src/sampler/point-generator.ts";
import { createSamplingEngine } from "../src/sampler/engine.ts";

test("passthrough analyzer uses authored semantic or default overlay", () => {
  const analyzer = createPassthroughAnalyzer();
  const authored = defaultSemantic(1);
  authored.subject.description = "authored";
  assert.equal(analyzer.analyze({ semantic: authored }).subject.description, "authored");
  const fromImage = analyzer.analyze({
    image: { width: 20, height: 10, data: new Uint8Array(20 * 10 * 4) },
  });
  assert.equal(fromImage.subject.type, "scene");
});

test("sampling engine produces visual IR from semantic", () => {
  const points = createSamplingEngine().sample(defaultSemantic(1), { seed: 1, width: 80, height: 80 });
  assert.equal(points.version, "1.0");
  assert.ok(points.points.length > 0);
  assert.ok(points.points.every((point) => point.id && point.style && !("depth" in point)));
});

test("runPipeline is image → semantic → visual IR → sampler → renderer", () => {
  const result = runPipeline({
    semantic: defaultSemantic(1),
    generate: { seed: 2, width: 80, height: 80 },
    render: { preset: "dot", width: 80, height: 80 },
  });
  assert.ok(result.semantic.regions.length > 0);
  assert.ok(result.points.points.length > 0);
  assert.match(result.svg ?? "", /<svg /);
});
