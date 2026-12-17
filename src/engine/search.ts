import {
  type Claim,
  type ClaimObject,
  type Condition,
  type Kind,
  type MatrixPair,
  claimUsesB,
  findCondition,
} from "./conditions";
import { type Curve, type Knot, level2Start, level3Start } from "./curve";
import { level1Start, level4Start, level5Start } from "./curveLevels";
import { setHeight, setMode, setSlope } from "./edit";
import { ENTRY_MAX, type Mat } from "./matrix";
import { LIMITS } from "./limits";
import { P_MAX, P_STEP, type SeriesState } from "./series";

/**
 * Looks for an object that breaks a claim: every assumption true, the
 * conclusion false. Bounded and deterministic, no network. Only the engine's
 * own checks decide, so a null means "I found nothing", never "this is true".
 */
export type Found = { start: ClaimObject; answer: ClaimObject };

/** How many random curves to try, at most. */
export const RANDOM_CAP = 30000;
/** Matrix entries the search tries, on both sides of 0. */
export const MATRIX_SEARCH = 2;

function compile(claim: Claim): (o: ClaimObject) => boolean {
  const cond = (id: string) => findCondition(claim.kind, id) as unknown as Condition<ClaimObject>;
  const assumptions = claim.assume.map(cond);
  const conclusion = cond(claim.then);
  return (o) => assumptions.every((c) => (c.assumed ?? c.test)(o)) && !conclusion.test(o);
}

/** A small seeded random source (mulberry32), so every run gives the same search. */
function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------- series

function searchSeries(broken: (o: ClaimObject) => boolean): Found | null {
  const steps = Math.round(P_MAX / P_STEP);
  const all: SeriesState[] = [];
  for (const alt of [false, true]) for (let i = 0; i <= steps; i++) all.push({ p: i * P_STEP, alt });
  const home: SeriesState = { p: 2, alt: false };
  const distance = (s: SeriesState) => Math.abs(s.p - home.p) / P_STEP + (s.alt === home.alt ? 0 : 1);
  const byDistance = [...all].sort((a, b) => distance(a) - distance(b));
  const start = byDistance.find((s) => !broken(s));
  if (!start) return null;
  const near = (s: SeriesState) => Math.abs(s.p - start.p) / P_STEP + (s.alt === start.alt ? 0 : 1);
  const answer = [...all].filter(broken).sort((a, b) => near(a) - near(b))[0];
  return answer ? { start, answer } : null;
}

// ---------------------------------------------------------------- matrices

function allMatrices(): Mat[] {
  const values = Array.from({ length: 2 * MATRIX_SEARCH + 1 }, (_, i) => i - MATRIX_SEARCH);
  const out: Mat[] = [];
  for (const a of values) for (const b of values) for (const c of values) for (const d of values) out.push([a, b, c, d]);
  return out;
}

const ZERO: Mat = [0, 0, 0, 0];
const IDENTITY: Mat = [1, 0, 0, 1];

function searchMatrix(claim: Claim, broken: (o: ClaimObject) => boolean): Found | null {
  const usesB = claimUsesB(claim);
  const mats = allMatrices();
  const bs = usesB ? mats : [ZERO];
  const pair = (A: Mat, B: Mat): MatrixPair => ({ A, B });
  const preferred = [pair(IDENTITY, usesB ? IDENTITY : ZERO), pair(ZERO, ZERO), pair(IDENTITY, ZERO), pair(ZERO, IDENTITY)];
  // When the claim does not mention B, B stays 0 and is not shown.
  let start = preferred.find((o) => (usesB || o.B.every((x) => x === 0)) && !broken(o));
  if (!start) {
    outer: for (const A of mats) {
      for (const B of bs) {
        if (!broken(pair(A, B))) {
          start = pair(A, B);
          break outer;
        }
      }
    }
  }
  if (!start) return null;
  const from = start;
  const distance = (o: MatrixPair) =>
    o.A.reduce((s, x, i) => s + Math.abs(x - from.A[i]), 0) + o.B.reduce((s, x, i) => s + Math.abs(x - from.B[i]), 0);
  let answer: MatrixPair | undefined;
  let best = Infinity;
  for (const A of mats) {
    for (const B of bs) {
      const o = pair(A, B);
      if (!broken(o)) continue;
      const d = distance(o);
      if (d < best) {
        best = d;
        answer = o;
      }
    }
  }
  return answer ? { start, answer } : null;
}

// ---------------------------------------------------------------- curves

/** A curve from heights and slopes. Ends get equal slopes; a knot is a corner if its slopes differ. */
function curveOf(ys: number[], left: number[], right: number[] = left): Curve {
  const last = ys.length - 1;
  const knots: Knot[] = ys.map((y, i) => {
    const r = i === 0 || i === last ? left[i] : right[i];
    return { y, leftSlope: left[i], rightSlope: r, mode: left[i] === r ? "smooth" : "corner" };
  });
  return { x0: -3, knots };
}

const FLAT = [0, 0, 0, 0, 0, 0, 0];

/** Curves that are known to break claims about c: the level starts and wins, and a few classics. */
function knownCurves(): Curve[] {
  const corner = (c: Curve, left: number, right: number) => setSlope(setSlope(setMode(c, 3, "corner"), 3, "left", left), 3, "right", right);
  return [
    // Wins of levels 1 to 5.
    setHeight(level1Start(), 6, 3),
    setHeight(level2Start(), 2, -1),
    corner(level3Start(), -1, 0),
    setHeight(level4Start(), 3, -2),
    corner(level5Start(), 1, -1),
    // Classics: a line, a cubic, a V, a tent, a flat line.
    curveOf([-3, -2, -1, 0, 1, 2, 3], [1, 1, 1, 1, 1, 1, 1]),
    curveOf([-3, -1, 0, 0, 0, 1, 3], [3, 1.25, 0.25, 0, 0.25, 1.25, 3]),
    curveOf([3, 2, 1, 0, 1, 2, 3], [-1, -1, -1, -1, 1, 1, 1], [-1, -1, -1, 1, 1, 1, 1]),
    curveOf([0, 1, 2, 3, 2, 1, 0], [1, 1, 1, 1, -1, -1, -1], [1, 1, 1, -1, -1, -1, -1]),
    curveOf(FLAT, FLAT),
  ];
}

/** Starts to try first: gentle curves that usually do not break anything. */
function preferredStarts(): Curve[] {
  return [level3Start(), level2Start(), level1Start(), curveOf(FLAT, FLAT), level5Start(), level4Start()];
}

const quarter = (v: number) => Math.round(v * 4) / 4;
const clamp = (v: number, limit: number) => Math.min(limit, Math.max(-limit, v));

function randomCurve(rng: () => number): Curve {
  const small = rng() < 0.5;
  const pick = (values: number[]) => values[Math.floor(rng() * values.length)];
  const height = () => (small ? pick([-2, -1, 0, 0, 1, 2]) : clamp(quarter(-3 + rng() * 6), LIMITS.y));
  const slope = () => (small ? pick([-1, 0, 0, 1]) : clamp(quarter(-4 + rng() * 8), LIMITS.slope));
  const knot = (): Knot => {
    const smooth = rng() < 0.6;
    const l = slope();
    const r = smooth ? l : slope();
    return { y: height(), leftSlope: l, rightSlope: r, mode: l === r ? "smooth" : "corner" };
  };
  const knots = Array.from({ length: 7 }, knot);
  const style = rng();
  if (style < 0.15 || style >= 0.85) {
    // Odd (style < 0.15) or even (style >= 0.85) around c: mirror the left half.
    const odd = style < 0.15;
    for (let i = 0; i < 3; i++) {
      const k = knots[i];
      knots[6 - i] = odd
        ? { y: -k.y + 0, leftSlope: k.rightSlope, rightSlope: k.leftSlope, mode: k.mode }
        : { y: k.y, leftSlope: -k.rightSlope + 0, rightSlope: -k.leftSlope + 0, mode: k.mode };
    }
    const c = knots[3];
    knots[3] = odd
      ? { y: 0, leftSlope: c.rightSlope, rightSlope: c.rightSlope, mode: "smooth" }
      : { y: c.y, leftSlope: -c.rightSlope + 0, rightSlope: c.rightSlope, mode: c.rightSlope === 0 ? "smooth" : "corner" };
  }
  // The two end knots have one slope each; their modes stay smooth.
  knots[0] = { ...knots[0], rightSlope: knots[0].leftSlope, mode: "smooth" };
  knots[6] = { ...knots[6], leftSlope: knots[6].rightSlope, mode: "smooth" };
  // Mirroring can leave a mode that does not match the slopes.
  const fixed = knots.map((k): Knot => ({ ...k, mode: k.leftSlope === k.rightSlope ? "smooth" : "corner" }));
  return { x0: -3, knots: fixed.map((k) => ({ ...k, y: k.y + 0 })) };
}

function searchCurve(broken: (o: ClaimObject) => boolean): Found | null {
  const rng = seeded(20261217);
  const known = knownCurves();
  const answer = known.find(broken) ?? (() => {
    for (let i = 0; i < RANDOM_CAP; i++) {
      const c = randomCurve(rng);
      if (broken(c)) return c;
    }
    return undefined;
  })();
  if (!answer) return null;
  const start =
    [...preferredStarts(), ...known].find((c) => !broken(c)) ??
    (() => {
      for (let i = 0; i < 2000; i++) {
        const c = randomCurve(rng);
        if (!broken(c)) return c;
      }
      return undefined;
    })();
  return start ? { start, answer } : null;
}

// ---------------------------------------------------------------- entry points

/** An object that breaks the claim and a start that does not, or null if none was found. */
export function findCounterexample(claim: Claim): Found | null {
  const broken = compile(claim);
  if (claim.kind === "series") return searchSeries(broken);
  if (claim.kind === "matrix") return searchMatrix(claim, broken);
  return searchCurve(broken);
}

/** Can the on-screen controls make exactly this object? */
export function isReachable(kind: Kind, object: ClaimObject): boolean {
  if (kind === "series") {
    const s = object as SeriesState;
    return s.p >= 0 && s.p <= P_MAX && Number.isInteger(s.p / P_STEP) && typeof s.alt === "boolean";
  }
  if (kind === "matrix") {
    const m = object as MatrixPair;
    const ok = (M: Mat) => M.length === 4 && M.every((x) => Number.isInteger(x) && Math.abs(x) <= ENTRY_MAX);
    return ok(m.A) && ok(m.B);
  }
  const c = object as Curve;
  if (c.x0 !== -3 || c.knots.length !== 7) return false;
  const onGrid = (v: number, limit: number) => Math.abs(v) <= limit && Number.isInteger(v * 4);
  return c.knots.every((k, i) => {
    const end = i === 0 || i === c.knots.length - 1;
    if (!onGrid(k.y, LIMITS.y) || !onGrid(k.leftSlope, LIMITS.slope) || !onGrid(k.rightSlope, LIMITS.slope)) return false;
    if (k.mode === "smooth" || end) return k.leftSlope === k.rightSlope && k.mode === "smooth";
    return true;
  });
}
