<p align="center">
  <img src="examples/portrait.png" alt="Bead preset portrait" width="360" />
</p>

<h1 align="center">img2points</h1>

<p align="center">
  <b>Turn a photo into deterministic pointillism or bead-art SVG.</b><br />
  把照片变成可复现的点阵或拼豆 SVG。
</p>

<p align="center">
  <b>English</b> ·
  <a href="README.zh-CN.md">简体中文</a>
</p>

<p align="center">
  <a href="#gallery">Gallery</a> ·
  <a href="#why-img2points">Why img2points</a> ·
  <a href="#quick-start">Quick Start</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#cli-reference">CLI</a>
</p>

<p align="center">
  <a href="https://github.com/endlessYoung/img2points/actions/workflows/ci.yml"><img src="https://github.com/endlessYoung/img2points/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/endlessYoung/img2points?color=blue" alt="License" /></a>
  <a href="https://nodejs.org"><img src="https://img.shields.io/badge/node-%3E%3D20-339933?logo=nodedotjs&logoColor=white" alt="Node.js" /></a>
  <a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript&logoColor=white" alt="TypeScript" /></a>
  <img src="https://img.shields.io/badge/output-SVG%20%7C%20PNG%20%7C%20HTML-22d3ee" alt="Output formats" />
  <a href="https://github.com/endlessYoung/img2points/issues"><img src="https://img.shields.io/github/issues/endlessYoung/img2points" alt="Issues" /></a>
</p>

> **img2points is not another one-shot image filter. It is a visual compilation pipeline designed to be saved, inspected, and replayed.**
>
> It compiles PNG/JPEG images into a stable **Visual Point IR**, then renders that IR as pointillism, bead art, PNG, or interactive HTML.

## Why img2points

Most image-to-dot scripts lock sampling, randomness, and final appearance into a single render. Changing the resolution, material, or output format means reading the image again, while reproducing an earlier result is often difficult. **img2points separates deterministic sampling from rendering, turning a one-time effect into a reusable visual asset.**

| Core capability                    | What it gives you                                                                                                                                                     |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Deterministic by design**        | The same input, configuration, implementation version, and seed produce the same Point JSON—useful for version control, automation, and regression workflows.         |
| **Visual Point IR**                | Normalized coordinates, sampled colors, depth, shape, and semantic tags live in a standalone document. Once IR exists, re-rendering no longer reads the source image. |
| **Image-faithful sampling**        | Colors come directly from PNG/JPEG pixels, with local edge information used to preserve visual detail instead of inventing an image from a prompt.                    |
| **Semantic-aware detail**          | Optional Semantic JSON answers only “where should detail be denser?”, allowing faces, eyes, text, and logos to receive a larger detail budget.                        |
| **Regular bead grid**              | Sample a regular square-bead grid from the image, using the pixel at each cell center. No cell averaging, palette snap, or render-time pooling.                      |
| **Multi-output toolchain**         | Produce SVG, PNG, Point JSON, and an interactive lens page from the same workflow, with inspect, validate, and viewer tools for debugging.                            |
| **Renderer-oriented architecture** | Sampling and rendering have separate responsibilities. The built-in SVG renderer consumes IR, and custom renderers can be registered.                                 |
| **Schema-backed contracts**        | Semantic and Visual IR JSON Schemas document the data model and make it easier to build structured authoring tools on top.                                            |

### At a glance

| Dimension        | Current support                                      |
| ---------------- | ---------------------------------------------------- |
| Inputs           | PNG, JPEG, Semantic JSON, Visual Point IR, SVG       |
| Sampling layouts | Natural `scatter`, regular `bead` grid               |
| Core SVG looks   | `default`, `dot`, `bead`                             |
| Renderers        | Core SVG renderer                                    |
| Outputs          | SVG, PNG, Point JSON, interactive HTML, Debug Viewer |
| Reproducibility  | Seeded sampling + stable normalized IR               |
| Runtime          | Node.js 20+ / TypeScript 5.x                         |

## Gallery

The same photograph and seed, expressed through two different sampling and rendering strategies.

<p align="center">
  <img src="examples/gallery-portrait.png" width="880" alt="Original, bead, and dot comparison of the same portrait" />
</p>

<p align="center">
  <sub>
    <b>Original → Bead → Dot</b>
    &nbsp;·&nbsp;
    <code>--layout bead --preset bead</code>
    &nbsp;·&nbsp;
    <code>--layout scatter --preset dot</code>
  </sub>
</p>

<table>
  <tr>
    <th align="center" width="33%">Original</th>
    <th align="center" width="33%">Bead</th>
    <th align="center" width="33%">Dot</th>
  </tr>
  <tr>
    <td align="center" valign="top">
      <img src="examples/kapibara-reference.png" width="240" alt="Capybara original" /><br />
      <sub><b>Capybara</b></sub>
    </td>
    <td align="center" valign="top">
      <img src="examples/kapibara.png" width="240" alt="Capybara bead" />
    </td>
    <td align="center" valign="top">
      <img src="examples/kapibara-dot.png" width="240" alt="Capybara dot" />
    </td>
  </tr>
  <tr>
    <td align="center" valign="top">
      <img src="examples/woody-reference.png" width="240" alt="Woody original" /><br />
      <sub><b>Woody</b></sub>
    </td>
    <td align="center" valign="top">
      <img src="examples/woody.png" width="240" alt="Woody bead" />
    </td>
    <td align="center" valign="top">
      <img src="examples/woody-dot.png" width="240" alt="Woody dot" />
    </td>
  </tr>
  <tr>
    <td align="center" valign="top">
      <img src="examples/psyduck-reference.png" width="240" alt="Psyduck original" /><br />
      <sub><b>Psyduck</b></sub>
    </td>
    <td align="center" valign="top">
      <img src="examples/psyduck.png" width="240" alt="Psyduck bead" />
    </td>
    <td align="center" valign="top">
      <img src="examples/psyduck-dot.png" width="240" alt="Psyduck dot" />
    </td>
  </tr>
  <tr>
    <td align="center" valign="top">
      <img src="examples/shiba-reference.png" width="240" alt="Shiba original" /><br />
      <sub><b>Shiba</b></sub>
    </td>
    <td align="center" valign="top">
      <img src="examples/shiba.png" width="240" alt="Shiba bead" />
    </td>
    <td align="center" valign="top">
      <img src="examples/shiba-dot.png" width="240" alt="Shiba dot" />
    </td>
  </tr>
</table>

- Interactive local-magnification lens: [examples/portrait-interactive.html](examples/portrait-interactive.html)
- Semantic v2 examples: [examples/semantic-v2/](examples/semantic-v2/)

## Quick Start

### 1. Install

[Node.js 20+](https://nodejs.org/) is required.

```bash
git clone https://github.com/endlessYoung/img2points.git
cd img2points
npm ci
```

### 2. Photo → pointillism SVG / PNG / Point IR

```bash
npx tsx src/cli.ts \
  --image examples/portrait-reference.png \
  --layout scatter \
  --preset dot \
  --seed 42 \
  --points out/portrait-points.json \
  --out out/portrait-dot.svg \
  --png out/portrait-dot.png
```

This stores the sampled result in `out/portrait-points.json`. Everything after this step can work without the original image.

### 3. The same IR → another visual language

```bash
# Switch to rounded-square beads without reading the image again
npx tsx src/cli.ts \
  --from-points out/portrait-points.json \
  --preset bead \
  --width 1600 \
  --out out/portrait-square-beads.svg
```

### 4. Photo → regular bead grid

```bash
npx tsx src/cli.ts \
  --image examples/portrait-reference.png \
  --layout bead \
  --preset bead \
  --seed 42 \
  --target-points 6400 \
  --points out/bead-grid.json \
  --out out/bead-grid.svg \
  --png out/bead-grid.png
```

> Always prefer the explicit `--layout bead --preset bead` combination. Selecting bead layout implicitly through `--preset bead` is compatibility behavior and is planned for removal.

## Architecture

<p align="center">
  <a href="examples/architecture/diagram.html">
    <img src="examples/architecture/diagram.png" alt="img2points architecture: PNG/JPEG is sampled into Visual Point IR, then rendered to SVG, PNG, HTML, and Point JSON" width="100%" />
  </a>
</p>

The architectural center is **Visual Point IR**, not SVG. The sampler creates points; renderers only consume them. Once image colors are written into IR, changing output size, visual treatment, or renderer does not read the image again.

### Two control planes: Layout ≠ Preset

| Control    | Stage         | Responsibility                                | Values                     |
| ---------- | ------------- | --------------------------------------------- | -------------------------- |
| `--layout` | Sampling      | How points are placed and how color enters IR | `scatter` / `bead`         |
| `--preset` | SVG rendering | How the SVG renderer draws each point         | `default` / `dot` / `bead` |

**`--layout bead --preset bead`** builds a regular grid during sampling, reads the pixel at each cell center (no cell average, no palette snap, no pooling), and draws every IR point as a rounded-square bead.

## Semantic-guided Sampling

Semantic JSON is an optional visual control layer. It can be authored by hand or supplied by an upstream vision model. img2points does not bind itself to a commercial Vision API, and it never asks a model to emit thousands of points or raw SVG.

```bash
npx tsx src/cli.ts \
  --image examples/portrait-reference.png \
  examples/portrait-semantic.json \
  --layout scatter \
  --density-mode semantic \
  --total-points 8000 \
  --preserve-edges true \
  --preset dot \
  --seed 42 \
  --points out/portrait-semantic.json \
  --out out/portrait-semantic.svg
```

| Mode               | Color source                                       | Role of Semantic JSON                                                                                          |
| ------------------ | -------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Image only         | Image pixels                                       | Uses a default full-frame semantic document for base scatter or bead sampling                                  |
| Image + `scatter`  | Image pixels                                       | Controls local density, importance, and semantic tags; semantic mode can reinforce important regions and edges |
| Image + `bead`     | Cell-average color + built-in palette quantization | Regions and composition do not affect sampling; background settings remain available                           |
| Semantic JSON only | Region palettes                                    | Controls regions, colors, density, hierarchy, composition, and shape                                           |

Semantic v2 supports nested regions, palette inheritance, and parent metadata. See [schema/semantic.schema.json](schema/semantic.schema.json) for the contract and [examples/semantic-v2/](examples/semantic-v2/) for examples.

## Visual Point IR

Visual Point IR is the stable contract between sampling and rendering. Coordinates, size, and importance use normalized values, so output resolution can change without recomputing the composition.

```json
{
  "version": "1.0",
  "canvas": {
    "width": 800,
    "height": 800,
    "background": "#F4EFE6"
  },
  "seed": 42,
  "points": [
    {
      "id": "p0",
      "x": 0.46,
      "y": 0.38,
      "color": "#E4A45A",
      "size": 0.018,
      "opacity": 0.96,
      "semantic": "face",
      "region": "face",
      "importance": 0.92,
      "style": {
        "shape": "circle",
        "rotation": 6,
        "depth": 0.78
      }
    }
  ],
  "meta": {
    "layout": "scatter",
    "colorSource": "pixel",
    "generator": "img2points@1.x"
  }
}
```

Why the IR matters:

- **Reproducible** — identical input, options, implementation version, and seed produce identical Point JSON.
- **Portable** — renderers do not depend on the source image or directly consume Semantic documents.
- **Re-renderable** — the same data can target another size, preset, background, or renderer.
- **Inspectable** — points may carry `semantic`, `region`, `layer`, `importance`, and custom metadata.
- **Backward-compatible** — legacy flat Point JSON is lifted into canonical Visual Point IR when read.

See [schema/visual-ir.schema.json](schema/visual-ir.schema.json) and [examples/visual-ir.json](examples/visual-ir.json) for the full format.

## Output Pipeline

| Output           | Flag       | Best suited for                                                            |
| ---------------- | ---------- | -------------------------------------------------------------------------- |
| SVG              | `--out`    | Web use, design tools, vector assets, and later editing                    |
| PNG              | `--png`    | Social media, previews, and bitmap delivery                                |
| Point JSON       | `--points` | Sampling cache, version control, re-rendering, and programmatic processing |
| Interactive HTML | `--html`   | A presentation page with pointer-local point magnification                 |
| Debug Viewer     | `--viewer` | Zoom, pan, layer/region filtering, and sampling diagnostics                |

```bash
# SVG → PNG
npx tsx src/cli.ts \
  --from-svg out/portrait-dot.svg \
  --png out/portrait-dot.png \
  --width 1600

# Inspect, validate, and visualize Point IR
npx tsx src/cli.ts --inspect out/portrait-points.json
npx tsx src/cli.ts --validate out/portrait-points.json
npx tsx src/cli.ts \
  --from-points out/portrait-points.json \
  --viewer out/portrait-debug.html
```

## CLI Reference

```bash
npx tsx src/cli.ts --help
```

| Flag                               | Description                                                                                                |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `<semantic.json>`                  | Optional positional input; use it as an image-density control layer or as a standalone image-free input    |
| `--image <file>`                   | Read PNG/JPEG pixels and local edge information                                                            |
| `--from-points <file>`             | Re-render existing Visual Point IR without reading an image                                                |
| `--from-svg <file>`                | Convert an existing SVG to PNG; requires `--png`                                                           |
| `--layout scatter\|bead`           | Image-sampling layout; explicit selection is recommended                                                   |
| `--preset default\|dot\|bead`      | Appearance for the SVG renderer                                                                            |
| `--seed <n>`                       | Deterministic random seed; defaults to `42`                                                                |
| `--target-points <n>`              | Target scale / base budget for image sampling; defaults to roughly `11000` for scatter and `6400` for bead |
| `--total-points <n>`               | Alias of `--target-points`; semantic sampling treats it as the global base budget                          |
| `--density-mode uniform\|semantic` | Semantic mode adds detail around high-importance / high-density regions on top of base coverage            |
| `--preserve-edges true\|false`     | Reinforce image edges in semantic-density mode; defaults to `true`                                         |
| `--width <n>` / `--height <n>`     | Output canvas dimensions; height defaults from the input aspect ratio                                      |
| `--background <color>`             | Override the canvas background, for example `#F4EFE6` or `transparent`                                     |
| `--points <file>`                  | Generate and save Visual Point IR                                                                          |
| `--out <file.svg>`                 | Write SVG; when no output file is selected, SVG is written to stdout                                       |
| `--png <file.png>`                 | Also write PNG                                                                                             |
| `--html <file.html>`               | Write the interactive lens page                                                                            |
| `--inspect <file>`                 | Print point, region, layer, and occupancy statistics                                                       |
| `--validate <file>`                | Run structural runtime checks on Semantic or Point JSON                                                    |
| `--viewer <file.html>`             | Write the developer-oriented Point IR Debug Viewer                                                         |

> `--target-points` and `--total-points` are visual budgets, not strict final-count guarantees. Grid dimensions are rounded to the canvas ratio, while edge and Semantic enhancement may append points.

## TypeScript API

The repository currently exposes a **TypeScript source-first** API intended for use through `tsx` inside the repository or through an upstream bundler.

```ts
import { writeFileSync } from "node:fs";
import { runPipeline } from "./src/index.ts";

const { points, svg } = runPipeline({
  image: "examples/portrait-reference.png",
  generate: {
    layout: "scatter",
    seed: 42,
    targetPoints: 8000,
  },
  render: {
    preset: "dot",
    width: 1200,
  },
});

writeFileSync("out/portrait-points.json", JSON.stringify(points, null, 2));
writeFileSync("out/portrait.svg", svg ?? "");
```

The root API also exports:

- Sampling: `generatePoints`, `createSamplingEngine`, `createPointSampler`
- Representation: `createPoint`, `createVisualScene`, `toVisualScene`
- Rendering: `createSvgRenderer`, `registerRenderer`
- Tooling: `renderSvg`, `exportPng`, `exportHtml`, `inspectPointDocument`

## Design Principles

1. **Data before pixels** — create a durable visual representation before deciding how it should finally look.
2. **Determinism over accidental beauty** — randomness must be seed-controlled and every result must be replayable.
3. **Semantics steer density, not color** — with a reference image, Semantic JSON chooses where to focus while real pixels provide color.
4. **Renderers never generate points** — a renderer reads Visual Point IR; it does not own sampling logic or read the image again.
5. **Models describe; code constructs** — AI may describe visual structure, but geometry, point placement, color sampling, and rendering remain code-driven.

## Project Structure

```text
src/
├── analyzer/        Semantic input normalization and usage rules
├── core/            Pipeline and public type contracts
├── representation/  Visual Point IR, validation, and legacy migration
├── sampler/         Scatter, semantic density, and bead-grid sampling
├── renderer/        SVG renderer, registry, and output adapters
└── utils/           Image decoding, pixel sampling, edges, and palettes
schema/              Semantic / Point / Visual IR JSON Schemas
presets/             Dot, bead, default looks, and bead palette
examples/            Images, IR, Semantic v1/v2, and interactive outputs
tests/               Determinism, sampling, IR, renderer, CLI, and tooling tests
```

## Quality & Scope

The automated test suite covers these critical contracts:

- Reproducible Point IR and SVG for the same seed
- PNG/JPEG pixel sampling and format detection
- Semantic density, importance, and edge reinforcement
- Normalized coordinates and cross-resolution re-rendering
- Visual IR validation, legacy Point JSON migration, and JSON round trips
- SVG renderer and custom renderer registration
- SVG → PNG, interactive HTML, and Debug Viewer output

Current boundaries:

- The built-in Analyzer does not call a vision model. Semantic JSON comes from a person or an upstream AI/CV system.
- Stable input currently focuses on PNG/JPEG, with a Node.js runtime for offline asset generation.
- The project does not perform foreground segmentation or automatic background removal. Edges reinforce detail; they are not semantic masks.
- Stable rendering path is SVG. Canvas and Particle remain extension directions.

## Development

```bash
# Run the complete test suite
npm test
```

Issues, feature proposals, and real-world examples are welcome through [GitHub Issues](https://github.com/endlessYoung/img2points/issues). Pull requests around renderers, sampling strategies, Schemas, and the example gallery are especially useful.

## Roadmap

- Injectable Analyzer / Sampler / Renderer pipeline
- Stricter global point budgets and runtime JSON Schema validation
- Canvas / Particle renderers
- Standard npm package, type declarations, and CLI binary
- Benchmarks and performance work for large point scenes

## License

[MIT](LICENSE)
