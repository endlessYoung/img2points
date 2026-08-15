import type { PointDocument, RenderOptions } from "../types.ts";
import { makeInteractiveHtml } from "./interactive.ts";
import { render } from "./svg-renderer.ts";
import { svgToPng } from "./svg-to-png.ts";

export function renderSvg(doc: PointDocument, options: RenderOptions = {}): string {
  return render(doc, options);
}

export function exportPng(svg: string, outPath: string, width?: number): void {
  svgToPng(svg, outPath, width);
}

export function exportHtml(svg: string, title = "img2points lens"): string {
  return makeInteractiveHtml(svg, title);
}
