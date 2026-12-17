import { describe, expect, it } from "vitest";
import type { Curve } from "./engine/curve";
import { setHeight, setMode, setSlope } from "./engine/edit";
import { type Mat, setEntry } from "./engine/matrix";
import { LEVELS, type CurveLevel, type MatrixLevel, levelById } from "./levels";

const matrixLevel = (id: number): MatrixLevel => {
  const l = levelById(id);
  if (l.kind !== "matrix" || l.id !== id) throw new Error(`level ${id} is not a matrix level`);
  return l;
};

/** Winning moves for matrix levels, using only the + and - buttons. */
const matrixWins: Record<number, (p: [Mat, Mat]) => [Mat, Mat]> = {
  6: ([A, B]) => [setEntry(A, 3, 0), setEntry(B, 0, 0)],
  7: ([A, B]) => [A, setEntry(setEntry(B, 0, -1), 3, -1)],
  9: ([A, B]) => [setEntry(setEntry(setEntry(A, 0, 0), 1, 1), 3, 0), B],
};

/** Winning moves for series levels: the p slider and the alternating switch. */
const seriesWins: Record<number, { p: number; alt: boolean }> = {
  8: { p: 1, alt: false },
  10: { p: 1, alt: true },
  11: { p: 0.5, alt: true },
};

describe("series level", () => {
  for (const level of LEVELS) {
    if (level.kind !== "series") continue;
    it(`level ${level.id}: the start does not break the claim`, () => {
      expect(level.check(level.start()).broken).toBe(false);
    });
    it(`level ${level.id}: the slider and the switch can break it`, () => {
      expect(seriesWins[level.id], "add a winning move for this level").toBeDefined();
      expect(level.check(seriesWins[level.id]).broken).toBe(true);
    });
  }
});

describe("matrix levels", () => {
  for (const level of LEVELS) {
    if (level.kind !== "matrix") continue;
    it(`level ${level.id}: the start does not break the claim`, () => {
      const [A, B] = level.start();
      expect(level.check(A, B).broken).toBe(false);
    });
    it(`level ${level.id}: a reachable state breaks it`, () => {
      const [A, B] = matrixWins[level.id](level.start());
      expect(matrixLevel(level.id).check(A, B).broken).toBe(true);
    });
  }
});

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
