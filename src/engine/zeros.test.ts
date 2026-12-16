import { describe, expect, it } from "vitest";
import type { Curve, Knot } from "./curve";
import { level5Start, slopeSurvey, slopeZeros } from "./curveLevels";

const knot = (y: number, leftSlope = 0, rightSlope = leftSlope): Knot => ({
  y,
  leftSlope,
  rightSlope,
  mode: leftSlope === rightSlope ? "smooth" : "corner",
});
const curve = (x0: number, ...ks: Knot[]): Curve => ({ x0, knots: ks });

describe("slopeZeros", () => {
  it("finds the smooth top of the level 5 start", () => {
    expect(slopeZeros(level5Start())).toEqual([{ from: 0, to: 0 }]);
  });
  it("finds none on a tent with a corner at the top", () => {
    const tent = curve(
      -3,
      knot(0, 1),
      knot(1, 1),
      knot(2, 1),
      knot(3, 1, -1),
      knot(2, -1),
      knot(1, -1),
      knot(0, -1),
    );
    expect(slopeZeros(tent)).toEqual([]);
  });
  it("finds zeros inside a piece, away from the knots", () => {
    // Each piece rises with slope 2 and falls with slope -2: f' = 2 - 4t.
    const c = curve(-1, knot(0, 2, 2), knot(0, -2, 2), knot(0, -2, -2));
    expect(slopeZeros(c)).toEqual([
      { from: -0.5, to: -0.5 },
      { from: 0.5, to: 0.5 },
    ]);
  });
  it("reports a flat stretch as a range", () => {
    const c = curve(-1, knot(0, 1, 1), knot(1, 1, 0), knot(1, 0, 0), knot(0, -1, -1));
    expect(slopeZeros(c)).toContainEqual({ from: 0, to: 1 });
  });
  it("does not count a corner where one side has slope 0", () => {
    const c = curve(-1, knot(0, 2, 2), knot(1, 0, -2), knot(0, -2, -2));
    expect(slopeZeros(c)).toEqual([]);
  });
  it("does not count the two ends of the interval", () => {
    const c = curve(-1, knot(0, 0, 0), knot(1, 1, -1), knot(0, 0, 0));
    expect(slopeZeros(c).filter((z) => z.from <= -1 || z.to >= 1)).toEqual([]);
  });
  it("is listed from left to right", () => {
    const c = curve(-2, knot(0, 0), knot(1, 0), knot(0, 0), knot(1, 0), knot(0, 0));
    const xs = slopeZeros(c).map((z) => z.from);
    expect(xs).toEqual([...xs].sort((a, b) => a - b));
  });
});

describe("slopeZeros agrees with the light on f' = 0", () => {
  it("on 3000 random curves", () => {
    let seed = 12345;
    const rnd = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
    const pick = (lo: number, hi: number) => lo + Math.round((rnd() * (hi - lo)) / 0.25) * 0.25;
    for (let n = 0; n < 3000; n++) {
      const knots = Array.from({ length: 7 }, () => {
        const smooth = rnd() < 0.6;
        const l = pick(-2, 2);
        return knot(pick(-3, 3), l, smooth ? l : pick(-2, 2));
      });
      const c = curve(-3, ...knots);
      expect(slopeZeros(c).length > 0, JSON.stringify(c)).toBe(slopeSurvey(c).zero);
    }
  });
});
