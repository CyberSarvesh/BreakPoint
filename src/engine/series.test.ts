import { describe, expect, it } from "vitest";
import {
  checkLevel8,
  clampP,
  converges,
  level8Start,
  partialSums,
  termsGoToZero,
} from "./series";

describe("the rule for a_n = 1/n^p", () => {
  it("terms go to 0 exactly when p > 0", () => {
    expect(termsGoToZero(0)).toBe(false);
    expect(termsGoToZero(0.25)).toBe(true);
    expect(termsGoToZero(2.5)).toBe(true);
  });
  it("without alternating signs it converges exactly when p > 1", () => {
    expect(converges(0, false)).toBe(false);
    expect(converges(1, false)).toBe(false);
    expect(converges(1.25, false)).toBe(true);
  });
  it("with alternating signs it converges exactly when p > 0", () => {
    expect(converges(0, true)).toBe(false);
    expect(converges(0.25, true)).toBe(true);
    expect(converges(1, true)).toBe(true);
  });
});

describe("level 8", () => {
  it("p = 1 breaks it", () => expect(checkLevel8(1, false).broken).toBe(true));
  it("p = 2 does not", () => expect(checkLevel8(2, false).broken).toBe(false));
  it("p = 1 alternating does not", () => expect(checkLevel8(1, true).broken).toBe(false));
  it("p = 0 does not (the terms do not go to 0)", () => {
    expect(checkLevel8(0, false).broken).toBe(false);
    expect(checkLevel8(0, true).broken).toBe(false);
  });
  it("every p from 0.25 to 1 breaks it, and every p above 1 does not", () => {
    for (const p of [0.25, 0.5, 0.75, 1]) expect(checkLevel8(p, false).broken).toBe(true);
    for (const p of [1.25, 1.5, 1.75, 2, 2.25, 2.5]) expect(checkLevel8(p, false).broken).toBe(false);
  });
  it("the start does not break it", () => {
    const { p, alt } = level8Start();
    expect(checkLevel8(p, alt).broken).toBe(false);
  });
  it("moving p from the start to 1 breaks it", () => {
    const { alt } = level8Start();
    expect(checkLevel8(1, alt).broken).toBe(true);
  });
  it("the lights say what is true", () => {
    expect(checkLevel8(1, false).lights.map((l) => l.ok)).toEqual([true, false]);
    expect(checkLevel8(2, false).lights.map((l) => l.ok)).toEqual([true, true]);
  });
});

describe("partialSums (a picture only)", () => {
  it("adds 1/n^p", () => {
    expect(partialSums(2, false, 3)).toEqual([1, 1.25, 1.25 + 1 / 9]);
  });
  it("alternates signs, starting with +", () => {
    const s = partialSums(1, true, 3);
    expect(s[0]).toBe(1);
    expect(s[1]).toBe(0.5);
    expect(s[2]).toBeCloseTo(0.5 + 1 / 3, 12);
  });
  it("p = 0 counts up", () => {
    expect(partialSums(0, false, 4)).toEqual([1, 2, 3, 4]);
  });
});

describe("clampP", () => {
  it("snaps to 0.25 and stays between 0 and 2.5", () => {
    expect(clampP(-1)).toBe(0);
    expect(clampP(9)).toBe(2.5);
    expect(clampP(1.1)).toBe(1);
    expect(Object.is(clampP(-0.01), 0)).toBe(true);
  });
});
