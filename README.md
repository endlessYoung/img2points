<p align="center">
  <img src="examples/portrait.png" alt="Bead preset portrait" width="360" />
</p>

<h1 align="center">img2points</h1>

<p align="center">
  <b>Turn a photo into deterministic pointillism or bead-art SVG.</b><br />
  把照片变成可复现的点阵或拼豆 SVG。
</p>

<p align="center">
  <a href="#gallery">Gallery</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#中文">中文</a> ·
  <a href="#english">English</a>
</p>

<p align="center">
  <a href="https://github.com/endlessYoung/img2points/actions/workflows/ci.yml"><img src="https://github.com/endlessYoung/img2points/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/endlessYoung/img2points?color=blue" alt="License" /></a>
  <a href="https://nodejs.org"><img src="https://img.shields.io/badge/node-%3E%3D20-339933?logo=nodedotjs&logoColor=white" alt="Node.js" /></a>
  <a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript&logoColor=white" alt="TypeScript" /></a>
  <img src="https://img.shields.io/badge/output-SVG%20%7C%20PNG%20%7C%20HTML-22d3ee" alt="Output formats" />
  <a href="https://github.com/endlessYoung/img2points/issues"><img src="https://img.shields.io/github/issues/endlessYoung/img2points" alt="Issues" /></a>
</p>

```text
Image  →  Visual Point IR  →  Renderer  →  SVG / PNG / HTML
              ↑
     optional Semantic JSON (scatter density only)
```

Pixel colors come from the photo. After IR is written, restyling does not re-read the image. The same seed always produces the same points.

## Gallery

Same portrait, same seed, two presets.

<table>
  <tr>
    <td align="center" width="33%">
      <img src="examples/portrait-reference.png" width="240" alt="Original portrait" /><br />
      <sub><b>Original</b></sub>
    </td>
    <td align="center" width="33%">
      <img src="examples/portrait.png" width="240" alt="Bead preset output" /><br />
      <sub><b>Bead</b> · <code>--layout bead</code> + <code>--preset bead</code></sub>
    </td>
    <td align="center" width="33%">
      <img src="examples/portrait-dot.png" width="240" alt="Dot preset output" /><br />
      <sub><b>Dot</b> · <code>--preset dot</code> · closer likeness</sub>
    </td>
  </tr>
</table>

Interactive lens page (magnify near the pointer): [examples/portrait-interactive.html](examples/portrait-interactive.html)

Coarser circular bead art from the same IR (no re-sample): `--renderer bead --grid-size 20` or `npm run bead-art`.

Coarser circular bead art from the same IR (no re-sample): `--renderer bead --grid-size 20` or `npm run bead-art`.

## Architecture

<p align="center">
  <a href="docs/architecture/img2points-pipeline.html">
    <img src="docs/architecture/pipeline.png" alt="img2points project structure and pipeline" width="920" />
  </a>
</p>

<p align="center">
  <sub>Interactive version: <a href="docs/architecture/img2points-pipeline.html">docs/architecture/img2points-pipeline.html</a></sub>
</p>

```text
Image  →  Analyzer  →  Sampler  →  Visual Point IR  →  Renderer  →  SVG
   │                      ↑                ↑
   │              optional Semantic    --from-points
   └──────── pixel colors ─────────────┘
                      │
                      IR 之后不再读图
```

三套旋钮互不替代：

| 旋钮 | 作用 | 例子 |
| --- | --- | --- |
| `--layout` | **采样**：点怎么铺 | `scatter` 散点 / `bead` 网格写入 IR |
| `--preset` | **核心 SVG 外观** | `dot` 圆点 / `bead` 圆角方珠（有多少点画多少颗） |
| `--renderer` | **选用哪套渲染器** | `svg`（默认）/ `bead`（渲染时池化成圆珠拼豆） |

`--renderer bead` 不走核心 SVG renderer。同一份 IR 用 `--grid-size` 改疏密，不必重新采样。细节见 [SKILL.md](SKILL.md)、[docs/sampling-field.md](docs/sampling-field.md)、[docs/render-system.md](docs/render-system.md)。

## Features

<table>
  <tr>
    <td>
      <b>Pixel sampling</b><br />
      <sub>PNG / JPEG colors and silhouette</sub>
    </td>
    <td>
      <b>Deterministic</b><br />
      <sub>Same seed → same Point JSON</sub>
    </td>
    <td>
      <b>Layout ≠ preset ≠ renderer</b><br />
      <sub>Sample, style, or swap the engine</sub>
    </td>
  </tr>
  <tr>
    <td>
      <b>Normalized coords</b><br />
      <sub>Resize the canvas, keep composition</sub>
    </td>
    <td>
      <b>Re-render later</b><br />
      <sub>Save IR, swap preset or bead gridSize</sub>
    </td>
    <td>
      <b>Bead Art Renderer</b><br />
      <sub>Pool IR into circular beads, no re-sample</sub>
    </td>
  </tr>
</table>

---

## 中文

把一张 PNG/JPEG 变成圆点点阵或拼豆风格的矢量图，也可导出 PNG，以及带局部放大的交互页面。这是一个 **图片技能**：颜色和轮廓来自 `--image`，不要用一句话去生成图。

管线是 **Image → Visual Point IR → Renderer**。Semantic JSON **可选**。有照片时它只在 `--layout scatter` 下加密眼睛、嘴唇、文字等区域；`--layout bead` 忽略 regions。模型只准写 Semantic，不准直接出 SVG 或逐点。IR 写好之后换 preset / renderer 不再读图。

### 安装

需要 Node.js 20+。

```bash
git clone https://github.com/endlessYoung/img2points.git
cd img2points
npm install
```

### 快速开始

```bash
# 照片 → 拼豆 PNG（采样网格 + 核心 SVG 圆角方珠）
npx tsx src/cli.ts --image examples/portrait-reference.png --preset bead --seed 42 --width 800 --png out-bead.png

# 照片 → 圆点 PNG（更接近原图）
npx tsx src/cli.ts --image examples/portrait-reference.png --preset dot --seed 42 --width 800 --png out-dot.png

# 照片 → Bead Art Renderer（渲染时池化成圆珠，默认 20 列）
npx tsx src/cli.ts --image examples/portrait-reference.png --layout bead --renderer bead --grid-size 20 --bead-radius 0.45 --out out/bead-art.svg --png out/bead-art.png
```

或 `npm run bead-art`（默认 `examples/portrait-reference.png` → `out/bead-art.svg`）。

### 用法

```bash
# 照片 → 圆点 SVG + Point JSON
npx tsx src/cli.ts --image examples/portrait-reference.png --preset dot --seed 42 --out examples/portrait-dot.svg --points examples/portrait-points.json

# 照片 → 拼豆 SVG / PNG / 交互页（--preset bead，有多少点画多少颗）
npx tsx src/cli.ts --image examples/portrait-reference.png --preset bead --seed 42 --width 800 \
  --out examples/portrait.svg --points examples/portrait-points.json \
  --png examples/portrait.png --html examples/portrait-interactive.html

# 已有 Point JSON → 换疏密的圆珠拼豆（不再读图）
npx tsx src/cli.ts --from-points examples/portrait-points.json --renderer bead --grid-size 40 --out out/bead-art.svg

# 照片 + Semantic 密度 overlay（仅 scatter）
npx tsx src/cli.ts --image examples/portrait-reference.png examples/portrait-semantic.json \
  --preset dot --layout scatter --seed 42 --out examples/portrait-dot.svg

# 已有 Point JSON 再渲染（核心 SVG preset）
npx tsx src/cli.ts --from-points examples/portrait-points.json --preset bead --out examples/portrait.svg

# SVG → PNG
npx tsx src/cli.ts --from-svg examples/portrait.svg --png examples/portrait.png
```

### CLI

| 参数 | 说明 |
| --- | --- |
| `--image` | 从 PNG/JPEG 采样颜色和轮廓 |
| `--layout scatter\|bead` | 采样布局。`bead` 把网格写入 IR。未写时 `--preset bead` 仍默认 `bead` 布局（兼容，将弃用） |
| `--preset default\|bead\|dot` | 核心 SVG renderer 的外观。还原原图用 `dot`，圆角方珠用 `bead` |
| `--renderer svg\|bead` | 选用渲染器。`bead` 是独立拼豆引擎（网格吸附 + 圆珠 + 有限色板），不走 `--preset` |
| `--grid-size` | 仅 `--renderer bead`：列数。行数跟画布比例走。默认 20 |
| `--bead-radius` | 仅 `--renderer bead`：珠半径相对格子边长。默认 0.45 |
| `--seed` | 可复现随机 |
| `--width` `--height` | 输出像素尺寸 |
| `--target-points` | 图像模式点数（scatter 约 11000，bead 约 6400） |
| `--background` | 画布底色，如 `#F4EFE6` 或 `transparent` |
| `--out` | 写出 SVG |
| `--points` | 写出 Point JSON（Visual Point IR） |
| `--png` | 写出 PNG |
| `--html` | 写出交互 HTML |
| `--from-points` | 从已有 IR 渲染，不再读图 |
| `--from-svg` | 已有 SVG 转 PNG |
| `--inspect` | 调试：打印点数 / region / layer |
| `--validate` | 调试：校验 Semantic 或 Point JSON |
| `--viewer` | 调试：缩放、拖拽、显隐 layer（不是产品页） |

### Preset 与 Renderer

| 选项 | 层 | 效果 |
| --- | --- | --- |
| `--preset default` | SvgRenderer | 普通点阵，轻微阴影和高光 |
| `--preset bead` | SvgRenderer | 圆角方珠 + 软阴影。网格与色板来自 `--layout bead` |
| `--preset dot` | SvgRenderer | 纯圆点，更接近原图 |
| `--renderer bead` | BeadArtRenderer | 把 IR 池化成圆形珠；`--grid-size` 改疏密，`--bead-radius` 改珠径 |

点坐标是归一化的，改画布尺寸不会改变构图。同一份 Point JSON 可以反复渲染成不同尺寸、preset，或交给 Bead Art Renderer 做不同 `gridSize`。`gridSize` 只能变粗或持平，不能比 IR 更细。

```bash
npm test
```

---

## English

Turn a PNG/JPEG into dotted pointillism or fuse-bead SVG. You can also export PNG, or an HTML page with local magnification near the pointer. This skill is **image-in**: colors and silhouette come from `--image`. Do not generate pictures from a text prompt.

The pipeline is **Image → Visual Point IR → Renderer**. Semantic JSON is optional. With a photo it only boosts density (eyes, lips, type) under `--layout scatter`. `--layout bead` ignores regions. The model may write Semantic JSON; it must not emit SVG or individual points. After IR is written, swapping preset or renderer does not re-read the photo.

### Install

Node.js 20+.

```bash
git clone https://github.com/endlessYoung/img2points.git
cd img2points
npm install
```

### Quick start

```bash
# Photo → bead PNG (sample grid + SVG rounded squares)
npx tsx src/cli.ts --image examples/portrait-reference.png --preset bead --seed 42 --width 800 --png out-bead.png

# Photo → dotted PNG (closer likeness)
npx tsx src/cli.ts --image examples/portrait-reference.png --preset dot --seed 42 --width 800 --png out-dot.png

# Photo → Bead Art Renderer (pool IR into circular beads; default 20 columns)
npx tsx src/cli.ts --image examples/portrait-reference.png --layout bead --renderer bead --grid-size 20 --bead-radius 0.45 --out out/bead-art.svg --png out/bead-art.png
```

Or `npm run bead-art` (default `examples/portrait-reference.png` → `out/bead-art.svg`).

### Usage

```bash
# Photo → dotted SVG + Point JSON
npx tsx src/cli.ts --image examples/portrait-reference.png --preset dot --seed 42 --out examples/portrait-dot.svg --points examples/portrait-points.json

# Photo → bead SVG / PNG / lens page (--preset bead; one glyph per IR point)
npx tsx src/cli.ts --image examples/portrait-reference.png --preset bead --seed 42 --width 800 \
  --out examples/portrait.svg --points examples/portrait-points.json \
  --png examples/portrait.png --html examples/portrait-interactive.html

# Existing Point JSON → circular bead art at another grid size (no image)
npx tsx src/cli.ts --from-points examples/portrait-points.json --renderer bead --grid-size 40 --out out/bead-art.svg

# Photo + Semantic density overlay (scatter only)
npx tsx src/cli.ts --image examples/portrait-reference.png examples/portrait-semantic.json \
  --preset dot --layout scatter --seed 42 --out examples/portrait-dot.svg

# Re-render from Point JSON (core SVG preset)
npx tsx src/cli.ts --from-points examples/portrait-points.json --preset bead --out examples/portrait.svg

# SVG → PNG
npx tsx src/cli.ts --from-svg examples/portrait.svg --png examples/portrait.png
```

### CLI

| Flag | Meaning |
| --- | --- |
| `--image` | Sample colors and silhouette from a PNG/JPEG |
| `--layout scatter\|bead` | Sampling layout. `bead` writes a grid into IR. Unspecified `--preset bead` still defaults to `bead` layout (compat, deprecated) |
| `--preset default\|bead\|dot` | Look for the core SVG renderer. `dot` for likeness, `bead` for rounded-square beads |
| `--renderer svg\|bead` | Which renderer. `bead` is the standalone bead-art engine (grid snap + circles + limited palette); it ignores `--preset` |
| `--grid-size` | `--renderer bead` only: bead columns. Rows follow canvas aspect. Default 20 |
| `--bead-radius` | `--renderer bead` only: circle radius as a fraction of cell size. Default 0.45 |
| `--seed` | Reproducible randomness |
| `--width` `--height` | Output pixel size |
| `--target-points` | Image-mode count (scatter ~11000, bead ~6400) |
| `--background` | Canvas fill, e.g. `#F4EFE6` or `transparent` |
| `--out` | Write SVG |
| `--points` | Write Point JSON (Visual Point IR) |
| `--png` | Write PNG |
| `--html` | Write interactive HTML |
| `--from-points` | Render an existing IR without reading the image |
| `--from-svg` | Convert an existing SVG to PNG |
| `--inspect` | Debug: print point / region / layer counts |
| `--validate` | Debug: check Semantic or Point JSON |
| `--viewer` | Debug: zoom, pan, hide layers (not a product UI) |

### Presets vs renderer

| Option | Layer | Look |
| --- | --- | --- |
| `--preset default` | SvgRenderer | Standard pointillism, light shadow and highlight |
| `--preset bead` | SvgRenderer | Rounded squares + soft shadow. Grid and palette snap come from `--layout bead` |
| `--preset dot` | SvgRenderer | Flat circles, closer to the photo |
| `--renderer bead` | BeadArtRenderer | Pool IR into circular beads; `--grid-size` sets coarseness, `--bead-radius` sets fill |

Point coordinates are normalized, so changing canvas size does not change composition. The same Point JSON can be re-rendered at another size or preset, or passed to the Bead Art Renderer with a different `gridSize`. `gridSize` can only coarsen or match the IR; it cannot invent finer detail.

```bash
npm test
```

## License

[MIT](LICENSE)
