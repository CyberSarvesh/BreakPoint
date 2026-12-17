import { type Curve, besideC, cIndex, isLocalMax, isLocalMin, isSmoothAtC } from "./curve";
import {
  SLOPE_FLOOR,
  areaTimes12,
  isZeroEverywhere,
  maxValue,
  slopeSurvey,
} from "./curveLevels";
import { type Mat, add, det, mul } from "./matrix";
import {
  type SeriesState,
  absConverges,
  converges,
  squaresConverge,
  termsGoToZero,
} from "./series";

/**
 * The fixed list of conditions a typed claim can be built from. The AI may only
 * pick ids from here; every test is an exact engine check, so only the engine
 * decides whether a claim is broken.
 */

export type Kind = "curve" | "matrix" | "series";

/** Two matrices. Claims about one matrix leave B alone. */
export type MatrixPair = { A: Mat; B: Mat };

export type Condition<T> = {
  id: string;
  label: string;
  test: (object: T) => boolean;
  /** A stricter check for when this is an assumption, if "test" gives the benefit of the doubt. */
  assumed?: (object: T) => boolean;
  /** True if the test looks at B, so a search must vary B too. */
  usesB?: boolean;
};

const zero = (M: Mat) => M.every((x) => x === 0);
const same = (X: Mat, Y: Mat) => X.every((x, i) => x === Y[i]);

export const curveConditions: Condition<Curve>[] = [
  { id: "continuous", label: "f is continuous at c", test: () => true },
  {
    id: "strict-local-max",
    label: "c is a strict local max",
    test: (f) => {
      const { left, right } = besideC(f);
      return left === -1 && right === -1;
    },
  },
  { id: "local-max", label: "c is a local max", test: isLocalMax },
  { id: "local-min", label: "c is a local min", test: isLocalMin },
  {
    id: "local-extreme",
    label: "c is a local max or min",
    test: (f) => isLocalMax(f) || isLocalMin(f),
  },
  {
    id: "slope-zero",
    label: "f\u2032(c) = 0",
    test: (f) => isSmoothAtC(f) && f.knots[cIndex(f)].rightSlope === 0,
  },
  { id: "differentiable", label: "f is differentiable at c", test: isSmoothAtC },
  {
    id: "highest",
    label: "f(c) is the highest value of f",
    test: (f) => maxValue(f) <= f.knots[cIndex(f)].y + 1e-9,
  },
  {
    id: "ends-equal",
    label: "f(\u22123) = f(3)",
    test: (f) => f.knots[0].y === f.knots[f.knots.length - 1].y,
  },
  { id: "integral-zero", label: "the integral of f over [\u22123, 3] is 0", test: (f) => areaTimes12(f) === 0 },
  { id: "zero-everywhere", label: "f is 0 everywhere", test: isZeroEverywhere },
  {
    id: "slope-zero-somewhere",
    label: "f\u2032 = 0 somewhere in (\u22123, 3)",
    // A slope that only gets close to 0 is "too close to call", so it is not
    // used to say this is false. As an assumption it must really be 0.
    assumed: (f) => slopeSurvey(f).zero,
    test: (f) => {
      const { zero: hits, minAbs } = slopeSurvey(f);
      return hits || minAbs < SLOPE_FLOOR;
    },
  },
];

export const matrixConditions: Condition<MatrixPair>[] = [
  { id: "a-zero", label: "A = 0", test: ({ A }) => zero(A) },
  { id: "b-zero", label: "B = 0", test: ({ B }) => zero(B), usesB: true },
  { id: "a-or-b-zero", label: "A = 0 or B = 0", test: ({ A, B }) => zero(A) || zero(B), usesB: true },
  { id: "ab-zero", label: "AB = 0", test: ({ A, B }) => zero(mul(A, B)), usesB: true },
  { id: "a-square-zero", label: "A\u00B2 = 0", test: ({ A }) => zero(mul(A, A)) },
  { id: "a-invertible", label: "A is invertible", test: ({ A }) => det(A) !== 0 },
  { id: "b-invertible", label: "B is invertible", test: ({ B }) => det(B) !== 0, usesB: true },
  {
    id: "sum-invertible",
    label: "A + B is invertible",
    test: ({ A, B }) => det(add(A, B)) !== 0,
    usesB: true,
  },
  { id: "a-symmetric", label: "A is symmetric", test: ({ A }) => A[1] === A[2] },
  { id: "a-det-zero", label: "det A = 0", test: ({ A }) => det(A) === 0 },
  { id: "a-trace-zero", label: "the trace of A is 0", test: ({ A }) => A[0] + A[3] === 0 },
  { id: "ab-commute", label: "AB = BA", test: ({ A, B }) => same(mul(A, B), mul(B, A)), usesB: true },
];

export const seriesConditions: Condition<SeriesState>[] = [
  { id: "terms-to-zero", label: "the terms go to 0", test: ({ p }) => termsGoToZero(p) },
  { id: "converges", label: "the series converges", test: ({ p, alt }) => converges(p, alt) },
  { id: "absolutely", label: "the series converges absolutely", test: ({ p }) => absConverges(p) },
  { id: "squares-converge", label: "the series of squares converges", test: ({ p }) => squaresConverge(p) },
  { id: "all-positive", label: "all the terms are positive", test: ({ alt }) => !alt },
  { id: "alternating", label: "the signs of the terms alternate", test: ({ alt }) => alt },
];

export const CONDITIONS = {
  curve: curveConditions,
  matrix: matrixConditions,
  series: seriesConditions,
} as const;

export type Claim = { kind: Kind; assume: string[]; then: string };

export type ClaimObject = Curve | MatrixPair | SeriesState;

const KINDS: readonly Kind[] = ["curve", "matrix", "series"];

/** The condition with this id for this kind, or undefined. Safe for any string. */
export function findCondition(kind: Kind, id: string): Condition<never> | undefined {
  return (CONDITIONS[kind] as readonly Condition<never>[]).find((c) => c.id === id);
}

/**
 * Is this value exactly {kind, assume, then} with ids from the registry? One or
 * two different assumptions, and a conclusion that is not one of them.
 * Anything else, including extra keys, gives null.
 */
export function validateClaim(value: unknown): Claim | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
  const keys = Object.keys(value).sort();
  if (keys.join(",") !== "assume,kind,then") return null;
  const { kind, assume, then } = value as Record<string, unknown>;
  if (typeof kind !== "string" || !KINDS.includes(kind as Kind)) return null;
  if (!Array.isArray(assume) || assume.length < 1 || assume.length > 2) return null;
  if (typeof then !== "string") return null;
  const ids: string[] = [];
  for (const id of assume) {
    if (typeof id !== "string" || !findCondition(kind as Kind, id)) return null;
    ids.push(id);
  }
  if (new Set(ids).size !== ids.length) return null;
  if (!findCondition(kind as Kind, then) || ids.includes(then)) return null;
  return { kind: kind as Kind, assume: ids, then };
}

/** "If X and Y, then Z." built from the registry's own labels. */
export function sentence(claim: Claim): string {
  const label = (id: string) => findCondition(claim.kind, id)?.label ?? id;
  return `If ${claim.assume.map(label).join(" and ")}, then ${label(claim.then)}.`;
}

/** Does this claim use B anywhere? Then a search has to vary both matrices. */
export function claimUsesB(claim: Claim): boolean {
  if (claim.kind !== "matrix") return false;
  return [...claim.assume, claim.then].some((id) => (findCondition("matrix", id) as Condition<never>)?.usesB);
}

/** Broken = every assumption true and the conclusion false. */
export function checkClaim(
  claim: Claim,
  object: ClaimObject,
): { broken: boolean; assumptions: boolean[]; conclusion: boolean } {
  const find = (id: string) => findCondition(claim.kind, id) as unknown as Condition<ClaimObject>;
  const assumptions = claim.assume.map((id) => (find(id).assumed ?? find(id).test)(object));
  const conclusion = find(claim.then).test(object);
  return { broken: assumptions.every(Boolean) && !conclusion, assumptions, conclusion };
}

/** The eleven levels, written as claims. Used for examples and for tests. */
export const LEVEL_CLAIMS: Record<number, Claim> = {
  1: { kind: "curve", assume: ["strict-local-max"], then: "highest" },
  2: { kind: "curve", assume: ["slope-zero"], then: "local-extreme" },
  3: { kind: "curve", assume: ["continuous"], then: "differentiable" },
  4: { kind: "curve", assume: ["integral-zero"], then: "zero-everywhere" },
  5: { kind: "curve", assume: ["continuous", "ends-equal"], then: "slope-zero-somewhere" },
  6: { kind: "matrix", assume: ["ab-zero"], then: "a-or-b-zero" },
  7: { kind: "matrix", assume: ["a-invertible", "b-invertible"], then: "sum-invertible" },
  8: { kind: "series", assume: ["terms-to-zero"], then: "converges" },
  9: { kind: "matrix", assume: ["a-square-zero"], then: "a-zero" },
  10: { kind: "series", assume: ["converges"], then: "absolutely" },
  11: { kind: "series", assume: ["converges"], then: "squares-converge" },
};
