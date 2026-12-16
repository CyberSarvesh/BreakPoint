import { describe, expect, it } from "vitest";
import type { Curve, Knot } from "./curve";
import { checkLevel1, checkLevel4, level1Start, level4Start } from "./curveLevels";

const knot = (y: number, leftSlope = 0, rightSlope = leftSlope): Knot => ({
  y,
  leftSlope,
  rightSlope,
  mode: leftSlope === rightSlope ? "smooth" : "corner",
});
const curve = (x0: number, ...ks: Knot[]): Curve => ({ x0, knots: ks });
const flatCurve = (x0: number, ys: number[]) => curve(x0, ...ys.map((y) => knot(y)));

describe("level 1", () => {
  it("start does not break it", () => {
    expect(checkLevel1(level1Start()).broken).toBe(false);
  });
  it("start has a strict local max that is the highest point", () => {
    const r = checkLevel1(level1Start());
    expect(r.lights.map((l) => l.ok)).toEqual([true, true]);
  });
  it("a strict local max with a higher point elsewhere breaks it", () => {
    expect(checkLevel1(flatCurve(-2, [0, 0, 1, 0, 3])).broken).toBe(true);
  });
  it("raising the far end of the start object breaks it", () => {
    const c = level1Start();
    c.knots[6] = { ...c.knots[6], y: 3 };
    expect(checkLevel1(c).broken).toBe(true);
  });
  it("finds a hump inside a piece that is higher than every knot", () => {
    // y(c) = 0.5, neighbours 0, but the piece from x = 1 to 2 swells to 1.
    const c = curve(-2, knot(0), knot(0), knot(0.5), knot(0, 4), knot(0));
    c.knots[4] = knot(0, -4, 0);
    expect(checkLevel1(c).broken).toBe(true);
  });
  it("a flat top is not a strict local max, so it is not broken", () => {
    const r = checkLevel1(flatCurve(-2, [0, 1, 1, 1, 3]));
    expect(r.lights[0].ok).toBe(false);
    expect(r.broken).toBe(false);
  });
  it("a valley is not a strict local max", () => {
    expect(checkLevel1(flatCurve(-2, [3, 1, 0, 1, 3])).broken).toBe(false);
  });
});

describe("level 4", () => {
  const line = curve(-3, ...[-3, -2, -1, 0, 1, 2, 3].map((y) => knot(y, 1)));
  const parabola = curve(-3, ...[-3, -2, -1, 0, 1, 2, 3].map((x) => knot(x * x, 2 * x)));
  const zero = flatCurve(-3, [0, 0, 0, 0, 0, 0, 0]);

  it("y = x breaks it", () => expect(checkLevel4(line).broken).toBe(true));
  it("y = 0 does not", () => expect(checkLevel4(zero).broken).toBe(false));
  it("y = x^2 does not", () => expect(checkLevel4(parabola).broken).toBe(false));
  it("start does not break it", () => {
    expect(checkLevel4(level4Start()).broken).toBe(false);
  });
  it("start has area that is not 0", () => {
    expect(checkLevel4(level4Start()).lights[0].ok).toBe(false);
  });
  it("lowering the middle knot of the start to -2 breaks it", () => {
    const c = level4Start();
    c.knots[3] = { ...c.knots[3], y: -2 };
    expect(checkLevel4(c).broken).toBe(true);
  });
  it("area 0 from slopes alone still counts as not zero everywhere", () => {
    // y = 0 at every knot, but slopes differ: the integral is exactly 0.
    const c = curve(-3, ...[0, 0, 0, 0, 0, 0, 0].map(() => knot(0, 1)));
    expect(checkLevel4(c).broken).toBe(true);
  });
  it("ignores the two unused outer slopes", () => {
    const c = flatCurve(-3, [0, 0, 0, 0, 0, 0, 0]);
    c.knots[0] = { ...c.knots[0], leftSlope: 4 };
    c.knots[6] = { ...c.knots[6], rightSlope: -4 };
    expect(checkLevel4(c).lights[1].ok).toBe(true);
    expect(checkLevel4(c).broken).toBe(false);
  });
});
