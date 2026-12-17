import { describe, expect, it } from "vitest";
import {
  CONDITIONS,
  LEVEL_CLAIMS,
  type Claim,
  checkClaim,
  sentence,
  validateClaim,
} from "./conditions";
import { level2Start, level3Start } from "./curve";
import { level1Start, level4Start, level5Start } from "./curveLevels";
import { setHeight, setMode, setSlope } from "./edit";
import { type Mat } from "./matrix";
import { level10Start, level11Start, level8Start } from "./series";

const matrixClaim = (assume: string[], then: string): Claim => ({ kind: "matrix", assume, then });
const seriesClaim = (assume: string[], then: string): Claim => ({ kind: "series", assume, then });
const pair = (A: Mat, B: Mat = [0, 0, 0, 0]) => ({ A, B });

describe("the registry", () => {
  it("has unique, plain ids and a label for every condition", () => {
    for (const kind of ["curve", "matrix", "series"] as const) {
      const ids = CONDITIONS[kind].map((c) => c.id);
      expect(new Set(ids).size, kind).toBe(ids.length);
      for (const c of CONDITIONS[kind]) {
        expect(c.id).toMatch(/^[a-z]+(-[a-z]+)*$/);
        expect(c.label.length).toBeGreaterThan(3);
      }
    }
  });
  it("lists the conditions that were asked for", () => {
    expect(CONDITIONS.matrix.map((c) => c.id)).toEqual([
      "a-zero",
      "b-zero",
      "a-or-b-zero",
      "ab-zero",
      "a-square-zero",
      "a-invertible",
      "b-invertible",
      "sum-invertible",
      "a-symmetric",
      "a-det-zero",
      "a-trace-zero",
      "ab-commute",
    ]);
    expect(CONDITIONS.series.map((c) => c.id)).toEqual([
      "terms-to-zero",
      "converges",
      "absolutely",
      "squares-converge",
      "all-positive",
      "alternating",
    ]);
    expect(CONDITIONS.curve.map((c) => c.id)).toEqual(
      expect.arrayContaining([
        "continuous",
        "local-max",
        "local-min",
        "local-extreme",
        "slope-zero",
        "differentiable",
        "highest",
        "ends-equal",
        "integral-zero",
        "zero-everywhere",
        "slope-zero-somewhere",
      ]),
    );
  });
});

describe("curve conditions", () => {
  const test = (id: string, curve = level2Start()) =>
    CONDITIONS.curve.find((c) => c.id === id)!.test(curve);
  it("continuous always holds", () => {
    expect(test("continuous")).toBe(true);
    expect(test("continuous", level5Start())).toBe(true);
  });
  it("local min, max and extreme on the level 2 valley", () => {
    expect(test("local-min")).toBe(true);
    expect(test("local-max")).toBe(false);
    expect(test("local-extreme")).toBe(true);
    const x3 = setHeight(level2Start(), 2, -1);
    expect(test("local-extreme", x3)).toBe(false);
    expect(test("slope-zero", x3)).toBe(true);
  });
  it("differentiable is the exact smoothness test, so a corner is not", () => {
    expect(test("differentiable", level3Start())).toBe(true);
    const corner = setSlope(setMode(level3Start(), 3, "corner"), 3, "left", -1);
    expect(test("differentiable", corner)).toBe(false);
    expect(test("slope-zero", corner)).toBe(false);
  });
  it("highest, strict local max", () => {
    expect(test("highest", level1Start())).toBe(true);
    expect(test("strict-local-max", level1Start())).toBe(true);
    const raised = setHeight(level1Start(), 6, 3);
    expect(test("highest", raised)).toBe(false);
    expect(test("strict-local-max", raised)).toBe(true);
  });
  it("integral zero, zero everywhere, ends equal", () => {
    expect(test("integral-zero", level4Start())).toBe(false);
    expect(test("integral-zero", setHeight(level4Start(), 3, -2))).toBe(true);
    expect(test("zero-everywhere", setHeight(level4Start(), 3, -2))).toBe(false);
    expect(test("ends-equal", level5Start())).toBe(true);
    expect(test("ends-equal", level1Start())).toBe(true);
    expect(test("ends-equal", setHeight(level5Start(), 6, 1))).toBe(false);
  });
  it("f' = 0 somewhere holds on the hill and fails on a tent", () => {
    expect(test("slope-zero-somewhere", level5Start())).toBe(true);
    const tent = setSlope(setSlope(setMode(level5Start(), 3, "corner"), 3, "left", 1), 3, "right", -1);
    expect(test("slope-zero-somewhere", tent)).toBe(false);
  });
  it("f' = 0 somewhere is not called false when the slope is only too close to call", () => {
    // Corner at the top with left slope 0: slope never exactly 0, but not clearly away from it.
    const close = setSlope(setSlope(setMode(level5Start(), 3, "corner"), 3, "left", 0), 3, "right", -1);
    expect(test("slope-zero-somewhere", close)).toBe(true);
  });
});

describe("matrix conditions", () => {
  const test = (id: string, A: Mat, B: Mat = [0, 0, 0, 0]) =>
    CONDITIONS.matrix.find((c) => c.id === id)!.test(pair(A, B));
  it("zero tests", () => {
    expect(test("a-zero", [0, 0, 0, 0])).toBe(true);
    expect(test("a-zero", [1, 0, 0, 0])).toBe(false);
    expect(test("b-zero", [1, 0, 0, 0], [0, 0, 0, 0])).toBe(true);
    expect(test("a-or-b-zero", [1, 0, 0, 0], [0, 0, 0, 1])).toBe(false);
    expect(test("a-or-b-zero", [1, 0, 0, 0], [0, 0, 0, 0])).toBe(true);
  });
  it("products and squares", () => {
    expect(test("ab-zero", [1, 0, 0, 0], [0, 0, 0, 1])).toBe(true);
    expect(test("ab-zero", [1, 0, 0, 1], [1, 0, 0, 1])).toBe(false);
    expect(test("a-square-zero", [0, 1, 0, 0])).toBe(true);
    expect(test("a-square-zero", [1, 0, 0, 1])).toBe(false);
  });
  it("invertible, determinant, trace", () => {
    expect(test("a-invertible", [1, 0, 0, 1])).toBe(true);
    expect(test("a-invertible", [1, 1, 1, 1])).toBe(false);
    expect(test("b-invertible", [0, 0, 0, 0], [2, 0, 0, 3])).toBe(true);
    expect(test("sum-invertible", [1, 0, 0, 1], [-1, 0, 0, -1])).toBe(false);
    expect(test("sum-invertible", [1, 0, 0, 1], [1, 0, 0, 1])).toBe(true);
    expect(test("a-det-zero", [1, 1, 1, 1])).toBe(true);
    expect(test("a-trace-zero", [1, 2, 3, -1])).toBe(true);
    expect(test("a-trace-zero", [1, 0, 0, 1])).toBe(false);
  });
  it("symmetric and commuting", () => {
    expect(test("a-symmetric", [1, 2, 2, 3])).toBe(true);
    expect(test("a-symmetric", [1, 2, 3, 3])).toBe(false);
    expect(test("ab-commute", [1, 0, 0, 1], [1, 2, 3, 4])).toBe(true);
    expect(test("ab-commute", [0, 1, 0, 0], [0, 0, 1, 0])).toBe(false);
  });
});

describe("series conditions", () => {
  const test = (id: string, p: number, alt: boolean) =>
    CONDITIONS.series.find((c) => c.id === id)!.test({ p, alt });
  it("follow the rules on p and the switch", () => {
    expect(test("terms-to-zero", 0, false)).toBe(false);
    expect(test("terms-to-zero", 0.25, false)).toBe(true);
    expect(test("converges", 1, false)).toBe(false);
    expect(test("converges", 1, true)).toBe(true);
    expect(test("absolutely", 1, true)).toBe(false);
    expect(test("absolutely", 1.25, true)).toBe(true);
    expect(test("squares-converge", 0.5, true)).toBe(false);
    expect(test("squares-converge", 0.75, true)).toBe(true);
    expect(test("all-positive", 2, false)).toBe(true);
    expect(test("all-positive", 2, true)).toBe(false);
    expect(test("alternating", 2, true)).toBe(true);
    expect(test("alternating", 2, false)).toBe(false);
  });
});

describe("validateClaim", () => {
  it("accepts a good claim and returns it", () => {
    const c = { kind: "matrix", assume: ["ab-zero"], then: "a-or-b-zero" };
    expect(validateClaim(c)).toEqual(c);
    expect(validateClaim({ kind: "series", assume: ["converges", "alternating"], then: "absolutely" })).not.toBeNull();
  });
  it("rejects anything that is not exactly kind, assume and then", () => {
    for (const bad of [
      null,
      undefined,
      "x",
      42,
      [],
      {},
      { kind: "curve" },
      { kind: "curve", assume: ["continuous"] },
      { kind: "none", assume: [], then: "" },
      { kind: "curve", assume: ["continuous"], then: "differentiable", extra: 1 },
      { kind: "plane", assume: ["continuous"], then: "differentiable" },
    ])
      expect(validateClaim(bad), JSON.stringify(bad)).toBeNull();
  });
  it("rejects ids that are not in the registry for that kind", () => {
    expect(validateClaim({ kind: "curve", assume: ["ab-zero"], then: "differentiable" })).toBeNull();
    expect(validateClaim({ kind: "curve", assume: ["continuous"], then: "made-up" })).toBeNull();
    expect(validateClaim({ kind: "series", assume: ["__proto__"], then: "converges" })).toBeNull();
    expect(validateClaim({ kind: "series", assume: ["constructor"], then: "converges" })).toBeNull();
  });
  it("needs one or two assumptions, all different, and a conclusion that is not one of them", () => {
    expect(validateClaim({ kind: "curve", assume: [], then: "differentiable" })).toBeNull();
    expect(
      validateClaim({ kind: "curve", assume: ["continuous", "ends-equal", "highest"], then: "differentiable" }),
    ).toBeNull();
    expect(validateClaim({ kind: "curve", assume: ["continuous", "continuous"], then: "differentiable" })).toBeNull();
    expect(validateClaim({ kind: "curve", assume: ["continuous"], then: "continuous" })).toBeNull();
    expect(validateClaim({ kind: "curve", assume: ["continuous", "ends-equal"], then: "ends-equal" })).toBeNull();
  });
  it("rejects non-string ids", () => {
    expect(validateClaim({ kind: "curve", assume: [1], then: "differentiable" })).toBeNull();
    expect(validateClaim({ kind: "curve", assume: "continuous", then: "differentiable" })).toBeNull();
    expect(validateClaim({ kind: "curve", assume: ["continuous"], then: 3 })).toBeNull();
  });
});

describe("sentence", () => {
  it("builds the reading from registry labels", () => {
    expect(sentence(matrixClaim(["ab-zero"], "a-or-b-zero"))).toBe("If AB = 0, then A = 0 or B = 0.");
    expect(sentence(matrixClaim(["a-invertible", "b-invertible"], "sum-invertible"))).toBe(
      "If A is invertible and B is invertible, then A + B is invertible.",
    );
  });
});

describe("checkClaim", () => {
  it("is broken only when every assumption holds and the conclusion fails", () => {
    const claim = seriesClaim(["terms-to-zero"], "converges");
    expect(checkClaim(claim, { p: 1, alt: false })).toEqual({
      broken: true,
      assumptions: [true],
      conclusion: false,
    });
    expect(checkClaim(claim, { p: 2, alt: false }).broken).toBe(false);
    expect(checkClaim(claim, { p: 0, alt: false }).broken).toBe(false);
  });
  it("needs both assumptions when there are two", () => {
    const claim = matrixClaim(["a-invertible", "b-invertible"], "sum-invertible");
    expect(checkClaim(claim, pair([1, 0, 0, 1], [-1, 0, 0, -1])).broken).toBe(true);
    expect(checkClaim(claim, pair([1, 0, 0, 1], [0, 0, 0, 0])).broken).toBe(false);
  });
});

describe("the eleven levels written as claims", () => {
  const wins: Record<number, unknown> = {
    1: setHeight(level1Start(), 6, 3),
    2: setHeight(level2Start(), 2, -1),
    3: setSlope(setMode(level3Start(), 3, "corner"), 3, "left", -1),
    4: setHeight(level4Start(), 3, -2),
    5: setSlope(setSlope(setMode(level5Start(), 3, "corner"), 3, "left", 1), 3, "right", -1),
    6: pair([1, 0, 0, 0], [0, 0, 0, 1]),
    7: pair([1, 0, 0, 1], [-1, 0, 0, -1]),
    8: { p: 1, alt: false },
    9: pair([0, 1, 0, 0]),
    10: { p: 1, alt: true },
    11: { p: 0.5, alt: true },
  };
  const starts: Record<number, unknown> = {
    1: level1Start(),
    2: level2Start(),
    3: level3Start(),
    4: level4Start(),
    5: level5Start(),
    6: pair([1, 0, 0, 1], [1, 0, 0, 1]),
    7: pair([1, 0, 0, 1], [1, 0, 0, 1]),
    8: level8Start(),
    9: pair([1, 0, 0, 1]),
    10: level10Start(),
    11: level11Start(),
  };
  for (let id = 1; id <= 11; id++) {
    it(`level ${id}: the claim is valid, its win breaks it and its start does not`, () => {
      const claim = LEVEL_CLAIMS[id];
      expect(validateClaim(claim)).toEqual(claim);
      expect(checkClaim(claim, wins[id] as never).broken).toBe(true);
      expect(checkClaim(claim, starts[id] as never).broken).toBe(false);
    });
  }
});
