#!/usr/bin/env node
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { loadRaster } from "./image.ts";
import { defaultSemantic, generatePoints } from "./point-generator.ts";
import { makeInteractiveHtml } from "./interactive.ts";
import { render } from "./svg-renderer.ts";
import { svgToPng } from "./svg-to-png.ts";
import type { PointDocument, PointLayout, PresetName, SemanticDocument } from "./types.ts";

interface CliOptions {
  input?: string;
  fromPoints?: string;
  image?: string;
  out?: string;
  points?: string;
  preset: PresetName;
  seed?: number;
  width?: number;
  height?: number;
  background?: string;
  targetPoints?: number;
  layout?: PointLayout;
  fromSvg?: string;
  png?: string;
  html?: string;
}

function printHelp(): void {
  const text = `
img2points — Image + Semantic JSON → Point JSON → SVG

Usage:
  npx tsx src/cli.ts --image photo.png [semantic.json] [options]
  npx tsx src/cli.ts <semantic.json> [options]
  npx tsx src/cli.ts --from-svg <file.svg> --png <file.png>

Options:
  --image <file>           Sample colors and silhouette from a PNG/JPEG
  --out <file.svg>         Write SVG (default: stdout)
  --png <file.png>         Also write PNG
  --html <file.html>       Interactive lens page
  --from-svg <file.svg>    Convert an existing SVG to PNG
  --points <file.json>     Write Point JSON
  --from-points <file.json>  Re-render an existing Point JSON
  --preset default|bead|dot
  --layout scatter|bead     Image sampling layout (bead preset defaults to bead)
  --target-points <n>      Image mode point count (dot 11000 / bead 6400)
  --background <color|transparent>
`.trim();
  console.log(text);
}

function parseArgs(argv: string[]): CliOptions {
  if (argv.length === 0 || argv.includes("--help") || argv.includes("-h")) {
    printHelp();
    process.exit(argv.length === 0 ? 1 : 0);
  }

  const options: CliOptions = {
    preset: "default",
  };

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
      options.preset = (next as PresetName) ?? "default";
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
    } else if (arg === "--from-svg") {
      options.fromSvg = next;
      i += 1;
    } else if (arg === "--png") {
      options.png = next;
      i += 1;
    } else if (arg === "--html") {
      options.html = next;
      i += 1;
    } else if (arg === "--layout") {
      options.layout = next as PointLayout;
      i += 1;
    } else if (!arg.startsWith("-") && !options.input) {
      options.input = arg;
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }

  if (!options.input && !options.fromPoints && !options.image && !options.fromSvg) {
    throw new Error("Missing input: provide --image, semantic.json, --from-points, or --from-svg");
  }
  return options;
}

function write(path: string, content: string): void {
  mkdirSync(dirname(resolve(path)), { recursive: true });
  writeFileSync(path, content, "utf8");
}

function main(): void {
  const options = parseArgs(process.argv.slice(2));

  if (options.fromSvg) {
    if (!options.png) throw new Error("--from-svg requires --png <file.png>");
    const svg = readFileSync(resolve(options.fromSvg), "utf8");
    svgToPng(svg, resolve(options.png), options.width);
    return;
  }

  let points: PointDocument;

  if (options.fromPoints) {
    points = JSON.parse(readFileSync(resolve(options.fromPoints), "utf8")) as PointDocument;
  } else {
    let semantic: SemanticDocument;
    if (options.input) {
      semantic = JSON.parse(readFileSync(resolve(options.input), "utf8")) as SemanticDocument;
    } else {
      const imagePath = resolve(options.image as string);
      const raster = loadRaster(imagePath);
      semantic = defaultSemantic(raster.width / raster.height);
    }
    points = generatePoints(semantic, {
      seed: options.seed,
      width: options.width,
      height: options.height,
      image: options.image ? resolve(options.image) : undefined,
      targetPoints: options.targetPoints,
      layout: options.layout ?? (options.preset === "bead" ? "bead" : "scatter"),
    });
  }

  const svg = render(points, {
    width: options.width,
    height: options.height,
    preset: options.preset,
    background: options.background,
  });

  if (options.points && !options.fromPoints) {
    write(options.points, `${JSON.stringify(points, null, 2)}\n`);
  }
  if (options.out) write(options.out, svg);
  if (options.png) svgToPng(svg, resolve(options.png), options.width);
  if (options.html) write(options.html, makeInteractiveHtml(svg, "img2points lens"));
  if (!options.out && !options.png && !options.html) process.stdout.write(svg);
}

main();
