import { describe, expect, it } from "vitest";
import type { Curve, Knot } from "./curve";
import { integral, level4Start } from "./curveLevels";

const knot = (y: number, slope: number): Knot => ({
  y,
  leftSlope: slope,
  rightSlope: slope,
  mode: "smooth",
});
const curve = (x0: number, ks: Knot[]): Curve => ({ x0, knots: ks });

describe("integral", () => {
  it("is 12 times smaller than areaTimes12: the level 4 start has area 4", () => {
    expect(integral(level4Start())).toBe(4);
  });
  it("is exactly 0 for y = x on [-3, 3]", () => {
    const line = curve(-3, [-3, -2, -1, 0, 1, 2, 3].map((y) => knot(y, 1)));
    expect(integral(line)).toBe(0);
  });
  it("is 0 for a flat line at 0 and negative below the axis", () => {
    expect(integral(curve(-3, [0, 0, 0, 0, 0, 0, 0].map((y) => knot(y, 0))))).toBe(0);
    expect(integral(curve(-1, [-1, -1, -1].map((y) => knot(y, 0))))).toBe(-2);
  });
});
