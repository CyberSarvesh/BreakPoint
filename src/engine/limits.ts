/** Limits for editable curve values. Keep them in one place. */
export const LIMITS = { y: 3, slope: 4, step: 0.25 } as const;

/** Snap a value to the 0.25 grid. */
export function snap(v: number): number {
  return Math.round(v / LIMITS.step) * LIMITS.step;
}
