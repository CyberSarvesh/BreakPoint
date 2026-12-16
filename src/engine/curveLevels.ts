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

/**
 * Where the largest value of f is. If c is just as high as the best point
 * (within the same 1e-9 as the level 1 check), c is the answer.
 */
export function highestPoint(curve: Curve): { x: number; y: number } {
  let best = { x: curve.x0, y: -Infinity };
  for (let i = 0; i < curve.knots.length - 1; i++) {
    const p = piece(curve, i);
    for (const t of [0, 1, ...slopeRoots(p)]) {
      const y = pieceValue(p, t);
      if (y > best.y) best = { x: curve.x0 + i + t, y };
    }
  }
  const c = curve.knots[cIndex(curve)];
  return best.y <= c.y + 1e-9 ? { x: curve.x0 + cIndex(curve), y: c.y } : best;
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

/** The integral of f over the whole interval. */
export const integral = (curve: Curve): number => areaTimes12(curve) / 12;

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

/** Slopes closer to 0 than this are "too close to call". */
export const SLOPE_FLOOR = 0.05;

/** Does f' hit 0 somewhere inside (-3, 3), and how small does |f'| get? */
export function slopeSurvey(curve: Curve): { zero: boolean; minAbs: number } {
  const last = curve.knots.length - 1;
  let zero = false;
  let minAbs = Infinity;

  // A smooth knot with slope 0 inside the interval is a zero.
  for (let i = 1; i < last; i++) {
    const k = curve.knots[i];
    if (k.leftSlope === 0 && k.rightSlope === 0) zero = true;
  }

  for (let i = 0; i < last; i++) {
    const p = piece(curve, i);
    const a2 = 3 * p.D - 2 * p.m0 - p.m1;
    const a3 = p.m0 + p.m1 - 2 * p.D;
    // f' at t = 0, at its turning point if inside (0, 1), and at t = 1.
    // f' is monotone between these, so the signs tell if it crosses 0.
    // A flat stretch: f' is 0 all along it.
    if (p.D === 0 && p.m0 === 0 && p.m1 === 0) zero = true;
    const samples = [p.m0];
    if (a3 !== 0) {
      const t = -a2 / (3 * a3);
      if (t > 0 && t < 1) {
        const g = p.m0 + 2 * a2 * t + 3 * a3 * t * t;
        // f' touches 0 here. Tested without the rounding in g.
        if (a2 * a2 === 3 * a3 * p.m0) zero = true;
        samples.push(g);
      }
    }
    samples.push(p.m1);
    for (const g of samples) minAbs = Math.min(minAbs, Math.abs(g));
    // Compare neighbouring non-zero signs. A zero at a knot is not counted
    // here: at a corner the slope jumps, and at a smooth knot it is handled above.
    const signs = samples.filter((g) => g !== 0).map((g) => Math.sign(g));
    for (let j = 1; j < signs.length; j++) if (signs[j] !== signs[j - 1]) zero = true;
  }
  return { zero, minAbs };
}

/** A place where f' = 0: one point (from = to) or a flat stretch. */
export type SlopeZero = { from: number; to: number };

/**
 * Every place inside (-3, 3) where f' = 0, from left to right. Same rules as
 * `slopeSurvey`: a knot counts only if both its slopes are 0, and a corner
 * with slope 0 on one side does not.
 */
export function slopeZeros(curve: Curve): SlopeZero[] {
  const last = curve.knots.length - 1;
  const found: SlopeZero[] = [];
  for (let i = 1; i < last; i++) {
    const k = curve.knots[i];
    if (k.leftSlope === 0 && k.rightSlope === 0) {
      found.push({ from: curve.x0 + i, to: curve.x0 + i });
    }
  }
  for (let i = 0; i < last; i++) {
    const p = piece(curve, i);
    const x = curve.x0 + i;
    if (p.D === 0 && p.m0 === 0 && p.m1 === 0) {
      found.push({ from: x, to: x + 1 });
      continue;
    }
    // Roots strictly inside the piece. The ends are knots, handled above.
    for (const t of new Set(slopeRoots(p))) {
      if (t > 1e-9 && t < 1 - 1e-9) found.push({ from: x + t, to: x + t });
    }
  }
  return found.sort((a, b) => a.from - b.from || a.to - b.to);
}

/** Level 5: if f(-3) = f(3), then f'(x) = 0 somewhere in between. */
export function checkLevel5(curve: Curve): LevelResult {
  const endsEqual = curve.knots[0].y === curve.knots[curve.knots.length - 1].y;
  const { zero, minAbs } = slopeSurvey(curve);
  const tooClose = endsEqual && !zero && minAbs < SLOPE_FLOOR;
  return {
    lights: [
      { id: "ends", label: "f(-3) = f(3)", ok: endsEqual },
      { id: "zero", label: "f\u2032 = 0 somewhere", ok: zero },
    ],
    broken: endsEqual && !zero && minAbs >= SLOPE_FLOOR,
    note: tooClose ? "Too close to call, make it steeper" : undefined,
  };
}

/** Level 5 start: a hill with slope 0 at the top, so the claim holds. */
export function level5Start(): Curve {
  const slopes = [1, 1, 1, 0, -1, -1, -1];
  return {
    x0: -3,
    knots: [0, 1, 2, 3, 2, 1, 0].map((y, i) => ({
      y,
      leftSlope: slopes[i],
      rightSlope: slopes[i],
      mode: "smooth" as const,
    })),
  };
}

/** Level 4 start: a bump above the axis, so the integral is not 0. */
export function level4Start(): Curve {
  return flat([0, 0, 1, 2, 1, 0, 0]);
}
