import { describe, expect, it } from "vitest";
import type { Curve, Knot } from "./curve";
import { checkLevel5, level5Start } from "./curveLevels";
import { setMode, setSlope } from "./edit";

const knot = (y: number, leftSlope = 0, rightSlope = leftSlope): Knot => ({
  y,
  leftSlope,
  rightSlope,
  mode: leftSlope === rightSlope ? "smooth" : "corner",
});
const curve = (x0: number, ...ks: Knot[]): Curve => ({ x0, knots: ks });

// y = 0, 1, 2, 3, 2, 1, 0 with straight sides and a pointed top.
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

describe("level 5", () => {
  it("a tent with straight sides breaks it", () => {
    const r = checkLevel5(tent);
    expect(r.broken).toBe(true);
    expect(r.note).toBeUndefined();
  });
  it("a smooth hill does not", () => {
    const hill = curve(-3, ...[0, 1, 2, 3, 2, 1, 0].map((y) => knot(y)));
    expect(checkLevel5(hill).broken).toBe(false);
  });
  it("the start (a hill with slope 0 at the top) does not break it", () => {
    const r = checkLevel5(level5Start());
    expect(r.broken).toBe(false);
    expect(r.lights.map((l) => l.ok)).toEqual([true, true]);
  });
  it("the start breaks after: corner at c, left slope 1, right slope -1", () => {
    let c = setMode(level5Start(), 3, "corner");
    c = setSlope(c, 3, "left", 1);
    c = setSlope(c, 3, "right", -1);
    expect(checkLevel5(c).broken).toBe(true);
  });
  it("different end heights do not break it", () => {
    const c = curve(-1, knot(0, 1), knot(1, 1), knot(2, 1));
    const r = checkLevel5(c);
    expect(r.lights[0].ok).toBe(false);
    expect(r.broken).toBe(false);
  });
  it("a zero inside a piece, away from the knots, is found", () => {
    // Slope goes from +2 down to -2 inside each piece; knot 1 is a corner.
    const c = curve(-1, knot(0, 2, 2), knot(0, -2, 2), knot(0, -2, -2));
    expect(checkLevel5(c).broken).toBe(false);
    expect(checkLevel5(c).lights[1].ok).toBe(true);
  });
  it("a sign jump across a corner is not a zero", () => {
    // y = 0, 1, 0 on x = -1, 0, 1 with slopes +1 then -1: a plain tent.
    const c = curve(-1, knot(0, 1), knot(1, 1, -1), knot(0, -1));
    const r = checkLevel5(c);
    expect(r.lights[1].ok).toBe(false);
    expect(r.broken).toBe(true);
  });
  it("a smooth knot with slope 0 inside the interval is a zero", () => {
    const c = curve(-1, knot(0, 1), knot(1, 0), knot(0, -1));
    expect(checkLevel5(c).lights[1].ok).toBe(true);
  });
  it("slope near 0 at a corner is too close to call, not broken", () => {
    const c = curve(-1, knot(0, 2, 2), knot(1, 0, -2), knot(0, -2, -2));
    const r = checkLevel5(c);
    expect(r.broken).toBe(false);
    expect(r.note).toBe("Too close to call, make it steeper");
  });
});
