import { describe, expect, it } from "vitest";
import { checkLevel3, level3Start } from "./curve";
import { slopeFromPointer } from "./drag";
import { setHeight, setMode, setSlope } from "./edit";
import { LIMITS } from "./limits";

describe("setHeight", () => {
  it("snaps and clamps, and leaves the original alone", () => {
    const c = level3Start();
    const d = setHeight(c, 2, 9);
    expect(d.knots[2].y).toBe(LIMITS.y);
    expect(c.knots[2].y).toBe(0.25);
    expect(setHeight(c, 2, 0.3).knots[2].y).toBe(0.25);
  });
});

describe("setSlope", () => {
  it("moves both slopes on a smooth knot", () => {
    const d = setSlope(level3Start(), 3, "left", 1.25);
    expect(d.knots[3].leftSlope).toBe(1.25);
    expect(d.knots[3].rightSlope).toBe(1.25);
  });
  it("moves one slope on a corner knot", () => {
    const c = setMode(level3Start(), 3, "corner");
    const d = setSlope(c, 3, "left", -1);
    expect(d.knots[3].leftSlope).toBe(-1);
    expect(d.knots[3].rightSlope).toBe(0);
  });
  it("snaps and clamps to the slope limit", () => {
    expect(setSlope(level3Start(), 3, "right", 99).knots[3].rightSlope).toBe(LIMITS.slope);
    expect(setSlope(level3Start(), 3, "right", -99).knots[3].leftSlope).toBe(-LIMITS.slope);
    expect(setSlope(level3Start(), 3, "right", 0.3).knots[3].rightSlope).toBe(0.25);
  });
});

describe("setMode", () => {
  it("going back to smooth links the slopes again", () => {
    let c = setMode(level3Start(), 3, "corner");
    c = setSlope(c, 3, "right", 2);
    c = setMode(c, 3, "smooth");
    expect(c.knots[3].mode).toBe("smooth");
    expect(c.knots[3].leftSlope).toBe(2);
    expect(c.knots[3].rightSlope).toBe(2);
  });
});

describe("a player can break level 3 with the controls shown", () => {
  it("corner switch, then a different left slope", () => {
    let c = level3Start();
    expect(checkLevel3(c).broken).toBe(false);
    c = setMode(c, 3, "corner");
    expect(checkLevel3(c).broken).toBe(false);
    c = setSlope(c, 3, "left", -1);
    expect(checkLevel3(c).broken).toBe(true);
  });
});

describe("slopeFromPointer", () => {
  it("is rise over run, and the sign flips for a left handle", () => {
    expect(slopeFromPointer(0.5, 0.5)).toBe(1);
    expect(slopeFromPointer(-0.5, -0.5)).toBe(1);
    expect(slopeFromPointer(-0.5, 0.5)).toBe(-1);
  });
  it("snaps, clamps and never returns negative zero", () => {
    expect(slopeFromPointer(10, 0.5)).toBe(LIMITS.slope);
    expect(slopeFromPointer(-10, 0.5)).toBe(-LIMITS.slope);
    expect(slopeFromPointer(0.3 * 0.5, 0.5)).toBe(0.25);
    expect(Object.is(slopeFromPointer(-0.01, 0.5), 0)).toBe(true);
  });
});
