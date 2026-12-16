import { describe, expect, it } from "vitest";
import { level3Start, tangentsAtC } from "./curve";
import { setMode, setSlope } from "./edit";

describe("tangentsAtC", () => {
  it("gives the height at c and both slopes", () => {
    expect(tangentsAtC(level3Start())).toEqual({ y: 0, left: 0, right: 0 });
  });
  it("gives different slopes after a corner is made", () => {
    let c = setMode(level3Start(), 3, "corner");
    c = setSlope(setSlope(c, 3, "left", -1), 3, "right", 1.5);
    expect(tangentsAtC(c)).toEqual({ y: 0, left: -1, right: 1.5 });
  });
  it("matches the level 3 light: the two slopes are equal exactly when it is smooth", () => {
    const c = setSlope(setMode(level3Start(), 3, "corner"), 3, "left", 0.25);
    const t = tangentsAtC(c);
    expect(t.left === t.right).toBe(false);
  });
});
