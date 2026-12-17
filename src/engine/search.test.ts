import { describe, expect, it } from "vitest";
import { type Claim, LEVEL_CLAIMS, checkClaim, validateClaim } from "./conditions";
import { findCounterexample, isReachable } from "./search";

const claim = (kind: Claim["kind"], assume: string[], then: string): Claim => {
  const c = validateClaim({ kind, assume, then });
  if (!c) throw new Error(`bad test claim ${assume.join("+")} -> ${then}`);
  return c;
};

describe("every level, written as a claim, has a counterexample", () => {
  // All eleven levels fit the registry (level 1 uses "c is a strict local max").
  for (let id = 1; id <= 11; id++) {
    it(`level ${id}: finds an object that breaks it, and a start that does not`, () => {
      const c = LEVEL_CLAIMS[id];
      const found = findCounterexample(c);
      expect(found, `level ${id}`).not.toBeNull();
      expect(checkClaim(c, found!.answer).broken).toBe(true);
      expect(checkClaim(c, found!.start).broken).toBe(false);
      expect(isReachable(c.kind, found!.answer)).toBe(true);
      expect(isReachable(c.kind, found!.start)).toBe(true);
    });
  }
});

describe("true claims have no counterexample", () => {
  it("differentiable and a local max give f'(c) = 0", () => {
    expect(findCounterexample(claim("curve", ["differentiable", "local-max"], "slope-zero"))).toBeNull();
  });
  it("A symmetric and A squared 0 give A = 0", () => {
    expect(findCounterexample(claim("matrix", ["a-symmetric", "a-square-zero"], "a-zero"))).toBeNull();
  });
  it("all terms positive and converges give converges absolutely", () => {
    expect(findCounterexample(claim("series", ["all-positive", "converges"], "absolutely"))).toBeNull();
  });
  it("a conclusion that always holds, and assumptions that cannot both hold", () => {
    expect(findCounterexample(claim("curve", ["differentiable"], "continuous"))).toBeNull();
    expect(findCounterexample(claim("matrix", ["a-zero", "a-invertible"], "b-zero"))).toBeNull();
  });
  it("another true one: absolutely convergent means convergent", () => {
    expect(findCounterexample(claim("series", ["absolutely"], "converges"))).toBeNull();
  });
});

describe("other claims the search should be able to break", () => {
  const broken: [string, Claim][] = [
    ["a local max is not always a strict one: f is 0 somewhere", claim("curve", ["local-max"], "slope-zero")],
    ["matrices that commute with A", claim("matrix", ["a-invertible"], "ab-commute")],
    ["trace zero means A is 0", claim("matrix", ["a-trace-zero"], "a-zero")],
    ["det zero means A is 0", claim("matrix", ["a-det-zero"], "a-zero")],
    ["positive terms alternate", claim("series", ["all-positive"], "alternating")],
    ["terms to zero means absolute", claim("series", ["terms-to-zero"], "absolutely")],
    ["f is 0 somewhere and highest", claim("curve", ["integral-zero"], "local-extreme")],
    // Not in the list of known curves, so this one needs the seeded random search.
    ["zero area and equal ends do not give a flat c", claim("curve", ["integral-zero", "ends-equal"], "slope-zero")],
    ["a flat top does not give a strict one", claim("curve", ["local-max", "ends-equal"], "strict-local-max")],
  ];
  for (const [name, c] of broken) {
    it(name, () => {
      const found = findCounterexample(c);
      expect(found).not.toBeNull();
      expect(checkClaim(c, found!.answer).broken).toBe(true);
      expect(checkClaim(c, found!.start).broken).toBe(false);
      expect(isReachable(c.kind, found!.answer)).toBe(true);
    });
  }
});

describe("the search", () => {
  it("is deterministic", () => {
    const c = claim("curve", ["integral-zero"], "local-extreme");
    expect(JSON.stringify(findCounterexample(c))).toBe(JSON.stringify(findCounterexample(c)));
  });
  it("only varies B when the claim mentions B", () => {
    const found = findCounterexample(claim("matrix", ["a-square-zero"], "a-zero"))!;
    expect((found.answer as { B: number[] }).B).toEqual([0, 0, 0, 0]);
    const both = findCounterexample(claim("matrix", ["ab-zero"], "a-or-b-zero"))!;
    expect((both.answer as { B: number[] }).B).not.toEqual([0, 0, 0, 0]);
  });
  it("keeps matrix entries from -2 to 2, and series on the slider's steps", () => {
    const m = findCounterexample(claim("matrix", ["a-trace-zero"], "a-zero"))!.answer as { A: number[] };
    expect(m.A.every((x) => Number.isInteger(x) && Math.abs(x) <= 2)).toBe(true);
    const s = findCounterexample(claim("series", ["terms-to-zero"], "converges"))!.answer as { p: number };
    expect(s.p * 4).toBe(Math.round(s.p * 4));
  });
});

describe("isReachable", () => {
  it("accepts values the screen controls can make", () => {
    expect(isReachable("series", { p: 1.25, alt: true })).toBe(true);
    expect(isReachable("matrix", { A: [1, 0, 0, 1], B: [-5, 5, 0, 2] })).toBe(true);
  });
  it("rejects values they cannot", () => {
    expect(isReachable("series", { p: 1.1, alt: true })).toBe(false);
    expect(isReachable("series", { p: 3, alt: true })).toBe(false);
    expect(isReachable("matrix", { A: [1.5, 0, 0, 1], B: [0, 0, 0, 0] })).toBe(false);
    expect(isReachable("matrix", { A: [6, 0, 0, 1], B: [0, 0, 0, 0] })).toBe(false);
  });
  it("rejects a curve with a height or slope off the grid or out of range", () => {
    const flat = (y: number, m = 0) => ({ y, leftSlope: m, rightSlope: m, mode: "smooth" as const });
    const curve = (ys: number[], m = 0) => ({ x0: -3, knots: ys.map((y) => flat(y, m)) });
    expect(isReachable("curve", curve([0, 0, 0, 0, 0, 0, 0]))).toBe(true);
    expect(isReachable("curve", curve([0, 0, 0, 3.5, 0, 0, 0]))).toBe(false);
    expect(isReachable("curve", curve([0, 0, 0, 0.3, 0, 0, 0]))).toBe(false);
    expect(isReachable("curve", curve([0, 0, 0, 0, 0, 0, 0], 4.25))).toBe(false);
    expect(isReachable("curve", curve([0, 0, 0, 0, 0, 0]))).toBe(false); // six knots
  });
  it("rejects a smooth knot whose slopes differ, and a corner at an end", () => {
    const base = () => ({
      x0: -3,
      knots: Array.from({ length: 7 }, () => ({ y: 0, leftSlope: 0, rightSlope: 0, mode: "smooth" as const })),
    });
    const a = base();
    a.knots[3] = { ...a.knots[3], leftSlope: 1 };
    expect(isReachable("curve", a)).toBe(false);
    a.knots[3] = { ...a.knots[3], mode: "corner" as never };
    expect(isReachable("curve", a)).toBe(true);
    const b = base();
    b.knots[0] = { ...b.knots[0], rightSlope: 1, mode: "corner" as never };
    expect(isReachable("curve", b)).toBe(false);
  });
});
