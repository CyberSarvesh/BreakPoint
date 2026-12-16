export type Knot = {
  y: number;
  leftSlope: number;
  rightSlope: number;
  mode: "smooth" | "corner";
};

/** Knot i sits at x0 + i. Neighbouring knots are 1 apart. */
export type Curve = { x0: number; knots: Knot[] };

export type Light = { id: string; label: string; ok: boolean };
/** `note` is an optional line shown under the lights. */
export type LevelResult = { lights: Light[]; broken: boolean; note?: string };

/** Sign of f(x) - f(c) just beside c. */
export type Side = -1 | 0 | 1;

const C = 0;

/** Ends, end slopes and rise D of the piece between knot i and knot i + 1. */
export function piece(curve: Curve, i: number) {
  const a = curve.knots[i];
  const b = curve.knots[i + 1];
  const m0 = a.rightSlope;
  const m1 = b.leftSlope;
  const D = b.y - a.y;
  return { y0: a.y, y1: b.y, m0, m1, D };
}

/** Index of the piece that holds x (the last piece also holds its right end). */
function pieceIndex(curve: Curve, x: number): number {
  const last = curve.knots.length - 2;
  return Math.min(Math.max(Math.floor(x - curve.x0), 0), last);
}

/** Height of the curve at x. */
export function evalF(curve: Curve, x: number): number {
  const i = pieceIndex(curve, x);
  const { y0, m0, m1, D } = piece(curve, i);
  const t = x - (curve.x0 + i);
  return y0 + m0 * t + (3 * D - 2 * m0 - m1) * t * t + (m0 + m1 - 2 * D) * t ** 3;
}

/** Slope of the curve at x. At a knot, the piece to the right is used. */
export function evalDf(curve: Curve, x: number): number {
  const i = pieceIndex(curve, x);
  const { m0, m1, D } = piece(curve, i);
  const t = x - (curve.x0 + i);
  return m0 + 2 * (3 * D - 2 * m0 - m1) * t + 3 * (m0 + m1 - 2 * D) * t * t;
}

function firstSign(coefficients: number[]): Side {
  for (const k of coefficients) {
    if (k > 0) return 1;
    if (k < 0) return -1;
  }
  return 0;
}

/** Index of the knot at c = 0. */
export function cIndex(curve: Curve): number {
  const i = C - curve.x0;
  if (!Number.isInteger(i) || i < 0 || i >= curve.knots.length) {
    throw new Error("c = 0 must land on a knot");
  }
  return i;
}

/** Is f above (+1), below (-1) or equal (0) to f(c) just left and right of c? */
export function besideC(curve: Curve): { left: Side; right: Side } {
  const i = cIndex(curve);
  let left: Side = 0;
  let right: Side = 0;
  if (i > 0) {
    // From the right end of the piece that ends at c, s = c - x.
    const { m0, m1, D } = piece(curve, i - 1);
    left = firstSign([-m1, 2 * m1 + m0 - 3 * D, 2 * D - m0 - m1]);
  }
  if (i < curve.knots.length - 1) {
    // From the left end of the piece that starts at c, t = x - c.
    const { m0, m1, D } = piece(curve, i);
    right = firstSign([m0, 3 * D - 2 * m0 - m1, m0 + m1 - 2 * D]);
  }
  return { left, right };
}

/** The height of f at c and the slope of the curve just left and just right of c. */
export function tangentsAtC(curve: Curve): { y: number; left: number; right: number } {
  const k = curve.knots[cIndex(curve)];
  return { y: k.y, left: k.leftSlope, right: k.rightSlope };
}

export function isSmoothAtC(curve: Curve): boolean {
  const k = curve.knots[cIndex(curve)];
  return k.leftSlope === k.rightSlope;
}

export function isLocalMax(curve: Curve): boolean {
  const { left, right } = besideC(curve);
  return left !== 1 && right !== 1;
}

export function isLocalMin(curve: Curve): boolean {
  const { left, right } = besideC(curve);
  return left !== -1 && right !== -1;
}

/** Level 2: if f'(c) = 0, then c is a local max or min. */
export function checkLevel2(curve: Curve): LevelResult {
  const k = curve.knots[cIndex(curve)];
  const smooth = isSmoothAtC(curve);
  const flat = smooth && k.rightSlope === 0;
  const extreme = isLocalMax(curve) || isLocalMin(curve);
  return {
    lights: [
      { id: "smooth", label: "Smooth at c", ok: smooth },
      { id: "slope0", label: "Slope at c is 0", ok: flat },
      { id: "extreme", label: "c is a local max or min", ok: extreme },
    ],
    broken: smooth && flat && !extreme,
  };
}

/** Level 3: if f is continuous at c, it is differentiable at c. */
export function checkLevel3(curve: Curve): LevelResult {
  cIndex(curve);
  const differentiable = isSmoothAtC(curve);
  return {
    lights: [
      { id: "continuous", label: "Continuous at c", ok: true },
      { id: "differentiable", label: "Differentiable at c", ok: differentiable },
    ],
    broken: !differentiable,
  };
}

const smoothKnot = (y: number): Knot => ({ y, leftSlope: 0, rightSlope: 0, mode: "smooth" });

/** Level 2 start: a valley at c = 0 (a local min), so the claim holds. */
export function level2Start(): Curve {
  return { x0: -3, knots: [1, 1, 1, 0, 1, 1, 1].map(smoothKnot) };
}

/** Level 3 start: a smooth bowl, differentiable at c. */
export function level3Start(): Curve {
  return { x0: -3, knots: [1, 0.5, 0.25, 0, 0.25, 0.5, 1].map(smoothKnot) };
}
