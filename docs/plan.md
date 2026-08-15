# img2points 后续计划

> 仓库：`D:\IProjects\AiProjects\skills\Img2Points`
> 整合：`SKILL.md` 产品约束 + `docs/architecture-analysis.md` 结论
> 状态：P0–P5 已执行；P6 不排进本轮

**目标：** 把运行时真正走的路写清楚、拆开 Layout 与 Style，让 Semantic 回到「可选密度图」，Point JSON 成为唯一稳定资产。对外结果（照片 → bead/dot SVG）先保持兼容。

**不做：** Web UI、登录、商业 Vision API、让 LLM 出 SVG/逐点、Three.js / WebGL、物理粒子、动画产品化（透镜 HTML 维持现状，不扩张）。

---

## 1. 现状（分析摘要）

名义管线：

```text
Input → Semantic → Point Generation → Renderer → Output
```

实际主路径（还原照片）：

```text
Image → Pixel sample（scatter | bead grid）→ Point JSON → SVG / PNG / HTML
         Semantic? 只做密度加权，palette 无效
```

已偏离 SKILL 的两条：

1. **Preset 只改渲染** — `--preset bead` 会改生成布局，并写入 `shape`、吸附色板。
2. **Semantic 是主输入** — 有 `--image` 时 Semantic 可缺省；`defaultSemantic` 是占位。

SKILL 里仍成立的：像素颜色、无图走 palette、确定性 seed、不绑 LLM、Renderer 无 React。

---

## 2. 目标架构

```text
Image ──► Input ◄── Semantic?（密度 overlay，可选）
              │
              ▼
         Layout Generator     region | scatter | bead
              │
              ▼
         Point JSON           归一化 + meta.layout / colorSource
              │
              ▼
         Style Renderer       default | bead | dot
              │
      ┌───────┼───────┐
      ▼       ▼       ▼
     SVG     PNG     HTML
```

| 概念 | 职责 | 不负责 |
| --- | --- | --- |
| Layout | 点放哪、什么色、什么 shape 写入 JSON | 阴影/高光/滤镜 |
| Semantic | 无图：构图+颜色+密度；有图：bbox/importance/density overlay | 有图时的最终颜色 |
| Preset / Style | 只改 SVG 外观 | 改网格、改色板吸附 |
| Point JSON | 可落盘、可再渲染 | 交互实现细节 |
| Output adapter | svg / png / html | 重新采样 |

---

## 3. 阶段

按依赖顺序。每一阶段结束时 `npm test` 必须绿；默认 CLI 对照片的 bead/dot 观感不应肉眼回退。

### P0 — 仓库卫生（半天） ✅

- [x] `.gitignore` 加入 `out/`
- [x] 文档统一指向本目录，不再写 `D:\IProjects\AiProjects\Img2Points`
- [x] `package.json` description 改成与 README 一致（像素采样，而不是「LLM 写颜色」）
- [x] `SKILL.md` 加一句：有 `--image` 时 palette 不生效；密度 overlay 才生效

验收：误提交风险下降；Agent 不再被文档骗去写无用 palette。

### P1 — 解开 Preset 与 Layout（核心，1–2 天） ✅

CLI 今天：

```ts
layout: options.layout ?? (options.preset === "bead" ? "bead" : "scatter")
```

改为：

- `--layout` 显式优先
- 未指定 layout 时：**暂时保持旧默认**（bead preset → bead layout），但 stderr 打一次 deprecation
- 允许 `--preset bead --layout scatter`（外观是珠子，布局是散点）——用测试锁住

拆生成器（文件可仍叫 `point-generator.ts`，函数必须分开）：

```text
generateRegionPoints(semantic, options)
generateScatterPoints(raster, overlay?, options)
generateBeadGrid(raster, options)
generatePoints(...)  // 只路由
```

色板吸附只发生在 `generateBeadGrid`，不进 renderer。

验收测试（先写再改）：

1. `--preset bead --layout scatter` 与 `--preset bead`（默认 layout）点数/坐标不同
2. 同一 Point JSON + `--preset dot` vs `--preset bead`：坐标不变，SVG 外观变
3. 无图路径：改 density / palette 仍改变点数 / 颜色

### P2 — PointDocument meta（半天–1 天） ✅

在 `points.schema.json` / `types.ts` 增加可选：

```json
{
  "meta": {
    "layout": "bead | scatter | region",
    "colorSource": "palette | pixel | snapped-palette",
    "generator": "img2points@1.x"
  }
}
```

- `points[]` 字段不动（向后兼容）
- `--from-points` 可读 meta；没有 meta 时行为与现在相同
- bead 网格仍把 seed 写进文档；若几何不用 seed，在 meta 或注释里写明

验收：新生成的 JSON 带 meta；旧 `examples/portrait-points.json` 仍能渲染。

### P3 — Semantic 收窄（1 天） ✅

文档 + 代码行为对齐：

| 模式 | Semantic 生效字段 |
| --- | --- |
| 无 `--image` | 全部：bbox / palette / density / composition |
| 有 `--image` scatter | bbox / type / importance / density（加点）；**忽略 palette** |
| 有 `--image` bead | 目前忽略 regions；本阶段至少写进 SKILL。若做 overlay，另开任务 |

加测试：scatter + detail region 的点数 > 同等面积 mass（证明 overlay 真的生效）。  
`composition` 在图像路径：要么实现，要么 SKILL 写明「仅无图路径」。禁止再沉默忽略。

### P4 — Renderer / 输出解耦（1 天） ✅

- `render(doc, { preset, presets? })` 允许注入 preset，不再只能 import 时读盘
- SVG 标记改为稳定属性 `data-point` + `data-cx` / `data-cy`；`class="bead"` 可暂时保留以免弄坏透镜
- CLI 输出视为三个适配器：`renderSvg` / `exportPng` / `exportHtml`

验收：透镜 HTML 仍能放大；preset 注入的单测不碰磁盘。

### P5 — 测试补齐（与 P1–P4 穿插） ✅

优先级：

1. CLI layout × preset 矩阵
2. 真实 JPEG/PNG 解码（`portrait-reference` 实际是 JPEG）
3. Semantic overlay 加密
4. HTML 含 `data-cx` 且剥掉 filter
5. `--from-svg` / png 导出冒烟
6. 非法 JSON 至少有明确报错（可先手写 guard，不必上 AJV）

现有 17 个测试必须继续绿。

### P6 — 以后再说（不排进本轮）

- 拼豆图纸：`cell` + `paletteIndex`
- 直接栅格后端（跳过 SVG）
- SVG 体积压缩
- 透镜交互抽成可单测模块
- Web 编辑器

---

## 4. 文件影响（P1–P4）

| 文件 | 动作 |
| --- | --- |
| `src/cli.ts` | layout/preset 分离；deprecation |
| `src/point-generator.ts` | 拆三个生成函数 |
| `src/types.ts` | `PointDocument.meta`；Layout 与 Preset 类型分清 |
| `schema/points.schema.json` | 可选 meta |
| `src/svg-renderer.ts` | 可注入 preset；稳定 data 属性 |
| `src/interactive.ts` | 跟新标记（兼容旧 class） |
| `tests/*.ts` | 上表验收 |
| `SKILL.md` / `README.md` | 叙事与真实管线一致 |
| `.gitignore` | `out/` |

不碰：采样内核 `geometry.ts` / `sampling.ts` / `image.ts`（除非 P5 修 JPEG 扩展名探测，那是 `image.ts` 已有的 magic-bytes 逻辑，只补测试）。

---

## 5. 验收总表

- [x] `npm test` 全绿
- [x] `npx tsx src/cli.ts --image examples/portrait-reference.png --preset bead --seed 42 --width 800 --png ...` 仍是拼豆网格
- [x] 同上 `--preset dot` 仍是密点
- [x] `--layout` 可独立于 `--preset`
- [x] 新 Point JSON 含 `meta`
- [x] 旧 Point JSON 仍能 `--from-points`
- [x] SKILL / README 不再声称「有图时 palette 决定颜色」
- [x] 无 Web UI、无新依赖、不绑 LLM

---

## 6. 建议执行顺序

```text
P0 仓库卫生
 → P1 Layout/Preset 分离（带测试）
 → P2 meta
 → P3 Semantic 文档与 overlay 测试
 → P4 Renderer 注入 + 标记
 → P5 补洞
```

一次只做一个 P。P1 是唯一会动生成路径的阶段，也是主张力所在。
