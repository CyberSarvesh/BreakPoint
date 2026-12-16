import { describe, expect, it } from "vitest";
import { easeOut, mixMat, prefersReducedMotion, sameMat } from "./motion";

describe("easeOut", () => {
  it("starts at 0, ends at 1 and never goes backwards", () => {
    expect(easeOut(0)).toBe(0);
    expect(easeOut(1)).toBe(1);
    let last = 0;
    for (let t = 0; t <= 1; t += 0.05) {
      expect(easeOut(t)).toBeGreaterThanOrEqual(last);
      last = easeOut(t);
    }
  });
  it("is quick at the start", () => {
    expect(easeOut(0.5)).toBeGreaterThan(0.5);
  });
  it("stays between 0 and 1 for odd inputs", () => {
    expect(easeOut(-3)).toBe(0);
    expect(easeOut(9)).toBe(1);
  });
});

describe("mixMat", () => {
  it("is the start at 0 and the end at 1", () => {
    expect(mixMat([1, 0, 0, 1], [3, 2, -1, 0], 0)).toEqual([1, 0, 0, 1]);
    expect(mixMat([1, 0, 0, 1], [3, 2, -1, 0], 1)).toEqual([3, 2, -1, 0]);
  });
  it("is halfway at 0.5 and can pass through a flat shape", () => {
    expect(mixMat([1, 0, 0, 1], [-1, 0, 0, -1], 0.5)).toEqual([0, 0, 0, 0]);
  });
  it("sameMat compares every entry", () => {
    expect(sameMat([1, 2, 3, 4], [1, 2, 3, 4])).toBe(true);
    expect(sameMat([1, 2, 3, 4], [1, 2, 3, 5])).toBe(false);
  });
});

describe("prefersReducedMotion", () => {
  it("is true only when the media query matches", () => {
    expect(prefersReducedMotion({ matchMedia: () => ({ matches: true }) })).toBe(true);
    expect(prefersReducedMotion({ matchMedia: () => ({ matches: false }) })).toBe(false);
  });
  it("is false with no window or a broken matchMedia", () => {
    expect(prefersReducedMotion(undefined)).toBe(false);
    expect(prefersReducedMotion({})).toBe(false);
    expect(
      prefersReducedMotion({
        matchMedia: () => {
          throw new Error("no");
        },
      }),
    ).toBe(false);
  });
});
