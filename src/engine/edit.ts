import type { Curve, Knot } from "./curve";
import { clampSlope, clampY } from "./drag";

function withKnot(curve: Curve, i: number, change: (k: Knot) => Knot): Curve {
  return { ...curve, knots: curve.knots.map((k, j) => (j === i ? change(k) : k)) };
}

/** Move knot i to height y (snapped and clamped). */
export function setHeight(curve: Curve, i: number, y: number): Curve {
  return withKnot(curve, i, (k) => ({ ...k, y: clampY(y) }));
}

/**
 * Set one slope of knot i (snapped and clamped). On a smooth knot both slopes
 * move together; on a corner knot only the chosen side moves.
 */
export function setSlope(curve: Curve, i: number, side: "left" | "right", v: number): Curve {
  const s = clampSlope(v);
  return withKnot(curve, i, (k) => {
    if (k.mode === "smooth") return { ...k, leftSlope: s, rightSlope: s };
    return side === "left" ? { ...k, leftSlope: s } : { ...k, rightSlope: s };
  });
}

/** Switch knot i between smooth and corner. Going smooth keeps the right slope. */
export function setMode(curve: Curve, i: number, mode: Knot["mode"]): Curve {
  return withKnot(curve, i, (k) =>
    mode === "smooth" ? { ...k, mode, leftSlope: k.rightSlope } : { ...k, mode },
  );
}
