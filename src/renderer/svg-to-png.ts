import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { Resvg } = require("@resvg/resvg-js") as {
  Resvg: new (
    svg: string,
    options?: { fitTo?: { mode: "original" | "width" | "height"; value?: number } },
  ) => { render: () => { asPng: () => Buffer } };
};

export function svgToPng(svg: string, outPath: string, width?: number): void {
  const resvg = new Resvg(svg, width
    ? { fitTo: { mode: "width", value: width } }
    : { fitTo: { mode: "original" } });
  const png = resvg.render().asPng();
  mkdirSync(dirname(resolve(outPath)), { recursive: true });
  writeFileSync(outPath, png);
}
