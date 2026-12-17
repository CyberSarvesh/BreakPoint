import type { LevelResult } from "./curve";

/** A 2x2 matrix [[a, b], [c, d]] stored as [a, b, c, d]. Whole numbers only. */
export type Mat = [number, number, number, number];

export const ENTRY_MAX = 5;

export const mul = (A: Mat, B: Mat): Mat => [
  A[0] * B[0] + A[1] * B[2],
  A[0] * B[1] + A[1] * B[3],
  A[2] * B[0] + A[3] * B[2],
  A[2] * B[1] + A[3] * B[3],
];

export const add = (A: Mat, B: Mat): Mat => [A[0] + B[0], A[1] + B[1], A[2] + B[2], A[3] + B[3]];

export const det = (A: Mat): number => A[0] * A[3] - A[1] * A[2];

const isZero = (A: Mat): boolean => A.every((x) => x === 0);

/** Round to a whole number and keep it between -5 and 5. Never -0. */
export function clampEntry(v: number): number {
  return Math.min(ENTRY_MAX, Math.max(-ENTRY_MAX, Math.round(v))) + 0;
}

export function setEntry(A: Mat, i: number, v: number): Mat {
  const out: Mat = [...A];
  out[i] = clampEntry(v);
  return out;
}

/**
 * Where the corners of the unit square go. The matrix sends (1, 0) to
 * (a, c) and (0, 1) to (b, d). Corners in order: origin, e1, e1 + e2, e2.
 */
export function squareImage(A: Mat): [number, number][] {
  return [
    [0, 0],
    [A[0], A[2]],
    [A[0] + A[1], A[2] + A[3]],
    [A[1], A[3]],
  ];
}

/** How far a picture must reach to show the whole shape; at least 5. */
export const squareExtent = (A: Mat): number =>
  Math.max(ENTRY_MAX, ...squareImage(A).flat().map(Math.abs));

/** Level 6: if AB = 0, then A = 0 or B = 0. */
export function checkLevel6(A: Mat, B: Mat): LevelResult {
  const product0 = isZero(mul(A, B));
  const conclusion = isZero(A) || isZero(B);
  return {
    lights: [
      { id: "product", label: "AB = 0", ok: product0 },
      { id: "either", label: "A = 0 or B = 0", ok: conclusion },
    ],
    broken: product0 && !conclusion,
  };
}

/** Level 7: if A and B are invertible, so is A + B. */
export function checkLevel7(A: Mat, B: Mat): LevelResult {
  const a = det(A) !== 0;
  const b = det(B) !== 0;
  const sum = det(add(A, B)) !== 0;
  return {
    lights: [
      { id: "a", label: "A is invertible", ok: a },
      { id: "b", label: "B is invertible", ok: b },
      { id: "sum", label: "A + B is invertible", ok: sum },
    ],
    broken: a && b && !sum,
  };
}

/** Level 9: if A squared is 0, then A = 0. */
export function checkLevel9(A: Mat): LevelResult {
  const squareZero = isZero(mul(A, A));
  const zero = isZero(A);
  return {
    lights: [
      { id: "square", label: "A\u00B2 = 0", ok: squareZero },
      { id: "zero", label: "A = 0", ok: zero },
    ],
    broken: squareZero && !zero,
  };
}

/** Level 9 start: the identity, whose square is not 0. */
export const level9Start = (): Mat => [1, 0, 0, 1];

/** Level 6 start: both matrices are the identity, so AB is not 0. */
export const level6Start = (): [Mat, Mat] => [
  [1, 0, 0, 1],
  [1, 0, 0, 1],
];

/** Level 7 start: both matrices are the identity, so A + B is invertible. */
export const level7Start = (): [Mat, Mat] => [
  [1, 0, 0, 1],
  [1, 0, 0, 1],
];
