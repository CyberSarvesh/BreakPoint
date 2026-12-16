import { describe, expect, it } from "vitest";
import type { Curve } from "./engine/curve";
import { setHeight, setMode, setSlope } from "./engine/edit";
import { LEVELS, type CurveLevel, levelById } from "./levels";

const curveLevel = (id: number): CurveLevel => {
  const l = levelById(id);
  if (l.kind !== "curve" || l.id !== id) throw new Error(`level ${id} is not a curve level`);
  return l;
};

/**
 * For each curve level: moves a player can make with the controls shown on
 * that level (heights always; slopes and the corner switch only if shown).
 */
const wins: Record<number, (c: Curve) => Curve> = {
  1: (c) => setHeight(c, 6, 3),
  4: (c) => setHeight(c, 3, -2),
  5: (c) => setSlope(setSlope(setMode(c, 3, "corner"), 3, "left", 1), 3, "right", -1),
  2: (c) => setHeight(c, 2, -1),
  3: (c) => setSlope(setMode(c, 3, "corner"), 3, "left", -1),
};

describe("every level", () => {
  it("has a unique id", () => {
    expect(new Set(LEVELS.map((l) => l.id)).size).toBe(LEVELS.length);
  });
});

describe("repair step", () => {
  for (const level of LEVELS) {
    it(`level ${level.id}: three different options, a repaired theorem and a reason`, () => {
      const { options, repaired, reason } = level.repair;
      expect(new Set(options).size).toBe(3);
      expect(options.every((o) => o.length > 0)).toBe(true);
      expect(repaired.length).toBeGreaterThan(0);
      expect(reason.endsWith(".")).toBe(true);
    });
  }
});

describe("curve levels", () => {
  for (const level of LEVELS) {
    if (level.kind !== "curve") continue;
    it(`level ${level.id}: the start does not break the claim`, () => {
      expect(level.check(level.start()).broken).toBe(false);
    });
    it(`level ${level.id}: a reachable state breaks it`, () => {
      const win = wins[level.id];
      expect(win, "add a winning move for this level").toBeDefined();
      expect(curveLevel(level.id).check(win(level.start())).broken).toBe(true);
    });
  }
});
