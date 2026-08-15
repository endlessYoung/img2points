# Renderer System

Phase 4：视觉不再靠无限增加 named preset。Point JSON 进 Renderer Engine，风格由可组合的轴决定。`default` / `dot` / `bead` 仍是快捷方式，画面保持兼容。

```text
Point Representation
        ↓
Renderer Engine（registry，默认 svg）
        ↓
Visual Style（material × shape × lighting）
```

## Renderer 接口

```ts
interface Renderer {
  id: string;
  render(points: PointDocument, options?: RenderOptions): string;
}
```

`registerRenderer` / `getRenderer` 留给未来插件。本仓库只注册 `svg`。

## Style 轴

| 轴 | 取值 | 管什么 |
| --- | --- | --- |
| `material` | `bead` / `ink` / `pixel` | 圆角、默认形状 |
| `shape` | `auto` / `circle` / `square` / `rounded-square` | 点轮廓；`auto` 跟 material 或 Point.shape |
| `lighting` | `flat` / `soft` / `3d` | 阴影和高光 |
| `composition` | `grid` / `scatter` | 只记录风格身份。点已经在 Point JSON 里，SVG 引擎不重排 |

`composition` 属于生成布局，不是渲染器的事。写在 style 里是为了让 recipe 完整，改它不会改变 SVG。

## 兼容 recipe

CLI `--preset` 仍是 `default|bead|dot`：

| Preset | material | shape | lighting | composition |
| --- | --- | --- | --- | --- |
| `bead` | bead | rounded-square | 3d | grid |
| `dot` | pixel | circle | soft | scatter |
| `default` | ink | auto | soft | scatter |

这三组编译出的阴影 / 高光 / 深度数字与 `presets/*.json` 一致，所以旧命令画面不变。

也可以直接传轴，不必再发明第四个 preset 名：

```ts
render(points, { material: "bead", lighting: "flat" });
```

注入整份 `RendererPreset` 的路径仍有效：`render(points, { preset: "custom", presets: { custom } })`。

## 下一步（还没做）

- 不要继续加 `presets/foo.json` 来表达新风格；先组合轴
- 新后端（PNG 直出、Canvas）用 `registerRenderer`，不要复制 SVG 引擎
- Developer inspect / viewer 是 Phase 5
