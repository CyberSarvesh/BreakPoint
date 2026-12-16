import type { Mat } from "./engine/matrix";

/** How long the unit square takes to change shape. */
export const TWEEN_MS = 350;

/** Fast at first, then slows down. t and the result are both in [0, 1]. */
export const easeOut = (t: number): number => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3;

/** A matrix a fraction `e` of the way from `from` to `to`. */
export const mixMat = (from: Mat, to: Mat, e: number): Mat => [
  from[0] + (to[0] - from[0]) * e,
  from[1] + (to[1] - from[1]) * e,
  from[2] + (to[2] - from[2]) * e,
  from[3] + (to[3] - from[3]) * e,
];

export const sameMat = (a: Mat, b: Mat): boolean => a.every((v, i) => v === b[i]);

/** Has the player asked for less motion? False where there is no window. */
export function prefersReducedMotion(
  win: { matchMedia?: (q: string) => { matches: boolean } } | undefined = typeof window === "undefined"
    ? undefined
    : window,
): boolean {
  try {
    return !!win?.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
}
