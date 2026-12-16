import { describe, expect, it } from "vitest";
import {
  type Curve,
  type Knot,
  checkLevel2,
  checkLevel3,
  evalDf,
  evalF,
  level2Start,
  level3Start,
} from "./curve";

const knot = (y: number, leftSlope: number, rightSlope = leftSlope): Knot => ({
  y,
  leftSlope,
  rightSlope,
  mode: leftSlope === rightSlope ? "smooth" : "corner",
});
const curve = (x0: number, ...ks: Knot[]): Curve => ({ x0, knots: ks });

const cubic = curve(-1, knot(-1, 3), knot(0, 0), knot(1, 3));
const square = curve(-1, knot(1, -2), knot(0, 0), knot(1, 2));
const flat = curve(-1, knot(0, 0), knot(0, 0), knot(0, 0));

describe("level 2", () => {
  it("x^3 breaks it", () => expect(checkLevel2(cubic).broken).toBe(true));
  it("x^2 does not", () => expect(checkLevel2(square).broken).toBe(false));
  it("a flat line does not", () => expect(checkLevel2(flat).broken).toBe(false));
  it("a corner knot with equal slopes counts as smooth", () => {
    const k = { ...knot(0, 0), mode: "corner" as const };
    const c = curve(-1, knot(-1, 3), k, knot(1, 3));
    const r = checkLevel2(c);
    expect(r.lights[0].ok).toBe(true);
    expect(r.broken).toBe(true);
  });
  it("unequal slopes at c do not break it", () => {
    const c = curve(-1, knot(-1, 3), knot(0, -1, 1), knot(1, 3));
    expect(checkLevel2(c).broken).toBe(false);
  });
  it("start object does not break it", () => {
    expect(checkLevel2(level2Start()).broken).toBe(false);
  });
  it("moving y(-1) to -1 on the start object breaks it", () => {
    const c = level2Start();
    c.knots[2] = { ...c.knots[2], y: -1 };
    expect(checkLevel2(c).broken).toBe(true);
  });
});

describe("level 3", () => {
  const abs = curve(-1, knot(1, -1), knot(0, -1, 1), knot(1, 1));
  it("|x| breaks it", () => expect(checkLevel3(abs).broken).toBe(true));
  it("x^2 does not", () => expect(checkLevel3(square).broken).toBe(false));
  it("start object does not break it", () => {
    expect(checkLevel3(level3Start()).broken).toBe(false);
  });
});

describe("evaluation", () => {
  it("matches x^3 between knots", () => {
    for (const x of [-0.75, -0.5, 0.25, 0.5, 0.9]) {
      expect(evalF(cubic, x)).toBeCloseTo(x ** 3, 12);
      expect(evalDf(cubic, x)).toBeCloseTo(3 * x * x, 12);
    }
  });
  it("matches x^2 between knots", () => {
    for (const x of [-0.75, -0.5, 0.25, 0.5, 0.9]) {
      expect(evalF(square, x)).toBeCloseTo(x * x, 12);
      expect(evalDf(square, x)).toBeCloseTo(2 * x, 12);
    }
  });
});
