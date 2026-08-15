---
name: img2points
description: Converts an image into Semantic Visual JSON, then a deterministic Point JSON, then SVG pointillism or bead art. LLM never emits SVG or individual points. 把照片变成可复现的点阵 / 拼豆 SVG；模型只写 Semantic JSON，像素采样和渲染由代码完成。Use when the user asks for img2points, image-to-points, pointillism, bead art, 拼豆, 点阵 SVG, or dotted SVG from a picture.
---

# img2points

将输入图片理解为结构化视觉信息，再转换为可确定性渲染的 Point Representation，最终生成 SVG 点阵。

**不要让 LLM 直接生成 SVG，也不要输出单个 Point。**

```text
Input Image
    ↓  Vision / AI Analysis
Semantic Visual JSON
    ↓  Point Generator（代码）
Point Representation
    ↓  SVG Renderer（代码）
Output SVG
```

## 何时使用

- 用户要把一张图变成点阵 / 拼豆 / 圆点 SVG
- 用户提到 img2points、pointillism、bead art、dot mosaic
- 需要保留主体轮廓和主要颜色关系，而不是照片级还原

不要用它做：Web UI、在线编辑器、动画、Three.js / WebGL、粒子物理、商业 Vision API 接入。

## 工作流

复制并跟踪：

```text
- [ ] 1. 准备图片路径（PNG/JPEG）
- [ ] 2. 分析图片，只写 Semantic JSON（用于密度，不是颜色）
- [ ] 3. 用 Point Generator 生成 Point JSON
- [ ] 4. 用 SVG Renderer 输出 SVG
```

**有参考图时必须传入 `--image`。** 颜色和轮廓从像素采样，不要只靠 bbox 填色。

有 `--image` 时 region `palette` **不决定点色**；Semantic 只用于密度 / 重要性 overlay，且 **仅 `--layout scatter` 生效**。scatter 通过 `SamplingField.getDensity` / `getImportance` 读场，不把算法写进生成器。`--layout bead` 忽略 regions。`composition` **仅无图路径**生效。拼豆网格由 `--layout bead` 控制，`--preset` 只改渲染外观。未写 `--layout` 时，`--preset bead` 仍会默认 bead 布局（兼容，将弃用）。

```bash
npx tsx src/cli.ts --image photo.png semantic.json --preset dot --seed 42 --out output.svg --points points.json
```

只有图、没有 Semantic 也可以：

```bash
npx tsx src/cli.ts --image photo.png --preset dot --out output.svg
```

还原原图请用 `--preset dot`。拼豆外观用 `--preset bead`（核心 SVG renderer 的圆角方珠）。拼豆网格（整齐格子、单元格均色、吸附色板）用 `--layout bead`。

独立 **Bead Art Renderer**（网格吸附 + 圆形珠 + 有限色板，不走核心 SVG renderer）：

```bash
npx tsx src/cli.ts --image photo.png --layout bead --renderer bead --grid-size 20 --bead-radius 0.45 --out out/bead-art.svg --png out/bead-art.png
```

或跑 demo：

```bash
npm run bead-art
```

```bash
npx tsx src/cli.ts --image photo.png --preset bead --out output.svg
```

已有 SVG 转 PNG：

```bash
npx tsx src/cli.ts --from-svg examples/portrait.svg --png examples/portrait.png
```

拼豆透镜交互（鼠标附近局部放大）：

```bash
npx tsx src/cli.ts --from-points examples/portrait-points.json --preset bead --html examples/portrait-interactive.html
```

已有 Point JSON 时直接渲染：

```bash
npx tsx src/cli.ts --from-points points.json --preset bead --out output.svg
```

## 1. AI 只负责 Semantic JSON

读图后输出符合 [schema/semantic.schema.json](schema/semantic.schema.json) 的 JSON。`version` 可以是 `1.0`（扁平 regions）或 `2.0`（`scene` + 嵌套 `children`）。生成前会把树压平；有图时仍然只做密度 overlay。

嵌套例子：[examples/semantic-v2/](examples/semantic-v2/)。

有参考图时：Semantic 只负责密度（眼睛、嘴唇、文字更高），**颜色以图像采样为准**。`--layout scatter` 才读 regions；`--layout bead` 忽略 regions（可用 `background.fill`）。`composition` 在有图时被忽略。

没有参考图时：palette、density、bbox、composition 全部生效。

目标：有参考图时描述「哪里更密」；无参考图时还要描述颜色。

分析清单：

1. `subject`：类型、一句话描述、主体 bbox
2. `composition`：视觉中心与整体缩放（**仅无图路径**；有 `--image` 时忽略并警告）
3. `regions`：把主体拆成 6–20 个区域（先 mass，后 detail）。v2 可用 `children` 嵌套，生成前会 flatten
4. 每个 region：`bbox`、`type`、`density`、`importance`、`palette`、`depth`。v2 子区域可省略 palette，继承父级或 `scene.palette`
5. 眼睛 / 脸 / logo / 文字：`type=detail`，`importance` 接近 1
6. 背景低密度，或只给 `background.fill`

bbox 一律为归一化 `[x, y, width, height]`，原点左上，范围 0–1。

palette 只取画面里真实出现的 2–4 个 hex，不要编造渐变色。

### Semantic 最小例子

```json
{
  "version": "1.0",
  "canvas": { "aspect_ratio": 1 },
  "subject": {
    "type": "animal",
    "description": "small orange cat",
    "bbox": [0.18, 0.12, 0.64, 0.76]
  },
  "composition": { "center": [0.5, 0.5], "scale": 0.9 },
  "background": { "fill": "#F4EFE6", "palette": ["#EDE6D9"], "density": 0.05 },
  "regions": [
    {
      "id": "body",
      "type": "mass",
      "bbox": [0.2, 0.28, 0.58, 0.48],
      "density": 0.82,
      "importance": 0.8,
      "palette": ["#D88A3D", "#F2B66D"],
      "depth": 0.55
    },
    {
      "id": "eyes",
      "type": "detail",
      "bbox": [0.42, 0.32, 0.12, 0.08],
      "density": 1,
      "importance": 1,
      "palette": ["#171717"],
      "depth": 0.92
    }
  ]
}
```

字段要点：

| 字段 | 含义 |
| --- | --- |
| `regions[].type` | `mass` 体块 / `detail` 细节 / `edge` 轮廓 / `background` 背景 |
| `density` | 0–1，控制该区域点数量 |
| `importance` | 0–1，重要区域采样更密、抖动更小 |
| `palette` | 该区域所有点的颜色必须来自这里 |
| `depth` | 0 远，1 近 |
| `shape` | 采样蒙版 `ellipse`（默认）或 `rect` |

完整字段见 schema。参考 [examples/semantic.json](examples/semantic.json)。

## 2. Point JSON 由代码生成

调用 `generatePoints(semantic, { seed, width, height })`。

默认 `densityMode: "uniform"`，保持当前网格采样。语义驱动采样在底图铺满的前提下，给脸、五官、边缘等特殊区域**额外加点**，不从背景抽点：

```ts
generatePoints(semantic, {
  seed: 42,
  totalPoints: 10000,
  densityMode: "semantic",
  preserveEdges: true,
});
```

脸 `importance = 1.0` 会更密、更具体；背景 `importance = 0.2` 仍保留覆盖。输出仍是 Visual Point IR。

不要手写、不要让模型输出几千个 point。

Point 坐标是归一化的：

```text
x = 0.5, y = 0.5  → 画布中心
```

画布像素尺寸只存在 `canvas.width/height`，不进入点坐标。同一份 Point JSON 可以渲染成 400 / 800 / 1920。

字段：必填 `id x y color size opacity style`；可选 `layer semantic region importance metadata`。`style` 是渲染无关外观（shape / rotation / depth），SVG、Canvas、Particle renderer 都读它。`semantic` 是视觉对象，`region` 是空间区域，`importance` 给后续采样密度用。Renderer 不直接生成点，只消费 Visual IR。Schema：[schema/visual-ir.schema.json](schema/visual-ir.schema.json)。示例：[examples/visual-ir.json](examples/visual-ir.json)。

新生成的文档带可选文档级 `meta`（`layout` / `colorSource` / `generator`）。region / scatter 路径会给点写上 `region` / `layer` / `semantic` / `importance`；bead 网格可以没有这些字段。旧 Point JSON（顶层 `depth/shape/rotation/weight`）在 `--from-points` 时会被 lift 成 Visual IR 再渲染。Bead 网格会记录 `seed`，但几何不消费它。`--from-points` 未写 `--preset` 且 `meta.layout` 为 `bead` 时，默认用 bead 外观。

随机必须带 `seed`。相同 Semantic + 相同 seed → 相同 Point JSON。

## 3. SVG 由 Renderer 生成

Renderer 只读 VisualScene，不生成 Point。接口是 `render(scene): Output`。当前实现是 SVG Renderer；Canvas / Particle 已留位。

```ts
import { createSvgRenderer, render } from "./src/index.ts";

const svg = render(points, {
  width: 800,
  height: 800,
  preset: "bead",
  background: "transparent",
  pointSize: 1,
  animation: false,
  style: "bead",
});

const output = createSvgRenderer().render(points, { style: "bead" });
// output.kind === "svg", output.content is the SVG string
```

也可注入 preset，不必读盘：`render(points, { preset: "custom", presets: { custom } })`。风格轴 `material` / `shape` / `lighting` 可组合，不必再加新的 named preset。`--preset bead|dot|default` 仍是快捷方式，画面不变。详见 [docs/render-system.md](docs/render-system.md)。

每个点包在 `<g class="bead" data-point="1" data-cx data-cy>`。透镜 HTML 认 `data-point`，`class="bead"` 暂时保留。

Preset 只改渲染参数，不改 Point 数据：

| Preset | 效果 |
| --- | --- |
| `default` | 普通点阵，轻微阴影和高光 |
| `bead` | 拼豆外观：圆角方珠、软阴影和高光。网格与色板吸附由 `--layout bead` 写入 Point JSON |
| `dot` | 纯圆点，几乎无阴影，平涂 |

深度会克制地影响 size / opacity / shadow / highlight / 绘制顺序。不要把每个点做成复杂 3D。

## 4. 可调参数

改 Semantic（推荐）：

| 模式 | 生效字段 | 忽略 |
| --- | --- | --- |
| 无 `--image` | bbox / palette / density / importance / composition | — |
| `--image` + `--layout scatter` | bbox / type / importance / density（detail/edge 加点） | palette、composition |
| `--image` + `--layout bead` | `background.fill` | regions、palette、composition |

改生成：

- `--layout scatter|bead` 采样布局（与 `--preset` 独立）
- `--seed` 可复现随机
- `--width` `--height` 只影响默认画布像素，不改构图

改渲染：

- `--preset default|bead|dot`
- `--background` 覆盖画布底色

## 5. 不要做

- 不要直接生成 SVG / path / circle 列表
- 不要把 Point JSON 塞进 prompt
- 不要接入具体商业 Vision API 或绑定某个 LLM
- 不要做 Web UI、上传页、动画、物理粒子、Three.js
- 不要给每个点随机造色；无参考图时颜色必须来自 region palette，有参考图时颜色必须来自像素
- 有参考图时不要省略 `--image`
- 不要把 bbox 写成像素坐标
- 不要把 `--viewer` / `--inspect` 做成用户产品或编辑器

## 开发者工具

不是主工作流。用来查 Point JSON，不要拿来给终端用户。

```bash
npx tsx src/cli.ts --inspect points.json
npx tsx src/cli.ts --validate semantic.json
npx tsx src/cli.ts --validate points.json
npx tsx src/cli.ts --from-points points.json --preset dot --viewer out/debug.html
```

`--html` 仍是透镜页。`--viewer` 是 debug：缩放、拖拽、显隐 layer、高亮 region。

## 6. 验收

完成后应得到：由大量点组成、能看出原图主体轮廓和主要颜色关系的 SVG。

检查：

1. 同一 seed 结果一致
2. 改 density，点数量变化（无图路径；scatter 的 detail/edge overlay 也会变）
3. 改 palette，颜色变化（**仅无图路径**）
4. 改 canvas 尺寸，构图不变（归一化坐标不变）
5. SVG 可直接用浏览器打开
6. Renderer 无 React、无浏览器 DOM 依赖
7. Point JSON 可单独保存并再次渲染
