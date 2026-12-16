import { describe, expect, it } from "vitest";
import type { Curve, Knot } from "./curve";
import { highestPoint, level1Start, maxValue } from "./curveLevels";

const knot = (y: number, leftSlope = 0, rightSlope = leftSlope): Knot => ({
  y,
  leftSlope,
  rightSlope,
  mode: leftSlope === rightSlope ? "smooth" : "corner",
});
const curve = (x0: number, ...ks: Knot[]): Curve => ({ x0, knots: ks });

describe("highestPoint", () => {
  it("is c on the level 1 start", () => {
    expect(highestPoint(level1Start())).toEqual({ x: 0, y: 2 });
  });
  it("moves to the far end when that end is raised", () => {
    const c = level1Start();
    c.knots[6] = { ...c.knots[6], y: 3 };
    expect(highestPoint(c)).toEqual({ x: 3, y: 3 });
  });
  it("finds a hump inside a piece, between two knots", () => {
    const c = curve(-2, knot(0), knot(0), knot(0.5), knot(0, 4), knot(0, -4, 0));
    const p = highestPoint(c);
    expect(p.x).toBeCloseTo(1.5, 12);
    expect(p.y).toBeCloseTo(1, 12);
  });
  it("prefers c when another point is exactly as high", () => {
    const c = curve(-2, knot(1), knot(0), knot(1), knot(0), knot(1));
    expect(highestPoint(c)).toEqual({ x: 0, y: 1 });
  });
  it("gives the same height as maxValue", () => {
    const c = curve(-2, knot(0), knot(0), knot(0.5), knot(0, 4), knot(0, -4, 0));
    expect(highestPoint(c).y).toBe(maxValue(c));
  });
});
