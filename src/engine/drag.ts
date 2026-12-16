import { LIMITS, snap } from "./limits";

/** Snap to the grid and keep inside the allowed height range. Never returns -0. */
export function clampY(y: number): number {
  return Math.min(LIMITS.y, Math.max(-LIMITS.y, snap(y))) + 0;
}

/**
 * Turn a pointer height (in SVG units, measured down from the top) into a
 * knot height. `zeroY` is where y = 0 sits and `unit` is SVG units per 1.0 of y.
 */
export function yFromPointer(svgY: number, zeroY: number, unit: number): number {
  return clampY((zeroY - svgY) / unit);
}
