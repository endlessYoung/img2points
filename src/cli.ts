#!/usr/bin/env node
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadRaster } from "./image.ts";
import { resolveLayout } from "./layout.ts";
import { parsePointDocument, resolveRenderPreset } from "./point-document.ts";
import { defaultSemantic, generatePoints } from "./point-generator.ts";
import { parseSemanticDocument } from "./semantic-document.ts";
import { inspectPointDocument } from "./inspect.ts";
import { validateInputJson } from "./validate-input.ts";
import { makeDebugViewerHtml } from "./debug-viewer.ts";
import { warnSemanticUsage } from "./semantic-usage.ts";
import { exportHtml, exportPng, renderSvg } from "./output.ts";
import { toVisualScene } from "./representation/visual-ir.ts";
import { createBeadArtRenderer } from "./renderer/bead/index.ts";
import type { DensityMode, PointDocument, PointLayout, PresetName, SemanticDocument } from "./types.ts";

export type CliRendererId = "svg" | "bead";

export interface CliOptions {
  input?: string;
  fromPoints?: string;
  image?: string;
  out?: string;
  points?: string;
  preset?: PresetName;
  seed?: number;
  width?: number;
  height?: number;
  background?: string;
  targetPoints?: number;
  totalPoints?: number;
  densityMode?: DensityMode;
  preserveEdges?: boolean;
  layout?: PointLayout;
  fromSvg?: string;
  png?: string;
  html?: string;
  inspect?: string;
  validate?: string;
  viewer?: string;
  renderer?: CliRendererId;
  gridSize?: number;
  beadRadius?: number;
}

const PRESETS = new Set<PresetName>(["default", "bead", "dot"]);
const LAYOUTS = new Set<PointLayout>(["scatter", "bead"]);
const DENSITY_MODES = new Set<DensityMode>(["uniform", "semantic"]);
const RENDERERS = new Set<CliRendererId>(["svg", "bead"]);

function printHelp(): void {
  const text = `
img2points — Image + Semantic JSON → Point JSON → SVG

Usage:
  npx tsx src/cli.ts --image photo.png [semantic.json] [options]
  npx tsx src/cli.ts <semantic.json> [options]
  npx tsx src/cli.ts --from-svg <file.svg> --png <file.png>
  npx tsx src/cli.ts --inspect <points.json>
  npx tsx src/cli.ts --validate <semantic.json|points.json>
  npx tsx src/cli.ts --from-points <points.json> --viewer <file.html>

Options:
  --image <file>           Sample colors and silhouette from a PNG/JPEG
  --out <file.svg>         Write SVG (default: stdout)
  --png <file.png>         Also write PNG
  --html <file.html>       Interactive lens page
  --from-svg <file.svg>    Convert an existing SVG to PNG
  --points <file.json>     Write Point JSON
  --from-points <file.json>  Re-render an existing Point JSON
  --inspect <file.json>    Print Point JSON counts (debug)
  --validate <file.json>   Check Semantic or Point JSON (debug)
  --viewer <file.html>     Debug HTML: zoom, pan, layers, regions
  --preset default|bead|dot   SVG renderer look only (does not select bead-art)
  --renderer svg|bead         Independent renderer. bead = grid snap + circular beads + limited palette
  --grid-size <n>             Bead renderer columns (default 20)
  --bead-radius <n>           Bead radius as a fraction of cell size (default 0.45)
  --layout scatter|bead       Image sampling layout (independent of preset)
  --target-points <n>      Image mode point count (scatter 11000 / bead 6400)
  --total-points <n>       Sampling budget (alias of --target-points)
  --density-mode uniform|semantic   uniform = covering grid; semantic = covering grid plus extras on important regions
  --preserve-edges <true|false>     Semantic mode only. Default true
  --background <color|transparent>
`.trim();
  console.log(text);
}

export function parseArgs(argv: string[]): CliOptions {
  if (argv.length === 0 || argv.includes("--help") || argv.includes("-h")) {
    printHelp();
    process.exit(argv.length === 0 ? 1 : 0);
  }

  const options: CliOptions = {};

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    const next = argv[i + 1];
    if (arg === "--out") {
      options.out = next;
      i += 1;
    } else if (arg === "--points") {
      options.points = next;
      i += 1;
    } else if (arg === "--preset") {
      const preset = next as PresetName;
      if (!PRESETS.has(preset)) throw new Error(`Unknown preset: ${next}. Use default|bead|dot`);
      options.preset = preset;
      i += 1;
    } else if (arg === "--seed") {
      options.seed = Number(next);
      i += 1;
    } else if (arg === "--width") {
      options.width = Number(next);
      i += 1;
    } else if (arg === "--height") {
      options.height = Number(next);
      i += 1;
    } else if (arg === "--background") {
      options.background = next;
      i += 1;
    } else if (arg === "--from-points") {
      options.fromPoints = next;
      i += 1;
    } else if (arg === "--image") {
      options.image = next;
      i += 1;
    } else if (arg === "--target-points") {
      options.targetPoints = Number(next);
      i += 1;
    } else if (arg === "--total-points") {
      options.totalPoints = Number(next);
      i += 1;
    } else if (arg === "--density-mode") {
      const mode = next as DensityMode;
      if (!DENSITY_MODES.has(mode)) throw new Error(`Unknown density mode: ${next}. Use uniform|semantic`);
      options.densityMode = mode;
      i += 1;
    } else if (arg === "--preserve-edges") {
      if (next !== "true" && next !== "false") throw new Error("--preserve-edges requires true|false");
      options.preserveEdges = next === "true";
      i += 1;
    } else if (arg === "--from-svg") {
      options.fromSvg = next;
      i += 1;
    } else if (arg === "--png") {
      options.png = next;
      i += 1;
    } else if (arg === "--html") {
      options.html = next;
      i += 1;
    } else if (arg === "--renderer") {
      const renderer = next as CliRendererId;
      if (!RENDERERS.has(renderer)) throw new Error(`Unknown renderer: ${next}. Use svg|bead`);
      options.renderer = renderer;
      i += 1;
    } else if (arg === "--grid-size") {
      options.gridSize = Number(next);
      i += 1;
    } else if (arg === "--bead-radius") {
      options.beadRadius = Number(next);
      i += 1;
    } else if (arg === "--layout") {
      const layout = next as PointLayout;
      if (!LAYOUTS.has(layout)) throw new Error(`Unknown layout: ${next}. Use scatter|bead`);
      options.layout = layout;
      i += 1;
    } else if (arg === "--inspect") {
      if (!next || next.startsWith("-")) throw new Error("--inspect requires a Point JSON file");
      options.inspect = next;
      i += 1;
    } else if (arg === "--validate") {
      if (!next || next.startsWith("-")) throw new Error("--validate requires a JSON file");
      options.validate = next;
      i += 1;
    } else if (arg === "--viewer") {
      options.viewer = next;
      i += 1;
    } else if (!arg.startsWith("-") && !options.input) {
      options.input = arg;
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }

  if (
    !options.input &&
    !options.fromPoints &&
    !options.image &&
    !options.fromSvg &&
    !options.inspect &&
    !options.validate
  ) {
    throw new Error("Missing input: provide --image, semantic.json, --from-points, --from-svg, --inspect, or --validate");
  }
  return options;
}

function write(path: string, content: string): void {
  mkdirSync(dirname(resolve(path)), { recursive: true });
  writeFileSync(path, content, "utf8");
}

function renderCliSvg(points: PointDocument, options: CliOptions): string {
  if ((options.renderer ?? "svg") === "bead") {
    return createBeadArtRenderer().render(toVisualScene(points), {
      width: options.width,
      height: options.height,
      background: options.background,
      gridSize: options.gridSize,
      beadRadius: options.beadRadius,
    }).content;
  }
  return renderSvg(points, {
    width: options.width,
    height: options.height,
    preset: resolveRenderPreset(options.preset, points.meta),
    background: options.background,
  });
}

export function runCli(argv: string[]): void {
  const options = parseArgs(argv);

  if (options.inspect) {
    const points = parsePointDocument(readFileSync(resolve(options.inspect), "utf8"));
    console.log(JSON.stringify(inspectPointDocument(points), null, 2));
    return;
  }

  if (options.validate) {
    const result = validateInputJson(readFileSync(resolve(options.validate), "utf8"));
    console.log(JSON.stringify({ ok: true, ...result }, null, 2));
    return;
  }

  if (options.fromSvg) {
    if (!options.png) throw new Error("--from-svg requires --png <file.png>");
    const svg = readFileSync(resolve(options.fromSvg), "utf8");
    exportPng(svg, resolve(options.png), options.width);
    return;
  }

  let points: PointDocument;

  if (options.fromPoints) {
    points = parsePointDocument(readFileSync(resolve(options.fromPoints), "utf8"));
  } else {
    let semantic: SemanticDocument;
    if (options.input) {
      semantic = parseSemanticDocument(readFileSync(resolve(options.input), "utf8"));
    } else {
      const imagePath = resolve(options.image as string);
      const raster = loadRaster(imagePath);
      semantic = defaultSemantic(raster.width / raster.height);
    }
    const warn = (message: string) => console.warn(message);
    const layout = options.image
      ? resolveLayout({
          layout: options.layout,
          preset: options.preset,
          warn,
        })
      : options.layout;
    warnSemanticUsage({
      hasImage: Boolean(options.image),
      layout,
      composition: semantic.composition,
      warn,
    });
    points = generatePoints(semantic, {
      seed: options.seed,
      width: options.width,
      height: options.height,
      image: options.image ? resolve(options.image) : undefined,
      targetPoints: options.targetPoints,
      totalPoints: options.totalPoints,
      densityMode: options.densityMode,
      preserveEdges: options.preserveEdges,
      layout: options.image ? layout : undefined,
    });
  }

  const svg = renderCliSvg(points, options);

  if (options.points && !options.fromPoints) {
    write(options.points, `${JSON.stringify(points, null, 2)}\n`);
  }
  if (options.out) write(options.out, svg);
  if (options.png) exportPng(svg, resolve(options.png), options.width);
  if (options.html) write(options.html, exportHtml(svg, "img2points lens"));
  if (options.viewer) {
    write(
      options.viewer,
      makeDebugViewerHtml(points, {
        width: options.width,
        height: options.height,
        preset: resolveRenderPreset(options.preset, points.meta),
        background: options.background,
      }),
    );
  }
  if (!options.out && !options.png && !options.html && !options.viewer) process.stdout.write(svg);
}

function isCliEntry(): boolean {
  const entry = process.argv[1];
  if (!entry) return false;
  return fileURLToPath(import.meta.url).replaceAll("\\", "/").toLowerCase() === resolve(entry).replaceAll("\\", "/").toLowerCase();
}

if (isCliEntry()) {
  runCli(process.argv.slice(2));
}
