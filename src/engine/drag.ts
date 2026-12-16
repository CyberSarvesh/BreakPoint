import { LIMITS, snap } from "./limits";

/** Snap to the grid and keep inside the allowed height range. Never returns -0. */
export function clampY(y: number): number {
  return Math.min(LIMITS.y, Math.max(-LIMITS.y, snap(y))) + 0;
}

/** Snap to the grid and keep inside the allowed slope range. Never returns -0. */
export function clampSlope(m: number): number {
  return Math.min(LIMITS.slope, Math.max(-LIMITS.slope, snap(m))) + 0;
}

/**
 * Slope from a pointer beside a knot. `dyUp` is how far the pointer is above
 * the knot, `dx` how far right of it (negative for a left handle), both in
 * curve units.
 */
export function slopeFromPointer(dyUp: number, dx: number): number {
  return clampSlope(dyUp / dx);
}

/**
 * Turn a pointer height (in SVG units, measured down from the top) into a
 * knot height. `zeroY` is where y = 0 sits and `unit` is SVG units per 1.0 of y.
 */
export function yFromPointer(svgY: number, zeroY: number, unit: number): number {
  return clampY((zeroY - svgY) / unit);
}
