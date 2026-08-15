# Sampling Field

Phase 3 第一版：把「哪里该更密」从 Point Generator 里拆出来。生成器只问场，不问 Semantic 怎么算出来的。

```text
Semantic
    ↓
SamplingField
    ↓
Point Generator
```

## 接口

```ts
interface SamplingField {
  getDensity(x: number, y: number): number;
  getImportance(x: number, y: number): number;
}
```

坐标是归一化画布空间，原点左上，范围 0–1。返回值也是 0–1。

| 方法 | 生成器怎么用 |
| --- | --- |
| `getDensity` | scatter 额外加点的机会 |
| `getImportance` | scatter 额外加点，以及 detail 区点更小 |

生成器**不**实现 hit-test、嵌套覆盖、region type 分支。这些都在默认场里。

## 本版做了什么

只实现两个场：

1. Density Field
2. Importance Field

没做 Edge / Size / Depth Field。图像边缘仍由 `edgeAt(image, x, y)` 提供，那是像素信号，不是 Semantic 场。

默认实现 `createSemanticSamplingField(semantic)`：

- 先 flatten 嵌套 regions（子区域后写入，后命中者赢）
- 命中 `detail` 或 `edge`：返回该区域的 `density` / `importance`
- 命中 `mass` / `background`，或未命中：返回 `0` / `0`

这保持现有 scatter 行为：只有 detail/edge overlay 会加密；默认整图 mass（只传 `--image`）画面不变。bead 网格仍不读场。

无图的 region 路径仍按区域采样，不走 Field。那条路径本来就按 Semantic 逐区生成。

## 可替换

`generatePoints(..., { field })` 可注入任意 `SamplingField`。同一张图、不同场，点分布应明显不同。后续算法（距离场、高斯、重要性图）实现同一接口即可，不必改生成器公式。

## 下一步（还没做）

- Edge Field：把边缘增强从像素算子收进场
- Size Field / Depth Field：点大小和层次不再散落在生成器里
- 不要一次上泊松盘或自适应网格；先换场，再换采样器
