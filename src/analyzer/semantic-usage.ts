import { compositionIsActive } from "../utils/geometry.ts";
import type { PointLayout, SemanticComposition } from "../types.ts";

export const COMPOSITION_IMAGE_WARNING =
  "img2points: composition.center/scale apply only without --image. They are ignored when sampling a photo.";

export const LAYOUT_WITHOUT_IMAGE_WARNING =
  "img2points: --layout is ignored without --image. Region sampling uses Semantic bbox, palette, density, and composition.";

export function warnSemanticUsage(options: {
  hasImage: boolean;
  layout?: PointLayout;
  composition?: SemanticComposition;
  warn: (message: string) => void;
}): void {
  if (!options.hasImage) {
    if (options.layout) options.warn(LAYOUT_WITHOUT_IMAGE_WARNING);
    return;
  }
  if (compositionIsActive(options.composition)) {
    options.warn(COMPOSITION_IMAGE_WARNING);
  }
}
