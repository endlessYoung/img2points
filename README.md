<p align="center">
  <img src="examples/portrait.png" alt="img2points bead portrait" width="280" />
</p>

<h1 align="center">img2points</h1>

<p align="center">
  Turn a photo into deterministic pointillism or bead-art SVG.<br />
  把照片变成可复现的点阵或拼豆 SVG。
</p>

<p align="center">
  <a href="#中文">中文</a> · <a href="#english">English</a>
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
Image → Point JSON → SVG / PNG / interactive HTML
```

Pixel colors come from the photo. The same seed always produces the same points.

---

## 中文

把一张 PNG/JPEG 变成圆点点阵或拼豆风格的矢量图，也可导出 PNG，以及带局部放大的交互页面。

Semantic JSON 可选：用来提高眼睛、嘴唇、文字等区域的点密度。不传图片、只传 Semantic 时，颜色来自调色板，适合抽象构图。

### 安装

需要 Node.js 20+。

```bash
git clone https://github.com/endlessYoung/img2points.git
cd img2points
npm install
```

### 用法

还原原图用 `dot`；拼豆网格用 `bead`（整齐格子、统一珠子、有限色板）。

```bash
# 照片 → 圆点 SVG
npx tsx src/cli.ts --image examples/portrait-reference.png --preset dot --seed 42 --out examples/portrait.svg --points examples/portrait-points.json

# 照片 → 拼豆
npx tsx src/cli.ts --image examples/portrait-reference.png --preset bead --seed 42 --width 800 --out examples/portrait.svg --points examples/portrait-points.json

# 仅 Semantic JSON（无照片，抽象色块）
npx tsx src/cli.ts examples/semantic.json --preset bead --seed 42 --out examples/output.svg --points examples/points.json

# 已有 Point JSON 再渲染
npx tsx src/cli.ts --from-points examples/portrait-points.json --preset bead --out examples/portrait.svg

# SVG → PNG
npx tsx src/cli.ts --from-svg examples/portrait.svg --png examples/portrait.png

# 拼豆透镜页（鼠标附近局部放大）
npx tsx src/cli.ts --from-points examples/portrait-points.json --preset bead --html examples/portrait-interactive.html
```

| 参数 | 说明 |
| --- | --- |
| `--image` | 从 PNG/JPEG 采样颜色和轮廓 |
| `--preset default\|bead\|dot` | 渲染风格。还原原图用 `dot`，拼豆用 `bead` |
| `--layout scatter\|bead` | 采样布局。`bead` preset 默认 `bead` |
| `--seed` | 可复现随机 |
| `--width` `--height` | 输出像素尺寸 |
| `--target-points` | 图像模式点数（dot 约 11000，bead 约 6400） |
| `--background` | 画布底色，如 `#F4EFE6` 或 `transparent` |
| `--out` | 写出 SVG |
| `--points` | 写出 Point JSON |
| `--png` | 写出 PNG |
| `--html` | 写出交互 HTML |
| `--from-points` | 从已有 Point JSON 渲染 |
| `--from-svg` | 已有 SVG 转 PNG |

### Preset

| Preset | 效果 |
| --- | --- |
| `default` | 普通点阵，轻微阴影和高光 |
| `bead` | 拼豆：整齐网格、统一珠子、有限色板 |
| `dot` | 纯圆点，更接近原图 |

点坐标是归一化的，改画布尺寸不会改变构图。同一份 Point JSON 可以反复渲染成不同尺寸或 preset。

架构图：[`docs/architecture/img2points-pipeline.html`](docs/architecture/img2points-pipeline.html)

```bash
npm test
```

---

## English

Turn a PNG/JPEG into dotted pointillism or fuse-bead SVG. You can also export PNG, or an HTML page with local magnification near the pointer.

Semantic JSON is optional: it only boosts density in regions like eyes, lips, or type. Without a photo, colors come from palettes — useful for abstract compositions.

### Install

Node.js 20+.

```bash
git clone https://github.com/endlessYoung/img2points.git
cd img2points
npm install
```

### Usage

Use `dot` for likeness. Use `bead` for a regular fuse-bead grid (uniform rounded squares, limited palette).

```bash
# Photo → dotted SVG
npx tsx src/cli.ts --image examples/portrait-reference.png --preset dot --seed 42 --out examples/portrait.svg --points examples/portrait-points.json

# Photo → beads
npx tsx src/cli.ts --image examples/portrait-reference.png --preset bead --seed 42 --width 800 --out examples/portrait.svg --points examples/portrait-points.json

# Semantic JSON only (no photo; abstract color masses)
npx tsx src/cli.ts examples/semantic.json --preset bead --seed 42 --out examples/output.svg --points examples/points.json

# Re-render from Point JSON
npx tsx src/cli.ts --from-points examples/portrait-points.json --preset bead --out examples/portrait.svg

# SVG → PNG
npx tsx src/cli.ts --from-svg examples/portrait.svg --png examples/portrait.png

# Bead lens page (magnify near the pointer)
npx tsx src/cli.ts --from-points examples/portrait-points.json --preset bead --html examples/portrait-interactive.html
```

| Flag | Meaning |
| --- | --- |
| `--image` | Sample colors and silhouette from a PNG/JPEG |
| `--preset default\|bead\|dot` | Render style. `dot` for likeness, `bead` for fuse beads |
| `--layout scatter\|bead` | Sampling layout. The `bead` preset defaults to `bead` |
| `--seed` | Reproducible randomness |
| `--width` `--height` | Output pixel size |
| `--target-points` | Image-mode count (dot ~11000, bead ~6400) |
| `--background` | Canvas fill, e.g. `#F4EFE6` or `transparent` |
| `--out` | Write SVG |
| `--points` | Write Point JSON |
| `--png` | Write PNG |
| `--html` | Write interactive HTML |
| `--from-points` | Render an existing Point JSON |
| `--from-svg` | Convert an existing SVG to PNG |

### Presets

| Preset | Look |
| --- | --- |
| `default` | Standard pointillism, light shadow and highlight |
| `bead` | Fuse beads: regular grid, uniform beads, limited palette |
| `dot` | Flat circles, closer to the photo |

Point coordinates are normalized, so changing canvas size does not change composition. The same Point JSON can be re-rendered at another size or preset.

Architecture diagram: [`docs/architecture/img2points-pipeline.html`](docs/architecture/img2points-pipeline.html)

```bash
npm test
```

## License

[MIT](LICENSE)
