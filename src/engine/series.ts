import type { LevelResult } from "./curve";

export const P_MAX = 2.5;
export const P_STEP = 0.25;

/** Snap p to 0.25 and keep it between 0 and 2.5. Never -0. */
export function clampP(p: number): number {
  return Math.min(P_MAX, Math.max(0, Math.round(p / P_STEP) * P_STEP)) + 0;
}

/** For a_n = 1/n^p (or with alternating signs): the terms go to 0 exactly when p > 0. */
export const termsGoToZero = (p: number): boolean => p > 0;

/**
 * The series converges when p > 1, or when p > 0 and the signs alternate.
 * Diverges when p = 0, and when p <= 1 without alternating signs.
 * This is the rule; partial sums are only a picture.
 */
export const converges = (p: number, alt: boolean): boolean => p > 0 && (alt || p > 1);

/** Level 8: if the terms go to 0, the series converges. */
export function checkLevel8(p: number, alt: boolean): LevelResult {
  const zero = termsGoToZero(p);
  const conv = converges(p, alt);
  return {
    lights: [
      { id: "terms", label: "Terms go to 0", ok: zero },
      { id: "converges", label: "Series converges", ok: conv },
    ],
    broken: zero && !conv,
  };
}

/** First `n` partial sums of the series. For drawing only, never for deciding. */
export function partialSums(p: number, alt: boolean, n: number): number[] {
  const out: number[] = [];
  let sum = 0;
  for (const term of terms(p, alt, n)) {
    sum += term;
    out.push(sum);
  }
  return out;
}

/** The first `n` terms, with signs. The first term is always 1. */
export function terms(p: number, alt: boolean, n: number): number[] {
  const out: number[] = [];
  for (let k = 1; k <= n; k++) {
    const size = 1 / k ** p;
    out.push(alt && k % 2 === 0 ? -size : size);
  }
  return out;
}

/** Partial sums of the sizes |a_n|, whatever the signs. Drawing only. */
export const absSums = (p: number, n: number): number[] => partialSums(p, false, n);

/**
 * The sizes |a_n| = 1/n^p add up to a finite number exactly when p > 1.
 * This is the rule; partial sums are only a picture.
 */
export const absConverges = (p: number): boolean => p > 1;

/** Level 10: if the series of a_n converges, then the series of |a_n| converges. */
export function checkLevel10(p: number, alt: boolean): LevelResult {
  const conv = converges(p, alt);
  const abs = absConverges(p);
  return {
    lights: [
      { id: "converges", label: "Series converges", ok: conv },
      { id: "abs", label: "Series of sizes converges", ok: abs },
    ],
    broken: conv && !abs,
  };
}

export type SeriesState = { p: number; alt: boolean };

/** Level 10 start: p = 2, plain signs. Both series converge. */
export const level10Start = (): SeriesState => ({ p: 2, alt: false });

/** Level 8 start: p = 2, plain signs. The series converges. */
export const level8Start = (): SeriesState => ({ p: 2, alt: false });
