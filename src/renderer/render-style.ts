import type {
  DepthPreset,
  HighlightPreset,
  LightingName,
  MaterialName,
  RenderOptions,
  RenderStyle,
  RendererPreset,
  ShadowPreset,
} from "../types.ts";

export const PRESET_STYLES: Record<string, RenderStyle> = {
  bead: { material: "bead", shape: "rounded-square", lighting: "3d", composition: "grid" },
  dot: { material: "pixel", shape: "circle", lighting: "soft", composition: "scatter" },
  default: { material: "ink", shape: "auto", lighting: "soft", composition: "scatter" },
  "pixel-art": { material: "pixel", shape: "square", lighting: "flat", composition: "grid" },
  watercolor: { material: "ink", shape: "auto", lighting: "soft", composition: "scatter" },
  particle: { material: "pixel", shape: "circle", lighting: "soft", composition: "scatter" },
};

const FLAT_SHADOW: ShadowPreset = { enabled: false, dx: 0, dy: 0, blur: 0, opacity: 0 };
const FLAT_HIGHLIGHT: HighlightPreset = { enabled: false, opacity: 0, offset: 0, scale: 0 };
const FLAT_DEPTH: DepthPreset = { size: 0, shadow: 0, opacity: 0, highlight: 0 };

const BEAD_LIGHTING = {
  shadow: { enabled: true, dx: 0.55, dy: 0.85, blur: 0.55, opacity: 0.34 } satisfies ShadowPreset,
  highlight: { enabled: true, opacity: 0.42, offset: 0.26, scale: 0.3 } satisfies HighlightPreset,
  depth: { size: 0.02, shadow: 0.15, opacity: 0.02, highlight: 0.08 } satisfies DepthPreset,
};

const DOT_LIGHTING = {
  shadow: { enabled: true, dx: 0.25, dy: 0.35, blur: 0.35, opacity: 0.08 } satisfies ShadowPreset,
  highlight: { enabled: false, opacity: 0, offset: 0, scale: 0 } satisfies HighlightPreset,
  depth: { size: 0.06, shadow: 0.12, opacity: 0.04, highlight: 0 } satisfies DepthPreset,
};

const INK_LIGHTING = {
  shadow: { enabled: true, dx: 0.6, dy: 0.9, blur: 0.7, opacity: 0.2 } satisfies ShadowPreset,
  highlight: { enabled: true, opacity: 0.16, offset: 0.26, scale: 0.3 } satisfies HighlightPreset,
  depth: { size: 0.12, shadow: 0.3, opacity: 0.08, highlight: 0.18 } satisfies DepthPreset,
};

export function resolveRenderStyle(options: RenderOptions = {}): RenderStyle {
  const look = options.style ?? options.preset ?? "default";
  const base = PRESET_STYLES[look] ?? PRESET_STYLES.default;
  return {
    material: options.material ?? base.material,
    shape: options.shape ?? base.shape,
    lighting: options.lighting ?? base.lighting,
    composition: options.composition ?? base.composition,
  };
}

function lightingFor(lighting: LightingName, material: MaterialName) {
  if (lighting === "flat") {
    return { shadow: FLAT_SHADOW, highlight: FLAT_HIGHLIGHT, depth: FLAT_DEPTH };
  }
  if (lighting === "3d") return BEAD_LIGHTING;
  return material === "pixel" ? DOT_LIGHTING : INK_LIGHTING;
}

function cornerRadius(material: MaterialName): number {
  return material === "ink" ? 0.35 : 0.5;
}

function shapeOverride(style: RenderStyle): RendererPreset["shapeOverride"] {
  if (style.shape !== "auto") return style.shape;
  if (style.material === "bead") return "rounded-square";
  if (style.material === "pixel") return "circle";
  return null;
}

export function compileRenderStyle(style: RenderStyle): RendererPreset {
  const lighting = lightingFor(style.lighting, style.material);
  return {
    name: `${style.material}-${style.lighting}`,
    shapeOverride: shapeOverride(style),
    cornerRadius: cornerRadius(style.material),
    shadow: lighting.shadow,
    highlight: lighting.highlight,
    depth: lighting.depth,
  };
}
