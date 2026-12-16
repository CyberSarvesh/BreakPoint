import { type Curve, type Knot, type LevelResult, besideC, cIndex, piece } from "./curve";

const smoothKnot = (y: number): Knot => ({ y, leftSlope: 0, rightSlope: 0, mode: "smooth" });
const flat = (ys: number[]): Curve => ({ x0: -3, knots: ys.map(smoothKnot) });

/** Value of one piece at t in [0, 1], measured from its left end. */
function pieceValue(p: ReturnType<typeof piece>, t: number): number {
  const a2 = 3 * p.D - 2 * p.m0 - p.m1;
  const a3 = p.m0 + p.m1 - 2 * p.D;
  return p.y0 + p.m0 * t + a2 * t * t + a3 * t ** 3;
}

/** Roots of f'(t) = m0 + 2*a2*t + 3*a3*t^2 that lie strictly inside (0, 1). */
function slopeRoots(p: ReturnType<typeof piece>): number[] {
  const a2 = 3 * p.D - 2 * p.m0 - p.m1;
  const a3 = p.m0 + p.m1 - 2 * p.D;
  const A = 3 * a3;
  const B = 2 * a2;
  const roots: number[] = [];
  if (A === 0) {
    if (B !== 0) roots.push(-p.m0 / B);
  } else {
    const disc = B * B - 4 * A * p.m0;
    if (disc >= 0) {
      const r = Math.sqrt(disc);
      roots.push((-B + r) / (2 * A), (-B - r) / (2 * A));
    }
  }
  return roots.filter((t) => t > 0 && t < 1);
}

/** The largest value of f on the whole interval. */
export function maxValue(curve: Curve): number {
  let best = -Infinity;
  for (let i = 0; i < curve.knots.length - 1; i++) {
    const p = piece(curve, i);
    for (const t of [0, 1, ...slopeRoots(p)]) best = Math.max(best, pieceValue(p, t));
  }
  return best;
}

/** Level 1: if c is a strict local max, it is the highest point. */
export function checkLevel1(curve: Curve): LevelResult {
  const { left, right } = besideC(curve);
  const strict = left === -1 && right === -1;
  const highest = maxValue(curve) <= curve.knots[cIndex(curve)].y + 1e-9;
  return {
    lights: [
      { id: "strict", label: "c is a strict local max", ok: strict },
      { id: "highest", label: "c is the highest point", ok: highest },
    ],
    broken: strict && !highest,
  };
}

/** Level 1 start: a hill with c at the top. */
export function level1Start(): Curve {
  return flat([0, 0.5, 1, 2, 1, 0.5, 0]);
}

/** 12 times the area under f. Exact, because every input is a multiple of 0.25. */
export function areaTimes12(curve: Curve): number {
  let sum = 0;
  for (let i = 0; i < curve.knots.length - 1; i++) {
    const p = piece(curve, i);
    sum += 6 * (p.y0 + p.y1) + (p.m0 - p.m1);
  }
  return sum;
}

/** Is f exactly 0 everywhere? Ignores the two slopes that no piece uses. */
export function isZeroEverywhere(curve: Curve): boolean {
  const last = curve.knots.length - 1;
  return curve.knots.every(
    (k, i) =>
      k.y === 0 && (i === 0 || k.leftSlope === 0) && (i === last || k.rightSlope === 0),
  );
}

/** Level 4: if the integral of f is 0, f is 0 everywhere. */
export function checkLevel4(curve: Curve): LevelResult {
  const area0 = areaTimes12(curve) === 0;
  const zero = isZeroEverywhere(curve);
  return {
    lights: [
      { id: "area0", label: "Integral over [-3, 3] is 0", ok: area0 },
      { id: "zero", label: "f is 0 everywhere", ok: zero },
    ],
    broken: area0 && !zero,
  };
}

/** Level 4 start: a bump above the axis, so the integral is not 0. */
export function level4Start(): Curve {
  return flat([0, 0, 1, 2, 1, 0, 0]);
}
