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
 * Which target a press at (x, y) grabs: the one whose centre is nearest, among
 * those whose circle holds the point. A big target never steals a press that
 * is nearer to a small one. The first of equally near targets wins.
 */
export function nearestHit<T extends { x: number; y: number; r: number }>(
  targets: readonly T[],
  x: number,
  y: number,
): T | undefined {
  let best: T | undefined;
  let bestDistance = Infinity;
  for (const t of targets) {
    const d = Math.hypot(x - t.x, y - t.y);
    if (d <= t.r && d < bestDistance) {
      best = t;
      bestDistance = d;
    }
  }
  return best;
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
