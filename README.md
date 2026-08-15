<p align="center">
  <img src="examples/portrait.png" alt="Bead preset portrait" width="360" />
</p>

<h1 align="center">img2points</h1>

<p align="center">
  <b>Turn a photo into deterministic pointillism or bead-art SVG.</b><br />
  把照片变成可复现的点阵或拼豆 SVG。<br />
  <b>No vision model required — text-only, non-multimodal models can generate too.</b><br />
  不需要视觉大模型，非多模态也可以生成。
</p>

<p align="center">
  <b>English</b> ·
  <a href="#zh">简体中文</a>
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
  <img src="https://img.shields.io/badge/vision%20model-not%20required-8b5cf6" alt="No vision model required" />
  <img src="https://img.shields.io/badge/output-SVG%20%7C%20PNG%20%7C%20HTML-22d3ee" alt="Output formats" />
  <a href="https://github.com/endlessYoung/img2points/issues"><img src="https://img.shields.io/github/issues/endlessYoung/img2points" alt="Issues" /></a>
</p>

> **img2points is not another one-shot image filter. It is a visual compilation pipeline designed to be saved, inspected, and replayed.**
>
> It compiles PNG/JPEG images into a stable **Visual Point IR**, then renders that IR as pointillism, bead art, PNG, or interactive HTML.
>
> **No vision model, no multimodal API.** A text-only LLM can call the CLI. The program reads the pixels, places the points, and writes the SVG.

## Why img2points

Most image-to-dot scripts lock sampling, randomness, and final appearance into a single render. Changing the resolution, material, or output format means reading the image again, while reproducing an earlier result is often difficult. **img2points separates deterministic sampling from rendering, turning a one-time effect into a reusable visual asset.**

| Core capability                    | What it gives you                                                                                                                                                     |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **No vision model required**       | Works with text-only / non-multimodal agents. The CLI reads the PNG/JPEG; the model never has to see the photo.                                                       |
| **Deterministic by design**        | The same input, configuration, implementation version, and seed produce the same Point JSON—useful for version control, automation, and regression workflows.         |
| **Visual Point IR**                | Normalized coordinates, sampled colors, depth, and shape live in a standalone document. Once IR exists, re-rendering no longer reads the source image.                |
| **Image-faithful sampling**        | Colors come directly from PNG/JPEG pixels, with local edge information used to preserve visual detail instead of inventing an image from a prompt.                    |
| **Regular bead grid**              | Sample a regular square-bead grid from the image, using the pixel at each cell center. No cell averaging, palette snap, or render-time pooling.                      |
| **Multi-output toolchain**         | Produce SVG, PNG, Point JSON, and an interactive lens page from the same workflow, with inspect, validate, and viewer tools for debugging.                            |
| **Renderer-oriented architecture** | Sampling and rendering have separate responsibilities. The built-in SVG renderer consumes IR, and custom renderers can be registered.                                 |
| **Schema-backed contracts**        | Visual IR JSON Schema documents the data model and makes it easier to build structured tools on top.                                                                  |

### At a glance

| Dimension        | Current support                                      |
| ---------------- | ---------------------------------------------------- |
| Inputs           | PNG, JPEG, Visual Point IR, SVG                      |
| Sampling layouts | Natural `scatter`, regular `bead` grid               |
| Core SVG looks   | `default`, `dot`, `bead`                             |
| Renderers        | Core SVG renderer                                    |
| Outputs          | SVG, PNG, Point JSON, interactive HTML, Debug Viewer |
| Reproducibility  | Seeded sampling + stable normalized IR               |
| Agent requirement | Text-only LLM is enough; no vision / multimodal model |
| Runtime           | Node.js 20+ / TypeScript 5.x                          |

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

## Quick Start

### 1. Install

[Node.js 20+](https://nodejs.org/) is required.

```bash
npm install -g img2points
```

From source:

```bash
git clone https://github.com/endlessYoung/img2points.git
cd img2points
npm ci
```

### 2. Photo → pointillism SVG / PNG / Point IR

```bash
npx img2points \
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
npx img2points \
  --from-points out/portrait-points.json \
  --preset bead \
  --width 1600 \
  --out out/portrait-square-beads.svg
```

### 4. Photo → regular bead grid

```bash
npx img2points \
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
  <img src="examples/architecture/diagram.png" alt="img2points architecture: PNG/JPEG is sampled into Visual Point IR, then rendered to SVG, PNG, HTML, and Point JSON" width="100%" />
</p>

The architectural center is **Visual Point IR**, not SVG. The sampler creates points; renderers only consume them. Once image colors are written into IR, changing output size, visual treatment, or renderer does not read the image again.

### Two control planes: Layout ≠ Preset

| Control    | Stage         | Responsibility                                | Values                     |
| ---------- | ------------- | --------------------------------------------- | -------------------------- |
| `--layout` | Sampling      | How points are placed and how color enters IR | `scatter` / `bead`         |
| `--preset` | SVG rendering | How the SVG renderer draws each point         | `default` / `dot` / `bead` |

**`--layout bead --preset bead`** builds a regular grid during sampling, reads the pixel at each cell center (no cell average, no palette snap, no pooling), and draws every IR point as a rounded-square bead.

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
- **Portable** — renderers do not depend on the source image.
- **Re-renderable** — the same data can target another size, preset, background, or renderer.
- **Inspectable** — points may carry `layer`, `importance`, and custom metadata.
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
npx img2points \
  --from-svg out/portrait-dot.svg \
  --png out/portrait-dot.png \
  --width 1600

# Inspect, validate, and visualize Point IR
npx img2points --inspect out/portrait-points.json
npx img2points --validate out/portrait-points.json
npx img2points \
  --from-points out/portrait-points.json \
  --viewer out/portrait-debug.html
```

## CLI Reference

```bash
npx img2points --help
```

| Flag                               | Description                                                                                                |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `--image <file>`                   | Read PNG/JPEG pixels and local edge information                                                            |
| `--from-points <file>`             | Re-render existing Visual Point IR without reading an image                                                |
| `--from-svg <file>`                | Convert an existing SVG to PNG; requires `--png`                                                           |
| `--layout scatter\|bead`           | Image-sampling layout; explicit selection is recommended                                                   |
| `--preset default\|dot\|bead`      | Appearance for the SVG renderer                                                                            |
| `--seed <n>`                       | Deterministic random seed; defaults to `42`                                                                |
| `--target-points <n>`              | Target scale / base budget for image sampling; defaults to roughly `11000` for scatter and `6400` for bead |
| `--total-points <n>`               | Alias of `--target-points`                                                                                 |
| `--width <n>` / `--height <n>`     | Output canvas dimensions; height defaults from the input aspect ratio                                      |
| `--background <color>`             | Override the canvas background, for example `#F4EFE6` or `transparent`                                     |
| `--points <file>`                  | Generate and save Visual Point IR                                                                          |
| `--out <file.svg>`                 | Write SVG; when no output file is selected, SVG is written to stdout                                       |
| `--png <file.png>`                 | Also write PNG                                                                                             |
| `--html <file.html>`               | Write the interactive lens page                                                                            |
| `--inspect <file>`                 | Print point, region, layer, and occupancy statistics                                                       |
| `--validate <file>`                | Run structural runtime checks on Point JSON                                                                |
| `--viewer <file.html>`             | Write the developer-oriented Point IR Debug Viewer                                                         |

> `--target-points` and `--total-points` are visual budgets, not strict final-count guarantees. Grid dimensions are rounded to the canvas ratio.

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
3. **Pixels decide color** — with a reference image, real pixels provide color; sampling only decides where points go.
4. **Renderers never generate points** — a renderer reads Visual Point IR; it does not own sampling logic or read the image again.
5. **No vision model required** — a text-only model can drive the CLI. Geometry, point placement, color sampling, and rendering stay in code; the model never has to see the photo.

## Project Structure

```text
src/
├── analyzer/        Input normalization and usage rules
├── core/            Pipeline and public type contracts
├── representation/  Visual Point IR, validation, and legacy migration
├── sampler/         Scatter and bead-grid sampling
├── renderer/        SVG renderer, registry, and output adapters
└── utils/           Image decoding, pixel sampling, edges, and palettes
schema/              Point / Visual IR JSON Schemas
presets/             Dot, bead, and default looks
examples/            Images, IR, and interactive outputs
tests/               Determinism, sampling, IR, renderer, CLI, and tooling tests
```

## Quality & Scope

The automated test suite covers these critical contracts:

- Reproducible Point IR and SVG for the same seed
- PNG/JPEG pixel sampling and format detection
- Normalized coordinates and cross-resolution re-rendering
- Visual IR validation, legacy Point JSON migration, and JSON round trips
- SVG renderer and custom renderer registration
- SVG → PNG, interactive HTML, and Debug Viewer output

Current boundaries:

- Stable input currently focuses on PNG/JPEG, with a Node.js runtime for offline asset generation.
- The project does not perform foreground segmentation or automatic background removal. Edges reinforce detail; they are not masks.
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

---

<a id="zh"></a>

<h1 align="center">img2points</h1>

<p align="center">
  <b>不需要视觉大模型，非多模态也可以生成。</b>
</p>

<p align="center">
  <a href="#img2points">English</a> ·
  <b>简体中文</b>
</p>

<p align="center">
  <a href="#效果展示">效果展示</a> ·
  <a href="#为什么选择-img2points">核心价值</a> ·
  <a href="#快速开始">快速开始</a> ·
  <a href="#架构">架构</a> ·
  <a href="#cli-参考">CLI</a>
</p>

## 为什么选择 img2points

传统的“图片转点阵”脚本往往把采样、随机布局和最终样式绑死在一次渲染里：换尺寸、换材质、换输出格式都要重新读图，结果也难以精确复现。**img2points 用确定性 seed 与渲染无关的 Point IR 解开这层耦合，让一次采样成为可持续复用的视觉资产。**

**不需要视觉大模型，非多模态也可以生成。** 纯文本模型只要调用 CLI；读图、取色、铺点和写出 SVG 都由代码完成，模型不必“看见”照片。

| 核心能力                           | 带来的价值                                                                                      |
| ---------------------------------- | ----------------------------------------------------------------------------------------------- |
| **不需要视觉 / 多模态模型**        | 文本模型即可驱动。CLI 自己读取 PNG/JPEG，模型不用看图。                                         |
| **Deterministic by design**        | 相同输入、配置、版本与 seed 生成相同 Point JSON，适合版本管理、自动化流水线与视觉回归。         |
| **Visual Point IR**                | 将归一化坐标、像素颜色、深度与形状保存为独立数据；IR 生成后，重渲染不再读取原图。             |
| **Image-faithful sampling**        | 直接从 PNG/JPEG 采样颜色，并结合局部边缘信息组织点位，不依赖提示词猜测画面。                    |
| **规则拼豆网格**                   | 采样阶段从图片生成规则方珠网格，颜色取格子中心像素；不均色、不吸附色板、不在渲染阶段池化。              |
| **Multi-output toolchain**         | 同一条命令可产出 SVG、PNG、Point JSON 与交互透镜页，并提供 inspect、validate、viewer 调试工具。 |
| **Renderer-oriented architecture** | 采样与渲染职责分离，内置 SVG 渲染路径消费 IR，也支持通过 registry 接入自定义 renderer。     |
| **Schema-backed data contract**    | 提供 Visual IR Schema，便于理解格式并建设上层工具。                                             |

### 项目一览

| 维度     | 当前能力                                        |
| -------- | ----------------------------------------------- |
| 输入     | PNG、JPEG、Visual Point IR、SVG                     |
| 采样布局 | `scatter` 自然散点、`bead` 规则拼豆网格         |
| 核心外观 | `default`、`dot`、`bead`                        |
| 渲染器   | 核心 SVG renderer                               |
| 输出     | SVG、PNG、Point JSON、交互式 HTML、Debug Viewer |
| 可复现性 | Seeded sampling + stable normalized IR          |
| 运行环境 | Node.js 20+ / TypeScript 5.x                    |
| 模型要求 | 纯文本 LLM 即可，不需要视觉 / 多模态能力        |

## 效果展示

同一张照片、同一个 seed，通过不同的采样与渲染策略得到两种视觉语言。

<p align="center">
  <img src="examples/gallery-portrait.png" width="880" alt="同一张肖像的 Original、Bead、Dot 对比" />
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

- 交互式局部透镜：[examples/portrait-interactive.html](examples/portrait-interactive.html)

## 快速开始

### 1. 安装

需要 [Node.js 20+](https://nodejs.org/)。

```bash
npm install -g img2points
```

从源码安装：

```bash
git clone https://github.com/endlessYoung/img2points.git
cd img2points
npm ci
```

### 2. 照片 → 点彩 SVG / PNG / Point IR

```bash
npx img2points \
  --image examples/portrait-reference.png \
  --layout scatter \
  --preset dot \
  --seed 42 \
  --points out/portrait-points.json \
  --out out/portrait-dot.svg \
  --png out/portrait-dot.png
```

这一步会把采样结果保存为 `out/portrait-points.json`。之后可以脱离原图继续创作。

### 3. 同一份 IR → 另一种视觉风格

```bash
# 不重新读取图片，直接换成圆角方珠外观
npx img2points \
  --from-points out/portrait-points.json \
  --preset bead \
  --width 1600 \
  --out out/portrait-square-beads.svg
```

### 4. 照片 → 规则拼豆网格

```bash
npx img2points \
  --image examples/portrait-reference.png \
  --layout bead \
  --preset bead \
  --seed 42 \
  --target-points 6400 \
  --points out/bead-grid.json \
  --out out/bead-grid.svg \
  --png out/bead-grid.png
```

> 建议始终显式写出 `--layout bead --preset bead`。仅使用 `--preset bead` 隐式选择 bead layout 是兼容行为，后续版本将移除。

## 架构

<p align="center">
  <img src="examples/architecture/diagram.png" alt="img2points 架构：PNG/JPEG 采样为 Visual Point IR，再渲染为 SVG、PNG、HTML 与 Point JSON" width="100%" />
</p>

架构中心不是 SVG，而是 **Visual Point IR**：Sampler 负责生成点，Renderer 只消费点。图片颜色一旦写入 IR，后续切换尺寸、外观或渲染器都不再回读图片。

### 两层控制面：Layout ≠ Preset

| 控制面     | 所属阶段      | 负责什么                         | 可选值                     |
| ---------- | ------------- | -------------------------------- | -------------------------- |
| `--layout` | Sampling      | 点如何铺设、颜色如何写入 IR      | `scatter` / `bead`         |
| `--preset` | SVG Rendering | 核心 SVG renderer 如何绘制每个点 | `default` / `dot` / `bead` |

**`--layout bead --preset bead`**：采样阶段建立规则网格、读取格子中心像素色（不均色、不吸附色板、不池化）；SVG renderer 将每个 IR 点画成圆角方珠。

## Visual Point IR 中间表示

Visual Point IR 是采样器与渲染器之间的稳定契约。坐标、尺寸和重要性均采用归一化表示，因此输出分辨率可以变化，而构图无需重算。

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

IR 带来的直接收益：

- **可复现**：相同输入、选项、实现版本与 seed 得到相同 Point JSON。
- **可移植**：Renderer 不依赖原图。
- **可重绘**：同一份数据可切换尺寸、preset、背景与 renderer。
- **可检查**：点位可携带 `layer`、`importance` 与自定义 metadata。
- **向后兼容**：读取旧版 flat Point JSON 时会自动提升为 canonical Visual IR。

完整格式见 [schema/visual-ir.schema.json](schema/visual-ir.schema.json) 与 [examples/visual-ir.json](examples/visual-ir.json)。

## 输出管线

| 输出             | 参数       | 适合场景                                  |
| ---------------- | ---------- | ----------------------------------------- |
| SVG              | `--out`    | Web、设计工具、矢量资产与后续编辑         |
| PNG              | `--png`    | 社交媒体、预览图、位图交付                |
| Point JSON       | `--points` | 缓存采样、版本管理、二次渲染与程序化处理  |
| Interactive HTML | `--html`   | 鼠标附近点位局部放大的展示页              |
| Debug Viewer     | `--viewer` | 缩放、拖拽、layer / region 筛选与采样排查 |

```bash
# SVG → PNG
npx img2points \
  --from-svg out/portrait-dot.svg \
  --png out/portrait-dot.png \
  --width 1600

# 检查、校验与可视化 Point IR
npx img2points --inspect out/portrait-points.json
npx img2points --validate out/portrait-points.json
npx img2points \
  --from-points out/portrait-points.json \
  --viewer out/portrait-debug.html
```

## CLI 参考

```bash
npx img2points --help
```

| 参数                               | 说明                                                                      |
| ---------------------------------- | ------------------------------------------------------------------------- |
| `--image <file>`                   | 读取 PNG/JPEG，并从像素采样颜色与局部边缘                                 |
| `--from-points <file>`             | 从已有 Visual Point IR 重渲染，不再读取图片                               |
| `--from-svg <file>`                | 将已有 SVG 转成 PNG，需同时提供 `--png`                                   |
| `--layout scatter\|bead`           | 图片采样布局；建议始终显式指定                                            |
| `--preset default\|dot\|bead`      | 核心 SVG renderer 的外观                                                  |
| `--seed <n>`                       | 确定性随机 seed；默认 `42`                                                |
| `--target-points <n>`              | 图片采样的目标规模 / 基础预算；scatter 默认约 `11000`，bead 默认约 `6400` |
| `--total-points <n>`               | `--target-points` 的别名                                                  |
| `--width <n>` / `--height <n>`     | 输出画布尺寸；高度默认按输入宽高比推导                                    |
| `--background <color>`             | 覆盖画布背景，如 `#F4EFE6` 或 `transparent`                               |
| `--points <file>`                  | 生成并保存 Visual Point IR                                                |
| `--out <file.svg>`                 | 写出 SVG；未指定任何输出文件时 SVG 写入 stdout                            |
| `--png <file.png>`                 | 同时写出 PNG                                                              |
| `--html <file.html>`               | 写出交互式透镜页面                                                        |
| `--inspect <file>`                 | 输出点数、region、layer 与 occupancy 统计                                 |
| `--validate <file>`                | 对 Point JSON 做运行时结构检查                                            |
| `--viewer <file.html>`             | 写出面向开发调试的 Point IR Viewer                                        |

> `--target-points` / `--total-points` 是视觉预算，不是严格的最终点数承诺。规则网格会按画布比例取整。

## TypeScript 接口

当前仓库采用 **TypeScript source-first** 方式提供 API，适合在仓库内通过 `tsx` 或由上层 bundler 集成。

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

公开入口还包括：

- Sampling：`generatePoints`、`createSamplingEngine`、`createPointSampler`
- Representation：`createPoint`、`createVisualScene`、`toVisualScene`
- Rendering：`createSvgRenderer`、`registerRenderer`
- Tooling：`renderSvg`、`exportPng`、`exportHtml`、`inspectPointDocument`

## 设计原则

1. **Data before pixels** — 先得到可保存的视觉数据，再决定最终如何绘制。
2. **Determinism over accidental beauty** — 随机性必须受 seed 控制，结果必须可以重放。
3. **Pixels decide color** — 有参考图时，真实像素决定颜色，采样只决定点落在哪里。
4. **Renderers never generate points** — Renderer 只读 Visual IR，不拥有采样逻辑，也不回读图片。
5. **不需要视觉大模型** — 纯文本模型即可调用 CLI。几何、点位、取色与渲染始终由代码完成，模型不必看见照片。

## 项目结构

```text
src/
├── analyzer/        输入归一化与使用规则
├── core/            Pipeline 与公共类型契约
├── representation/  Visual Point IR、校验与旧格式迁移
├── sampler/         Scatter 与 bead grid 采样
├── renderer/        SVG renderer、registry 与输出工具
└── utils/           图片解码、像素采样、边缘与色板工具
schema/              Point / Visual IR Schema
presets/             Dot、bead、default 外观
examples/            图片、IR 与交互输出
tests/               确定性、采样、IR、渲染器、CLI 与工具测试
```

## 质量与能力边界

项目测试覆盖以下关键契约：

- 相同 seed 的 Point IR 与 SVG 可复现
- PNG/JPEG 像素采样与格式识别
- 归一化坐标和跨尺寸重渲染
- Visual IR 校验、旧 Point JSON 迁移与 JSON round-trip
- SVG renderer 与自定义 renderer 注册
- SVG → PNG、Interactive HTML 与 Debug Viewer 输出

当前边界：

- 当前稳定输入聚焦 PNG/JPEG，运行时聚焦 Node.js 离线资产生成。
- 项目不做前景分割或透明背景自动抠图；边缘用于细节增强，而不是分割掩膜。
- 当前稳定渲染路径是 SVG；Canvas / Particle 保留为扩展方向。

## 开发

```bash
# 运行完整测试
npm test
```

欢迎通过 [Issues](https://github.com/endlessYoung/img2points/issues) 提交问题、功能建议与真实案例，也欢迎围绕 renderer、sampling strategy、Schema 和示例画廊发起 Pull Request。

## 路线图

- 可注入的 Analyzer / Sampler / Renderer pipeline
- 更严格的全局 point budget 与 JSON Schema runtime validation
- Canvas / Particle renderer
- 标准化 npm package、类型声明与 CLI binary
- 大规模点场景 benchmark 与性能优化

## 许可证

[MIT](LICENSE)
