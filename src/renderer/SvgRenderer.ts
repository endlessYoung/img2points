import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { compileRenderStyle, resolveRenderStyle } from "./render-style.ts";
import { animationDurationMs, animationEnabled, pointSizeScale } from "./Renderer.ts";
import type {
  Point,
  PointShape,
  RenderOptions,
  RenderOutput,
  Renderer,
  RendererPreset,
  VisualScene,
} from "../types.ts";
import { toVisualScene } from "../representation/VisualScene.ts";
import {
  visualDepth,
  visualHighlight,
  visualRotation,
  visualShadow,
  visualShape,
} from "../representation/Point.ts";
import { clamp, lerp } from "../utils/geometry.ts";

const PRESET_DIR = join(dirname(fileURLToPath(import.meta.url)), "../../presets");

function loadPresetFile(name: string): RendererPreset {
  const file = join(PRESET_DIR, `${name}.json`);
  return JSON.parse(readFileSync(file, "utf8")) as RendererPreset;
}

let builtins: Record<string, RendererPreset> | null = null;

function loadBuiltins(): Record<string, RendererPreset> {
  if (!builtins) {
    builtins = {
      default: loadPresetFile("default"),
      bead: loadPresetFile("bead"),
      dot: loadPresetFile("dot"),
    };
  }
  return builtins;
}

function resolveVisual(options: RenderOptions): RendererPreset {
  const key = options.style ?? options.preset ?? "default";
  if (options.presets?.[key]) return options.presets[key];
  return compileRenderStyle(resolveRenderStyle(options));
}

function fmt(value: number, digits = 2): string {
  return value.toFixed(digits);
}

function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function depthSize(point: Point, preset: RendererPreset): number {
  const t = (visualDepth(point) - 0.5) * 2;
  return point.size * (1 + t * preset.depth.size);
}

function depthOpacity(point: Point, preset: RendererPreset): number {
  const t = (visualDepth(point) - 0.5) * 2;
  return clamp(point.opacity + t * preset.depth.opacity, 0.35, 1);
}

function shadowOpacity(point: Point, preset: RendererPreset): number {
  if (!preset.shadow.enabled || visualShadow(point) === false) return 0;
  return clamp(
    preset.shadow.opacity * (0.7 + visualDepth(point) * preset.depth.shadow),
    0,
    0.55,
  );
}

function highlightOpacity(point: Point, preset: RendererPreset): number {
  if (!preset.highlight.enabled || visualHighlight(point) === false) return 0;
  return clamp(
    preset.highlight.opacity * (0.55 + visualDepth(point) * preset.depth.highlight),
    0,
    0.55,
  );
}

function resolvedShape(point: Point, preset: RendererPreset): PointShape {
  return preset.shapeOverride ?? visualShape(point);
}

function shadowFilter(preset: RendererPreset, opacity: number): string {
  const { dx, dy, blur } = preset.shadow;
  return [
    `<filter id="img2points-shadow" x="-80%" y="-80%" width="260%" height="260%">`,
    `  <feDropShadow dx="${fmt(dx, 2)}" dy="${fmt(dy, 2)}" stdDeviation="${fmt(blur, 2)}" flood-color="#000000" flood-opacity="${fmt(opacity, 3)}"/>`,
    `</filter>`,
  ].join("\n    ");
}

function renderShape(
  point: Point,
  cx: number,
  cy: number,
  radius: number,
  fill: string,
  opacity: number,
  filter: string,
  shape: PointShape,
  cornerRadius: number,
): string {
  const rot = visualRotation(point);
  const transform =
    Math.abs(rot) > 0.05 && shape !== "circle"
      ? ` transform="rotate(${fmt(rot, 1)} ${fmt(cx)} ${fmt(cy)})"`
      : "";
  const filterAttr = filter ? ` filter="${filter}"` : "";
  const common = `fill="${escapeXml(fill)}" fill-opacity="${fmt(opacity, 3)}"${filterAttr}${transform}`;

  if (shape === "square") {
    const d = radius * 2;
    return `<rect x="${fmt(cx - radius)}" y="${fmt(cy - radius)}" width="${fmt(d)}" height="${fmt(d)}" ${common}/>`;
  }
  if (shape === "rounded-square") {
    const d = radius * 2;
    const rx = radius * 2 * cornerRadius;
    return `<rect x="${fmt(cx - radius)}" y="${fmt(cy - radius)}" width="${fmt(d)}" height="${fmt(d)}" rx="${fmt(rx)}" ry="${fmt(rx)}" ${common}/>`;
  }
  return `<circle cx="${fmt(cx)}" cy="${fmt(cy)}" r="${fmt(radius)}" ${common}/>`;
}

function renderHighlight(
  point: Point,
  cx: number,
  cy: number,
  radius: number,
  preset: RendererPreset,
): string | null {
  const opacity = highlightOpacity(point, preset);
  if (opacity <= 0.01) return null;
  const hx = cx - radius * preset.highlight.offset;
  const hy = cy - radius * preset.highlight.offset * 1.1;
  const hr = radius * preset.highlight.scale;
  return `<circle cx="${fmt(hx)}" cy="${fmt(hy)}" r="${fmt(hr)}" fill="#FFFFFF" fill-opacity="${fmt(opacity, 3)}"/>`;
}

function animationStyle(options: RenderOptions): string {
  if (!animationEnabled(options)) return "";
  const ms = animationDurationMs(options);
  return [
    `  <style>`,
    `    @keyframes img2points-twinkle { 0%, 100% { opacity: 1; } 50% { opacity: 0.72; } }`,
    `    g.bead { animation: img2points-twinkle ${ms}ms ease-in-out infinite; }`,
    `  </style>`,
  ].join("\n");
}

export function getPreset(name: string): RendererPreset {
  return loadBuiltins()[name] ?? loadBuiltins().default;
}

export function createSvgRenderer(): Renderer {
  return {
    id: "svg",
    render(scene: VisualScene, options: RenderOptions = {}): RenderOutput {
      const ir = toVisualScene(scene);
      const preset = resolveVisual(options);
      const width = options.width ?? ir.canvas.width;
      const height = options.height ?? ir.canvas.height;
      const background = options.background ?? ir.canvas.background ?? "transparent";
      const minSide = Math.min(width, height);
      const sizeScale = pointSizeScale(options);
      const sorted = [...ir.points].sort((a, b) => visualDepth(a) - visualDepth(b));
      const maxShadow = sorted.reduce((max, point) => Math.max(max, shadowOpacity(point, preset)), 0);
      const useShadow = maxShadow > 0.01;

      const body: string[] = [];
      if (background !== "transparent" && background !== "none") {
        body.push(
          `  <rect width="100%" height="100%" fill="${escapeXml(background)}"/>`,
        );
      }

      for (const point of sorted) {
        const cx = point.x * width;
        const cy = point.y * height;
        const radius = (depthSize(point, preset) * minSide * sizeScale) / 2;
        const opacity = depthOpacity(point, preset);
        const shape = resolvedShape(point, preset);
        const filter = useShadow && shadowOpacity(point, preset) > 0.01 ? "url(#img2points-shadow)" : "";
        const shapeEl = renderShape(
          point,
          cx,
          cy,
          radius,
          point.color,
          opacity,
          filter,
          shape,
          preset.cornerRadius,
        );
        const highlight = renderHighlight(point, cx, cy, radius, preset);
        const annotate =
          options.annotate && (point.region || point.layer)
            ? `${point.region ? ` data-region="${escapeXml(point.region)}"` : ""}${point.layer ? ` data-layer="${escapeXml(point.layer)}"` : ""}`
            : "";
        body.push(`  <g class="bead" data-point="1" data-cx="${fmt(cx)}" data-cy="${fmt(cy)}"${annotate}>`);
        body.push(`    ${shapeEl}`);
        if (highlight) body.push(`    ${highlight}`);
        body.push(`  </g>`);
      }

      const defs = useShadow
        ? `  <defs>\n    ${shadowFilter(preset, lerp(preset.shadow.opacity, maxShadow, 0.5))}\n  </defs>`
        : "";
      const motion = animationStyle(options);

      const lines = [
        `<?xml version="1.0" encoding="UTF-8"?>`,
        `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" overflow="visible">`,
      ];
      if (motion) lines.push(motion);
      if (defs) lines.push(defs);
      lines.push(...body, `</svg>`);
      return {
        kind: "svg",
        mimeType: "image/svg+xml",
        content: `${lines.join("\n")}\n`,
      };
    },
  };
}
