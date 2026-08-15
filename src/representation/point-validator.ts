import type { Point, PointDocument, PointShape } from "../types.ts";

const HEX = /^#([0-9A-Fa-f]{6}|[0-9A-Fa-f]{3})$/;
const SHAPES = new Set<PointShape>(["circle", "square", "rounded-square"]);

export function validatePointDocument(doc: PointDocument): void {
  if (doc.version !== "1.0") {
    throw new Error("Invalid Point JSON: version must be 1.0");
  }
  if (!Number.isInteger(doc.canvas.width) || doc.canvas.width < 1) {
    throw new Error("Invalid Point JSON: canvas.width must be an integer >= 1");
  }
  if (!Number.isInteger(doc.canvas.height) || doc.canvas.height < 1) {
    throw new Error("Invalid Point JSON: canvas.height must be an integer >= 1");
  }
  if (typeof doc.seed !== "number" || !Number.isFinite(doc.seed)) {
    throw new Error("Invalid Point JSON: seed must be a finite number");
  }
  if (!Array.isArray(doc.points)) {
    throw new Error("Invalid Point JSON: points must be an array");
  }
  for (let i = 0; i < doc.points.length; i += 1) {
    validatePoint(doc.points[i], i);
  }
}

export function validatePoint(point: Point | undefined, index: number): void {
  const at = `points[${index}]`;
  if (!point || typeof point !== "object") {
    throw new Error(`Invalid Point JSON: ${at} is missing`);
  }
  if (typeof point.id !== "string" || point.id.length === 0) {
    throw new Error(`Invalid Point JSON: ${at}.id must be a non-empty string`);
  }
  requireUnit(at, "x", point.x);
  requireUnit(at, "y", point.y);
  if (typeof point.size !== "number" || !Number.isFinite(point.size) || point.size <= 0 || point.size > 1) {
    throw new Error(`Invalid Point JSON: ${at}.size must be in (0, 1]`);
  }
  if (typeof point.color !== "string" || !HEX.test(point.color)) {
    throw new Error(`Invalid Point JSON: ${at}.color must be #RGB or #RRGGBB`);
  }
  requireUnit(at, "opacity", point.opacity);
  if (!point.style || typeof point.style !== "object") {
    throw new Error(`Invalid Point JSON: ${at}.style is required`);
  }
  requireUnit(`${at}.style`, "depth", point.style.depth);
  if (typeof point.style.rotation !== "number" || !Number.isFinite(point.style.rotation)) {
    throw new Error(`Invalid Point JSON: ${at}.style.rotation must be a finite number`);
  }
  if (!SHAPES.has(point.style.shape)) {
    throw new Error(`Invalid Point JSON: ${at}.style.shape must be circle|square|rounded-square`);
  }
  if (point.style.highlight !== undefined && typeof point.style.highlight !== "boolean") {
    throw new Error(`Invalid Point JSON: ${at}.style.highlight must be boolean`);
  }
  if (point.style.shadow !== undefined && typeof point.style.shadow !== "boolean") {
    throw new Error(`Invalid Point JSON: ${at}.style.shadow must be boolean`);
  }
  if (point.region !== undefined && (typeof point.region !== "string" || point.region.length === 0)) {
    throw new Error(`Invalid Point JSON: ${at}.region must be a non-empty string`);
  }
  if (point.layer !== undefined && (typeof point.layer !== "string" || point.layer.length === 0)) {
    throw new Error(`Invalid Point JSON: ${at}.layer must be a non-empty string`);
  }
  if (point.semantic !== undefined && (typeof point.semantic !== "string" || point.semantic.length === 0)) {
    throw new Error(`Invalid Point JSON: ${at}.semantic must be a non-empty string`);
  }
  if (point.importance !== undefined) requireUnit(at, "importance", point.importance);
  if (point.metadata !== undefined && (typeof point.metadata !== "object" || point.metadata === null || Array.isArray(point.metadata))) {
    throw new Error(`Invalid Point JSON: ${at}.metadata must be an object`);
  }
}

function requireUnit(at: string, field: string, value: unknown): void {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > 1) {
    throw new Error(`Invalid Point JSON: ${at}.${field} must be in 0–1`);
  }
}
