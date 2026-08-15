# img2points 架构分析

> 只读分析，不改业务代码。
> 仓库根：**`D:\IProjects\AiProjects\skills\Img2Points`**（git remote：`endlessYoung/img2points`，`main` @ `d79811c`）
> 对照计划：[`docs/plan.md`](plan.md)（由本分析与 `SKILL.md` 整合）。
> 日期：2026-08-15

---

## 0. 仓库位置

本 Skill 的维护目录是：

```text
D:\IProjects\AiProjects\skills\Img2Points
```

不是 `D:\IProjects\AiProjects\Img2Points`。后者不是本仓库的 git root；分析与后续文档以 `skills\Img2Points` 为准。

本地比 GitHub 多出的内容（未作为产品面发布）：

| 路径 | 性质 |
| --- | --- |
| `out/` | 本地试跑产物（wallhaven 等 SVG/PNG/Point JSON），`.gitignore` **未忽略** |
| `docs/architecture/*.json` 等访谈/IR/布局草稿 | 生成架构图的工作文件，已在 `.gitignore` |
| `docs/architecture/pipeline.png` + `img2points-pipeline.html` | 对外架构图，应保留 |

---

## 1. 一句话结论

项目对外宣传的是 **Semantic → Points → SVG** 的 Skill 管线；真正能还原照片的路径是 **像素采样 → Points → SVG**。Semantic JSON 在有 `--image` 时只做密度加权，不再是颜色与轮廓的来源。这是当前架构的主张力，也是后续演进必须先拆清的边界。

---

## 2. 当前架构图

### 2.1 模块地图

```text
D:\IProjects\AiProjects\skills\Img2Points\
├── SKILL.md                 Agent 工作流（写 Semantic，禁止直接出 SVG）
├── schema/
│   ├── semantic.schema.json LLM 中间表示
│   └── points.schema.json   Renderer 输入
├── src/
│   ├── cli.ts               编排入口（实际 pipeline orchestrator）
│   ├── index.ts             库导出
│   ├── types.ts             全部类型
│   ├── point-generator.ts   生成器（区域采样 + 图像采样 + 拼豆网格）
│   ├── sampling.ts          种子 RNG + jittered grid / ellipse
│   ├── geometry.ts          bbox / clamp / composition
│   ├── palette.ts           调色板选取 / 拼豆色板吸附
│   ├── image.ts             PNG/JPEG 解码、双线性采样、边缘、单元格均值
│   ├── svg-renderer.ts      Point JSON → SVG 字符串
│   ├── svg-to-png.ts        SVG → PNG（resvg）
│   └── interactive.ts       SVG → 透镜 HTML
├── docs/
│   ├── architecture-analysis.md  本文件
│   └── architecture/             对外架构图 + 本地生成草稿
├── presets/                 default | bead | dot + bead-palette.json
├── examples/
├── out/                     本地试跑（未 ignore）
└── tests/                   区域生成 / 渲染 / 合成 raster 采样
```

### 2.2 设计意图 vs 运行时

```mermaid
flowchart TB
  subgraph intended [设计意图]
    I1[Input Image] --> V[Vision / Agent]
    V --> S1[Semantic JSON]
    S1 --> G1[Point Generator]
    G1 --> P1[Point JSON]
    P1 --> R1[SVG Renderer]
    R1 --> O1[SVG]
  end

  subgraph actual [当前运行时]
    IMG[PNG / JPEG] --> CLI[cli.ts]
    SEM[Semantic JSON 可选] --> CLI
    PTSIN[已有 Point JSON] --> CLI
    SVGIN[已有 SVG] --> PNG1[svg-to-png]
    CLI --> GEN[generatePoints]
    IMG --> GEN
    SEM --> GEN
    GEN --> P2[PointDocument]
    P2 --> REN[render]
    REN --> SVG[SVG string]
    SVG --> PNG2[PNG]
    SVG --> HTML[interactive HTML]
  end
```

设计文档（`SKILL.md` / schema 描述）仍假设 **颜色来自 region palette**。运行时在 `--image` 下 **颜色来自像素**，Semantic 的 `palette` 被忽略。

### 2.3 对照 SKILL 计划

`SKILL.md` 是当前唯一非空的产品计划。下面把计划条款映射到代码，标出 **已兑现 / 部分兑现 / 已偏离**。

| SKILL 计划 | 代码现状 | 状态 |
| --- | --- | --- |
| LLM 只写 Semantic，禁止直接出 SVG / 逐点 | CLI + generator + renderer 是确定性代码；Agent 约定在 SKILL | 已兑现 |
| 有参考图必须 `--image`，颜色与轮廓来自像素 | `generateFromImage` 用 `sampleHex` / `averageCellHex` | 已兑现 |
| 无参考图时颜色必须来自 region palette | `generateFromRegions` + `pickColor` | 已兑现 |
| **Preset 只改渲染，不改 Point 数据** | `--preset bead` 默认 `layout=bead`；生成器写入 `rounded-square` 并吸附色板 | **已偏离** |
| 改 density → 点数变化 | 仅无图路径有测试；图像 bead **忽略** density | 部分兑现 |
| 改 palette → 颜色变化 | 仅无图路径；有 `--image` 时 palette 无效 | 部分兑现 |
| 改 canvas 尺寸，归一化构图不变 | 区域路径成立；图像路径宽高比跟照片走 | 部分兑现 |
| Point JSON 可单独保存再渲染 | `--from-points` 可用，但不带 layout/meta | 已兑现 |
| Renderer 无 React / 无浏览器 DOM | `svg-renderer.ts` 纯字符串 | 已兑现 |
| 不要 Web UI / 上传页 | 无；HTML 透镜是静态导出 | 已兑现 |
| 不要动画 / 物理粒子 / Three.js | 透镜页有 `requestAnimationFrame` 局部放大 | 擦边 |
| 不要绑定某个 LLM / 商业 Vision API | 未绑定 | 已兑现 |
| Semantic 是主输入 | 有图时 Semantic 可缺省，`defaultSemantic` 是占位 | **已偏离** |
| 验收：能看出原图主体轮廓和主要颜色 | 依赖 `--image` + `dot`/`bead`，不是 Semantic bbox | 已兑现（路径与计划不同） |

计划里「改 Semantic 的 palette/density」仍被写成推荐调参方式，但照片主路径上这两项基本不起作用。后续重构应先改 SKILL 叙事，或把图像路径的 overlay 做实。

---

## 3. 完整 Pipeline

名义上：

```text
Input → Semantic → Point Generation → Renderer → Output
```

实际是 **三条互不对称的入口**，在 `cli.ts` 汇合：

### 3.1 路径 A：仅 Semantic（抽象色块）

```text
semantic.json
    → generateFromRegions()
        bbox 内 jittered grid / ellipse / edge
        颜色 = pickColor(region.palette)
    → PointDocument
    → render(preset)
    → SVG / PNG / HTML
```

对应 `examples/semantic.json` → 猫拼豆。轮廓来自人工 bbox，不是照片。

### 3.2 路径 B：图像采样（还原原图的主路径）

```text
--image photo.png  [+ 可选 semantic.json]
    → loadRaster()
    → 若无 semantic：defaultSemantic(aspect)  （全画布一块 mass）
    → generateFromImage()
        layout=scatter：覆盖网格 + 双线性取色 + 边缘加密
        layout=bead：规则网格 + 单元格均色 + snapToPalette(bead-palette)
    → PointDocument
    → render(preset)
```

CLI 隐含耦合：

```ts
layout: options.layout ?? (options.preset === "bead" ? "bead" : "scatter")
```

`--preset bead` 会改 **生成布局**，不只改渲染。这与「Preset 只控制 Renderer」的原始原则冲突。

### 3.3 路径 C：已有产物再处理

| 入口 | 行为 |
| --- | --- |
| `--from-points` | 跳过生成，只 render |
| `--from-svg` | 跳过生成与 render，只转 PNG |

`--from-svg` 不是管线阶段，是独立工具路径。

### 3.4 阶段职责（应有 vs 实有）

| 阶段 | 应有职责 | 当前实现 |
| --- | --- | --- |
| Input | 统一输入对象（图 / Semantic / Points） | CLI 散落 flags |
| Semantic | 告诉生成器「哪里密、什么色」 | 有图时几乎只影响密度；无图时才管颜色 |
| Point Generation | 把语义或像素变成归一化点 | 一个函数里三条算法 |
| Renderer | 点 → 矢量外观 | SVG 字符串 + 读盘 preset |
| Output | 格式适配 | PNG / HTML 挂在 CLI 末尾 |

没有独立的 Pipeline / Orchestrator 类型。`cli.ts` 就是编排器。

---

## 4. SemanticDocument 的职责

### 4.1 结构

```text
SemanticDocument
├── version: "1.0"
├── canvas.aspect_ratio
├── subject { type, description, bbox }
├── composition? { center, scale }
├── background? { fill, palette, density }
└── regions[] { id, type, bbox, density, importance, palette, depth?, detail_level?, shape? }
```

`type`：`mass | detail | edge | background`。  
`shape` 是 **采样蒙版**（ellipse/rect），不是点的几何形状。

### 4.2 设计职责（给 LLM）

用低 token 描述「点应该出现在哪、什么颜色、多密」，禁止输出逐点列表。

- `density` / `importance` / `detail_level` → 点数与抖动
- `palette` → 区域点色
- `bbox` + `shape` → 采样域
- `composition` → 生成后整体缩放
- `background.fill` → 画布底色（进入 PointDocument.canvas.background）

### 4.3 运行时职责（分路径）

| 字段 | 无 `--image` | 有 `--image` scatter | 有 `--image` bead |
| --- | --- | --- | --- |
| `regions[].palette` | 点色来源 | **忽略**（像素色） | **忽略**（吸附拼豆色板） |
| `regions[].density` | 控制点数 | 不直接控总数；`importance`/`type` 影响加点 | **完全忽略** |
| `regions[].bbox` | 采样范围 | `hitRegion` 命中后加密、改 size | 忽略 |
| `composition` | 应用 | scatter **未应用** | 忽略 |
| `background.fill` | 画布底 | 缺省则 `cornerFill(image)` | 缺省 `#1A1A1E` |
| `subject.bbox` | 背景点避让 | 未使用 | 未使用 |
| `canvas.aspect_ratio` | 推 height | **被图像宽高比覆盖** | 同左 |

`defaultSemantic()` 在「只有图、没有 JSON」时塞一个全画布 `mass`，palette 为 `#888888`，对图像路径无颜色意义。

### 4.4 判断

Semantic 现在是 **双面接口**：

1. 无图：它是生成器的全部输入（构图 + 颜色 + 密度）。
2. 有图：它退化成可选的 **密度/重要性 overlay**；schema 仍强制 `palette`，造成文档与行为不一致。

后续要么把 Semantic 收窄为「DensityMap」，要么把图像路径提升为并列的 `ImageGenerateRequest`，不要继续假装 palette 在两条路上语义相同。

---

## 5. Point 数据结构

### 5.1 字段

`PointDocument`：

| 字段 | 含义 |
| --- | --- |
| `version` | 固定 `"1.0"` |
| `canvas.width/height` | 默认像素画布；构图仍用归一化坐标 |
| `canvas.background` | 底色 |
| `seed` | 记录生成种子 |
| `points[]` | 点列表 |

`Point`：

| 字段 | 范围 / 类型 | 语义 |
| --- | --- | --- |
| `x`, `y` | 0–1 | 归一化坐标，原点左上 |
| `size` | 相对 `min(w,h)` 的直径 | 渲染时再乘画布 |
| `color` | `#RRGGBB` | 最终填色 |
| `opacity` | 0–1 | 生成器写入；渲染器可再按 depth 微调 |
| `depth` | 0 远 / 1 近 | 排序、尺寸、阴影、高光 |
| `rotation` | 度 | 非 circle 时旋转 |
| `shape` | circle / square / rounded-square | 可被 preset `shapeOverride` 覆盖 |
| `highlight?` `shadow?` | boolean | `false` 可关掉 preset 效果 |

Schema 要求八点必填；`highlight`/`shadow` 可选。运行时 **没有** 用 schema 做校验，只靠 TypeScript + `JSON.parse`。

### 5.2 生命周期

```text
生成（内存 PointDocument）
    ├─ 可选序列化 → *.json（--points）
    ├─ render() → SVG 字符串
    │     ├─ 写文件 / stdout
    │     ├─ svgToPng()
    │     └─ makeInteractiveHtml()  （读 SVG DOM，不再读 Point JSON）
    └─ --from-points 反序列化后再走 render
```

交互页 **不消费 Point JSON**，只消费渲染后的 `<g class="bead" data-cx data-cy>`。Point → 交互 的契约藏在 SVG 标记里。

### 5.3 生成方式

三种算法都在 `generatePoints()`：

1. **`generateFromRegions`**  
   `regionCount` ≈ `4000 * area * density * importance * detail`。  
   采样：mass/detail 用 ellipse 或 rect fill；edge 用 ellipse 边界。  
   颜色：`pickColor(palette, rng)`。  
   应用 `composition.scale/center`。

2. **`generateFromImage` + scatter**  
   目标约 11000 点的覆盖网格，单元格内抖动。  
   颜色：`sampleHex` 双线性。  
   `edgeAt`（Sobel 亮度）缩小点并提高加点概率。  
   `hitRegion` 命中 `detail`/`edge` 时再加密。  
   **不用** region palette，**不用** composition。

3. **`generateBeadGrid`**  
   目标约 6400，规则行列。  
   颜色：`averageCellHex` → `snapToPalette(BEAD_PALETTE)`。  
   `shape` 直接写成 `rounded-square`。  
   **忽略** Semantic regions 与 seed 的空间随机（网格与 seed 无关，seed 只被写进 JSON）。

### 5.4 被谁消费

| 消费者 | 用法 |
| --- | --- |
| `svg-renderer.render` | 按 depth 排序；映射到像素；preset 改外观 |
| `cli` | 写出 JSON；再交给 render |
| `interactive` | 间接，通过 SVG 上的 `g.bead` |
| 测试 | 区域路径 7 个；图像路径 3 个（合成 raster） |

**没有** 模块读取 `region id`、布局类型、色板索引——这些信息生成后即丢弃。

### 5.5 结构不足

相对后续演进，Point 缺少：

- `layout` / `source`（palette | pixel | snapped-palette）
- `regionId`
- `cell`（拼豆行列）
- `paletteIndex`（拼豆图纸）
- 文档级 `generator` 元数据（preset/layout/image 路径哈希）

`seed` 在 bead 网格上是名义字段。`rotation` 在图像路径恒为 0。`shape` 与 preset override 双重来源。

---

## 6. Renderer 设计

### 6.1 API

```ts
render(points: PointDocument, options?: {
  width?: number;
  height?: number;
  preset?: "default" | "bead" | "dot";
  background?: string;
}): string  // SVG
```

纯函数意图：同一 Point JSON + 同一 options → 同一 SVG。测试覆盖了这一点。

实现上 **模块加载时读盘**：

```ts
const PRESETS = { default: loadPreset("default"), ... }
```

preset 不能注入，测试不能用内存 fixture 替换，打包路径依赖 `../presets`。

### 6.2 Preset（外观，不是布局）

| Preset | shapeOverride | 阴影 | 高光 | 观感 |
| --- | --- | --- | --- | --- |
| `default` | null | 轻 | 轻 | 普通点阵 |
| `bead` | rounded-square | 强 | 强 | 拼豆 |
| `dot` | circle | 极弱 | 关 | 平涂圆点 |

Preset JSON 旋钮：`shapeOverride`、`cornerRadius`、`shadow`、`highlight`、`depth` 对 size/opacity/shadow/highlight 的调制。

**没有** 独立的 style 对象。新风格若超出这些旋钮（例如描边、纹理、材质），只能改 `svg-renderer.ts`。

### 6.3 Style 行为

- 按 `depth` 升序绘制（远→近）。
- `size` → 像素半径：`(depthSize * min(w,h)) / 2`。
- 阴影：全局一个 `feDropShadow`（不按点变 dx/blur）。
- 高光：额外白色/浅色小圆。
- 每个点包在 `<g class="bead" data-cx data-cy>`，即使 preset 是 dot。  
  这是为透镜 HTML 预留的 DOM 契约，渲染器因此依赖一个输出适配器。

### 6.4 Output format

| 格式 | 模块 | 输入 |
| --- | --- | --- |
| SVG | `svg-renderer` | PointDocument |
| PNG | `svg-to-png`（resvg） | SVG 字符串 |
| HTML | `interactive` | SVG 字符串（会剥掉 filter） |

没有 Canvas / PDF / 直接栅格点阵后端。PNG 必须先 SVG。6400+ 个 DOM 节点的 SVG 对浏览器和 resvg 都偏重。

### 6.5 可扩展性

**容易：** 加一个同类 preset JSON（仍是圆/方/圆角 + 阴影高光）。

**困难：**

- 新几何（六边形、十字绣针脚）
- 布局与外观分离（现在 bead 布局已在生成器写死 shape）
- 第二种渲染后端
- 不读文件系统的 preset
- 交互不依赖 `g.bead` 类名

---

## 7. 模块职责

```mermaid
flowchart LR
  CLI[cli.ts 编排]
  GEN[point-generator]
  SAM[sampling + geometry]
  PAL[palette]
  IMG[image]
  REN[svg-renderer]
  PNG[svg-to-png]
  HTML[interactive]

  CLI --> GEN
  CLI --> REN
  CLI --> PNG
  CLI --> HTML
  GEN --> SAM
  GEN --> PAL
  GEN --> IMG
  REN --> PRE[presets/*.json]
  GEN --> PAL2[bead-palette.json]
```

| 模块 | 职责 | 越界 |
| --- | --- | --- |
| `cli.ts` | 参数、I/O、串起各阶段 | preset→layout 策略；无校验 |
| `point-generator.ts` | 三种生成算法 | 读图、吸附色板、默认 Semantic、布局策略 |
| `image.ts` | 解码与采样 | 干净 |
| `sampling.ts` | RNG 与空间采样 | 干净 |
| `geometry.ts` | 几何工具 | 干净 |
| `palette.ts` | 颜色工具 + 读 bead-palette | 文件 I/O 绑在库函数 `loadBeadPalette` |
| `svg-renderer.ts` | 点→SVG | 启动读盘；为 HTML 写 `g.bead` |
| `svg-to-png.ts` | SVG→PNG | 干净 |
| `interactive.ts` | 透镜页 | 与 renderer 标记耦合；内嵌大段 JS 字符串 |
| `types.ts` | 全局类型 | GenerateOptions 已混入 raster buffer |

---

## 8. 技术债务

### 8.1 架构耦合

1. **Preset 泄漏进 Generator**  
   CLI：`preset === "bead"` ⇒ `layout: "bead"`。生成器再写入 `shape: "rounded-square"` 并吸附色板。渲染 preset 再 `shapeOverride`。布局、色板、外观三件事缠在一处。

2. **一条 `generatePoints` 承载三种产品语义**  
   抽象色块、照片点阵、拼豆网格。共享出口类型，分支是 `if (raster)` / `if (layout === "bead")`。

3. **Renderer ↔ Interactive**  
   类名 `bead`、`data-cx`/`data-cy` 成为隐式 API。改 SVG 结构会 silently 弄坏透镜。

4. **无运行时 Schema 校验**  
   错误 Semantic / Point JSON 会在采样中途才爆，或生成脏数据。

5. **文件系统绑定**  
   preset 与 bead-palette 在 import 时读取。作为库引用时 cwd/bundler 脆弱。

### 8.2 数据结构不足

1. Semantic 的 `palette` 在图像路径是死字段，schema 却 required。  
2. Point 无法追溯来源（像素 / 调色板 / 吸附）。  
3. PointDocument 不记录 `layout`、所用 preset、源图。`--from-points` 再渲染时无法知道这份 JSON 是 bead 网格还是 scatter。  
4. bead 的 `seed` 不参与几何。  
5. 图像 scatter **不应用** `composition`，与无图路径行为分裂。

### 8.3 可扩展性

1. 新输出格式只能继续挂在 `cli.ts` 尾部。  
2. 新采样策略必须改 `point-generator.ts`。  
3. 没有 `Layout` 与 `Style` 的类型边界。  
4. `index.ts` 导出面小，但内部已是「小单体」。  
5. 交互逻辑无法单测（字符串模板 + 浏览器 DOM）。

### 8.4 测试缺失

现有：区域生成 7；渲染若干确定性断言；合成 32×32 raster 的 scatter/bead 3。合计约 17。

缺口：

| 缺口 | 风险 |
| --- | --- |
| CLI 参数矩阵（preset↔layout） | 回归时布局被静默改掉 |
| 真实 PNG/JPEG `loadRaster` | 示例图曾是 JPEG 扩展名 `.png` |
| Semantic + `--image` 密度是否真加密 | overlay 是否生效无人证 |
| `composition` 在图像路径 | 行为未定义 |
| schema 校验 / 非法 JSON | 入口脆弱 |
| `svgToPng` / `--from-svg` | 导出链无测试 |
| `makeInteractiveHtml` | 透镜契约无测试 |
| `--from-points` 换 preset | 文档承诺未锁 |
| 大点数性能 | 6400–11000 点无基准 |

### 8.5 其它

- `package.json` description 仍写「LLM writes Semantic JSON」，与图像主路径不符。  
- `SKILL.md` 仍要求 Agent 写 palette，有 `--image` 时无效。  
- 生成器常量（11000 / 6400 / 4000）散落 magic number。  
- SVG 体积大（人像 SVG ~1.8MB），无压缩/复用 fill 的优化。  
- 工作副本 `out/` 未写入 `.gitignore`，本地试跑文件容易误提交。  
- `docs/architecture/` 访谈草稿已 ignore，但目录仍在工作树中，需与对外 `pipeline.png` 区分。

---

## 9. 后续重构建议

按依赖顺序，不一次拆爆。

### 9.1 先画清边界（不改对外结果）

把概念拆成四个对象：

```text
Input
  image?: Raster
  semantic?: SemanticDocument   // 仅密度 / 构图 overlay

Layout              // scatter | bead | region  — 生成策略
GenerateOptions     // seed, targetPoints, paletteRef
PointDocument       // 稳定交换格式，增加 meta.layout / meta.source

Style / Preset      // 只影响 Renderer
Output              // svg | png | html
```

CLI 改为：`--layout` 默认独立；`--preset` 不再暗改 layout（可暂时兼容警告）。

### 9.2 拆 `point-generator.ts`

```text
generateRegionPoints(semantic, rng)
generateScatterPoints(raster, overlay?, rng)
generateBeadGrid(raster, palette)
```

`generatePoints` 只做路由。色板吸附留在 bead layout，不要进 SVG renderer。

### 9.3 收窄 Semantic

图像模式下文档写明：

- 生效：`regions` 的 bbox / type / importance / density（加点）
- 不生效：`palette`（除非显式 `--color-source palette`）

或引入 `DensityOverlay` 子集，避免 LLM 以为 palette 会画进照片。

### 9.4 PointDocument v1.1 元数据

```json
{
  "meta": {
    "layout": "bead",
    "colorSource": "snapped-palette",
    "generator": "img2points@1.x"
  }
}
```

不破坏现有 `points[]`。`--from-points` 可据此选择默认 preset。

### 9.5 Renderer 注入 Preset

`render(doc, { preset, presets?: Record<string, RendererPreset> })`  
交互标记改为稳定属性，如 `data-point`，而不是 CSS 类名 `bead`。

### 9.6 输出适配器

```text
renderSvg(doc, style) → string
exportPng(svg) → Buffer
exportHtml(svg) → string
```

CLI 只选适配器。后续若要「点阵直接栅格」可跳过 SVG，不必先改生成器。

### 9.7 测试补齐优先级

1. CLI：`--preset bead` 与 `--layout scatter` 组合锁定。  
2. 真实 fixture：`portrait-reference` 解码 + 左右色回归。  
3. Semantic overlay：detail 区域点数 > 同等面积 mass。  
4. HTML：输出包含 `data-cx` 且剥离 filter。  
5. Schema：用最小非法文档断言（即使只是手写 guard）。

### 9.8 演进方向（产品）

短期保持 Skill + CLI，不要 Web 编辑器。工作目录固定为 `skills/Img2Points`。

中期更有价值的是：

1. **Layout / Style 分离** — 同一份 scatter 点可出 dot 或 default；bead 网格仍绑定有限色板。  
2. **Semantic 作为可选密度图** — 与像素采样共存，而不是第二条「假装是主路径」的故事。  
3. **Point JSON 作为唯一稳定资产** — 生成贵、渲染便宜；交互/PNG 都是 adapter。  
4. **拼豆图纸** — 若要可拼，需要 `cell + paletteIndex`，现有 Point 不够。

---

## 10. 建议中的目标架构

```text
                    ┌─────────────┐
         Image ────►│   Input     │◄── Semantic?（密度 overlay）
                    └──────┬──────┘
                           ▼
                    ┌─────────────┐
                    │  Layout     │  region | scatter | bead
                    │  Generator  │
                    └──────┬──────┘
                           ▼
                    ┌─────────────┐
                    │ Point JSON  │  归一化 · 带 meta · 可落盘
                    └──────┬──────┘
                           ▼
                    ┌─────────────┐
                    │  Style      │  default | bead | dot | …
                    │  Renderer   │
                    └──────┬──────┘
                           ▼
              ┌────────────┼────────────┐
              ▼            ▼            ▼
            SVG          PNG          HTML
```

与现状的关键差：Layout 不再伪装成 Preset；Semantic 不再伪装成像素颜色来源；Point JSON 带足够元数据，渲染与交互不再靠 SVG 类名偷渡契约。

---

## 11. 模块依赖一览（当前）

```text
cli
 ├─ image.loadRaster
 ├─ point-generator.generatePoints / defaultSemantic
 ├─ svg-renderer.render
 ├─ svg-to-png.svgToPng
 └─ interactive.makeInteractiveHtml

point-generator
 ├─ geometry
 ├─ sampling
 ├─ palette（含 bead-palette 读盘）
 └─ image

svg-renderer
 ├─ geometry
 └─ presets/*.json（读盘）
```

底层 `geometry` / `sampling` / `image` 相对干净，适合作为重构时的稳定内核。

---

## 12. 分析范围说明

本文以 **`D:\IProjects\AiProjects\skills\Img2Points`** 的 `main` 源码为准（与 GitHub `endlessYoung/img2points` 同步至 `d79811c`）。

- 实现：`src/*.ts`、`schema/*.json`、`presets/*.json`、`tests/*.ts`
- 产品计划：[`docs/plan.md`](plan.md)
- 未改任何业务代码
