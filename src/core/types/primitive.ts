export type BBox = [number, number, number, number];
export type Vec2 = [number, number];
export type HexColor = string;

export type RegionType = "mass" | "detail" | "edge" | "background";
export type RegionMask = "ellipse" | "rect";
export type PointShape = "circle" | "square" | "rounded-square";
export type PresetName = "default" | "bead" | "dot";
export type PointLayout = "scatter" | "bead";
export type PointMetaLayout = PointLayout | "region";
export type ColorSource = "palette" | "pixel" | "snapped-palette";
