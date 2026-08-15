import type { PointLayout, PresetName } from "../types.ts";

export const PRESET_LAYOUT_DEFAULT_WARNING =
  "img2points: --preset bead currently defaults --layout bead. Pass --layout scatter|bead explicitly; this default will be removed.";

export function resolveLayout(options: {
  layout?: PointLayout;
  preset?: PresetName;
  warn?: (message: string) => void;
}): PointLayout {
  if (options.layout) return options.layout;
  if (options.preset === "bead") {
    options.warn?.(PRESET_LAYOUT_DEFAULT_WARNING);
    return "bead";
  }
  return "scatter";
}
