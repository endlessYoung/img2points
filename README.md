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
Image  →  Point JSON  →  SVG / PNG / interactive HTML
              ↑
     optional Semantic JSON (density only)
```

Pixel colors come from the photo. The same seed always produces the same points.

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
      <sub><b>Bead</b> · grid · limited palette</sub>
    </td>
    <td align="center" width="33%">
      <img src="examples/portrait-dot.png" width="240" alt="Dot preset output" /><br />
      <sub><b>Dot</b> · scatter · closer likeness</sub>
    </td>
  </tr>
</table>

Interactive lens page (magnify near the pointer): [examples/portrait-interactive.html](examples/portrait-interactive.html)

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
Image  →  Point JSON  →  Renderer  →  SVG / PNG / HTML
              ↑
     optional Semantic overlay (scatter density only)
```

`--layout` 决定怎么采样（`scatter` 散点 / `bead` 网格），`--preset` 只改看起来像什么。细节见 [SKILL.md](SKILL.md)、[docs/sampling-field.md](docs/sampling-field.md)、[docs/render-system.md](docs/render-system.md)。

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
      <b>Layout ≠ preset</b><br />
      <sub><code>--layout</code> samples; <code>--preset</code> styles</sub>
    </td>
  </tr>
  <tr>
    <td>
      <b>Normalized coords</b><br />
      <sub>Resize the canvas, keep composition</sub>
    </td>
    <td>
      <b>Re-render later</b><br />
      <sub>Save Point JSON, swap preset anytime</sub>
    </td>
    <td>
      <b>Three outputs</b><br />
      <sub>SVG · PNG · interactive HTML</sub>
    </td>
  </tr>
</table>

---

## 中文

把一张 PNG/JPEG 变成圆点点阵或拼豆风格的矢量图，也可导出 PNG，以及带局部放大的交互页面。这是一个 **图片技能**：颜色和轮廓来自 `--image`，不要用一句话去生成图。

Semantic JSON **可选**。有照片时它只在 `--layout scatter` 下加密眼睛、嘴唇、文字等区域；`--layout bead` 忽略 regions。模型只准写 Semantic，不准直接出 SVG 或逐点。

### 安装

需要 Node.js 20+。

```bash
git clone https://github.com/endlessYoung/img2points.git
cd img2points
npm install
```

### 快速开始

```bash
# 照片 → 拼豆 PNG
npx tsx src/cli.ts --image examples/portrait-reference.png --preset bead --seed 42 --width 800 --png out-bead.png

# 照片 → 圆点 PNG（更接近原图）
npx tsx src/cli.ts --image examples/portrait-reference.png --preset dot --seed 42 --width 800 --png out-dot.png
```

### 用法

```bash
# 照片 → 圆点 SVG + Point JSON
npx tsx src/cli.ts --image examples/portrait-reference.png --preset dot --seed 42 --out examples/portrait-dot.svg --points examples/portrait-points.json

# 照片 → 拼豆 SVG / PNG / 交互页
npx tsx src/cli.ts --image examples/portrait-reference.png --preset bead --seed 42 --width 800 \
  --out examples/portrait.svg --points examples/portrait-points.json \
  --png examples/portrait.png --html examples/portrait-interactive.html

# 照片 + Semantic 密度 overlay（仅 scatter）
npx tsx src/cli.ts --image examples/portrait-reference.png examples/portrait-semantic.json \
  --preset dot --layout scatter --seed 42 --out examples/portrait-dot.svg

# 已有 Point JSON 再渲染
npx tsx src/cli.ts --from-points examples/portrait-points.json --preset bead --out examples/portrait.svg

# SVG → PNG
npx tsx src/cli.ts --from-svg examples/portrait.svg --png examples/portrait.png
```

### CLI

| 参数 | 说明 |
| --- | --- |
| `--image` | 从 PNG/JPEG 采样颜色和轮廓 |
| `--preset default\|bead\|dot` | 只改渲染风格。还原原图用 `dot`，拼豆外观用 `bead` |
| `--layout scatter\|bead` | 采样布局，与 preset 独立。未写时 `--preset bead` 仍默认 `bead` 布局（兼容，将弃用） |
| `--seed` | 可复现随机 |
| `--width` `--height` | 输出像素尺寸 |
| `--target-points` | 图像模式点数（scatter 约 11000，bead 约 6400） |
| `--background` | 画布底色，如 `#F4EFE6` 或 `transparent` |
| `--out` | 写出 SVG |
| `--points` | 写出 Point JSON |
| `--png` | 写出 PNG |
| `--html` | 写出交互 HTML |
| `--from-points` | 从已有 Point JSON 渲染 |
| `--from-svg` | 已有 SVG 转 PNG |
| `--inspect` | 调试：打印点数 / region / layer |
| `--validate` | 调试：校验 Semantic 或 Point JSON |
| `--viewer` | 调试：缩放、拖拽、显隐 layer（不是产品页） |

### Preset

| Preset | 效果 |
| --- | --- |
| `default` | 普通点阵，轻微阴影和高光 |
| `bead` | 拼豆外观：圆角方珠、软阴影和高光。网格与色板吸附由 `--layout bead` 决定 |
| `dot` | 纯圆点，更接近原图 |

点坐标是归一化的，改画布尺寸不会改变构图。同一份 Point JSON 可以反复渲染成不同尺寸或 preset。

```bash
npm test
```

---

## English

Turn a PNG/JPEG into dotted pointillism or fuse-bead SVG. You can also export PNG, or an HTML page with local magnification near the pointer. This skill is **image-in**: colors and silhouette come from `--image`. Do not generate pictures from a text prompt.

Semantic JSON is optional. With a photo it only boosts density (eyes, lips, type) under `--layout scatter`. `--layout bead` ignores regions. The model may write Semantic JSON; it must not emit SVG or individual points.

### Install

Node.js 20+.

```bash
git clone https://github.com/endlessYoung/img2points.git
cd img2points
npm install
```

### Quick start

```bash
# Photo → bead PNG
npx tsx src/cli.ts --image examples/portrait-reference.png --preset bead --seed 42 --width 800 --png out-bead.png

# Photo → dotted PNG (closer likeness)
npx tsx src/cli.ts --image examples/portrait-reference.png --preset dot --seed 42 --width 800 --png out-dot.png
```

### Usage

```bash
# Photo → dotted SVG + Point JSON
npx tsx src/cli.ts --image examples/portrait-reference.png --preset dot --seed 42 --out examples/portrait-dot.svg --points examples/portrait-points.json

# Photo → bead SVG / PNG / lens page
npx tsx src/cli.ts --image examples/portrait-reference.png --preset bead --seed 42 --width 800 \
  --out examples/portrait.svg --points examples/portrait-points.json \
  --png examples/portrait.png --html examples/portrait-interactive.html

# Photo + Semantic density overlay (scatter only)
npx tsx src/cli.ts --image examples/portrait-reference.png examples/portrait-semantic.json \
  --preset dot --layout scatter --seed 42 --out examples/portrait-dot.svg

# Re-render from Point JSON
npx tsx src/cli.ts --from-points examples/portrait-points.json --preset bead --out examples/portrait.svg

# SVG → PNG
npx tsx src/cli.ts --from-svg examples/portrait.svg --png examples/portrait.png
```

### CLI

| Flag | Meaning |
| --- | --- |
| `--image` | Sample colors and silhouette from a PNG/JPEG |
| `--preset default\|bead\|dot` | Render style only. `dot` for likeness, `bead` for fuse-bead look |
| `--layout scatter\|bead` | Sampling layout, independent of preset. Unspecified `--preset bead` still defaults to `bead` layout (compat, deprecated) |
| `--seed` | Reproducible randomness |
| `--width` `--height` | Output pixel size |
| `--target-points` | Image-mode count (scatter ~11000, bead ~6400) |
| `--background` | Canvas fill, e.g. `#F4EFE6` or `transparent` |
| `--out` | Write SVG |
| `--points` | Write Point JSON |
| `--png` | Write PNG |
| `--html` | Write interactive HTML |
| `--from-points` | Render an existing Point JSON |
| `--from-svg` | Convert an existing SVG to PNG |
| `--inspect` | Debug: print point / region / layer counts |
| `--validate` | Debug: check Semantic or Point JSON |
| `--viewer` | Debug: zoom, pan, hide layers (not a product UI) |

### Presets

| Preset | Look |
| --- | --- |
| `default` | Standard pointillism, light shadow and highlight |
| `bead` | Fuse-bead look: rounded squares, soft shadow and highlight. Grid and palette snap come from `--layout bead` |
| `dot` | Flat circles, closer to the photo |

Point coordinates are normalized, so changing canvas size does not change composition. The same Point JSON can be re-rendered at another size or preset.

```bash
npm test
```

## License

[MIT](LICENSE)
