import { render } from "./svg-renderer.ts";
import type { PointDocument, RenderOptions } from "../types.ts";

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function makeDebugViewerHtml(doc: PointDocument, options: RenderOptions = {}): string {
  const svg = render(doc, { ...options, annotate: true })
    .replace(/^<\?xml[^>]*>\s*/u, "")
    .trim();
  const layers = [...new Set(doc.points.map((point) => point.layer).filter(Boolean))] as string[];
  const regions = [...new Set(doc.points.map((point) => point.region).filter(Boolean))] as string[];
  const layerControls = layers
    .map(
      (layer) =>
        `<label><input type="checkbox" data-layer-toggle="${escapeHtml(layer)}" checked /> ${escapeHtml(layer)}</label>`,
    )
    .join("");
  const regionControls = regions
    .map((region) => `<button type="button" data-region-btn="${escapeHtml(region)}">${escapeHtml(region)}</button>`)
    .join("");

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <title>img2points debug</title>
  <style>
    :root { color-scheme: dark; }
    * { box-sizing: border-box; }
    body { margin: 0; display: grid; grid-template-columns: 220px 1fr; height: 100dvh; background: #111; color: #ddd; font: 13px/1.4 ui-sans-serif, system-ui, sans-serif; }
    aside { padding: 12px; border-right: 1px solid #333; overflow: auto; }
    aside h1 { font-size: 13px; margin: 0 0 8px; letter-spacing: 0.08em; text-transform: uppercase; color: #888; }
    .stage { overflow: hidden; background: #1a1a1a; cursor: grab; }
    .stage.is-panning { cursor: grabbing; }
    .stage svg { transform-origin: 0 0; display: block; }
    label, button { display: block; margin: 4px 0; }
    button { background: #222; color: inherit; border: 1px solid #444; padding: 4px 8px; cursor: pointer; }
    g[data-region].is-highlight { outline: 1px solid #fc0; filter: brightness(1.4); }
    .hint { color: #666; font-size: 11px; margin-top: 16px; }
  </style>
</head>
<body>
  <aside>
    <h1>img2points debug</h1>
    <label><input type="checkbox" id="show-points" checked /> show points</label>
    <p>layers</p>
    ${layerControls || '<p class="hint">no layers</p>'}
    <p>regions</p>
    ${regionControls || '<p class="hint">no regions</p>'}
    <p class="hint">wheel zoom · drag pan · hide layer · highlight region. Debug tool, not a product.</p>
  </aside>
  <div class="stage" id="stage">${svg}</div>
  <script>
    (function () {
      const stage = document.getElementById("stage");
      const svg = stage.querySelector("svg");
      if (!svg) return;
      let scale = 1, x = 0, y = 0, pan = false, px = 0, py = 0;
      function apply() { svg.style.transform = "translate(" + x + "px," + y + "px) scale(" + scale + ")"; }
      stage.addEventListener("wheel", function (event) {
        event.preventDefault();
        const next = Math.min(8, Math.max(0.2, scale * (event.deltaY > 0 ? 0.9 : 1.1)));
        scale = next;
        apply();
      }, { passive: false });
      stage.addEventListener("pointerdown", function (event) {
        pan = true;
        px = event.clientX - x;
        py = event.clientY - y;
        stage.classList.add("is-panning");
      });
      stage.addEventListener("pointermove", function (event) {
        if (!pan) return;
        x = event.clientX - px;
        y = event.clientY - py;
        apply();
      });
      stage.addEventListener("pointerup", function () {
        pan = false;
        stage.classList.remove("is-panning");
      });
      document.getElementById("show-points").addEventListener("change", function (event) {
        svg.style.visibility = event.target.checked ? "visible" : "hidden";
      });
      for (const input of document.querySelectorAll("[data-layer-toggle]")) {
        input.addEventListener("change", function () {
          const layer = input.getAttribute("data-layer-toggle");
          for (const node of svg.querySelectorAll('[data-layer="' + layer + '"]')) {
            node.style.display = input.checked ? "" : "none";
          }
        });
      }
      for (const button of document.querySelectorAll("[data-region-btn]")) {
        button.addEventListener("click", function () {
          const region = button.getAttribute("data-region-btn");
          for (const node of svg.querySelectorAll("[data-region]")) {
            node.classList.toggle("is-highlight", node.getAttribute("data-region") === region);
          }
        });
      }
    })();
  </script>
</body>
</html>
`;
}
