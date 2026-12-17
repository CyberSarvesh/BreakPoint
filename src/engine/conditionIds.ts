/**
 * The condition ids and labels, with no imports, so the server function can
 * use them too. `conditions.ts` holds the same ids with their tests; a unit
 * test checks the two lists match.
 */
export const CONDITION_IDS = {
  curve: [
    ["continuous", "f is continuous at c"],
    ["strict-local-max", "c is a strict local max"],
    ["local-max", "c is a local max"],
    ["local-min", "c is a local min"],
    ["local-extreme", "c is a local max or min"],
    ["slope-zero", "f\u2032(c) = 0"],
    ["differentiable", "f is differentiable at c"],
    ["highest", "f(c) is the highest value of f"],
    ["ends-equal", "f(\u22123) = f(3)"],
    ["integral-zero", "the integral of f over [\u22123, 3] is 0"],
    ["zero-everywhere", "f is 0 everywhere"],
    ["slope-zero-somewhere", "f\u2032 = 0 somewhere in (\u22123, 3)"],
  ],
  matrix: [
    ["a-zero", "A = 0"],
    ["b-zero", "B = 0"],
    ["a-or-b-zero", "A = 0 or B = 0"],
    ["ab-zero", "AB = 0"],
    ["a-square-zero", "A\u00B2 = 0"],
    ["a-invertible", "A is invertible"],
    ["b-invertible", "B is invertible"],
    ["sum-invertible", "A + B is invertible"],
    ["a-symmetric", "A is symmetric"],
    ["a-det-zero", "det A = 0"],
    ["a-trace-zero", "the trace of A is 0"],
    ["ab-commute", "AB = BA"],
  ],
  series: [
    ["terms-to-zero", "the terms go to 0"],
    ["converges", "the series converges"],
    ["absolutely", "the series converges absolutely"],
    ["squares-converge", "the series of squares converges"],
    ["all-positive", "all the terms are positive"],
    ["alternating", "the signs of the terms alternate"],
  ],
} as const;

export type ClaimKind = keyof typeof CONDITION_IDS;
export const CLAIM_KINDS = Object.keys(CONDITION_IDS) as ClaimKind[];
