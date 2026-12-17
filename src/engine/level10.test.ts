import { describe, expect, it } from "vitest";
import { absSums, checkLevel10, level10Start, partialSums } from "./series";

describe("level 10: if the series of a_n converges, so does the series of |a_n|", () => {
  it("p = 1 with alternating signs breaks it", () => {
    expect(checkLevel10(1, true).broken).toBe(true);
  });
  it("p = 0.25 with alternating signs breaks it", () => {
    expect(checkLevel10(0.25, true).broken).toBe(true);
  });
  it("every p from 0.25 to 1 with alternating signs breaks it", () => {
    for (const p of [0.25, 0.5, 0.75, 1]) expect(checkLevel10(p, true).broken).toBe(true);
  });
  it("p = 2 with alternating signs does not (the sizes converge too)", () => {
    expect(checkLevel10(2, true).broken).toBe(false);
  });
  it("p = 1 with plain signs does not (the first series diverges)", () => {
    expect(checkLevel10(1, false).broken).toBe(false);
  });
  it("p = 0 with alternating signs does not (the terms do not go to 0)", () => {
    expect(checkLevel10(0, true).broken).toBe(false);
  });
  it("plain signs never break it", () => {
    for (let p = 0; p <= 2.5; p += 0.25) expect(checkLevel10(p, false).broken).toBe(false);
  });
  it("the lights say what is true", () => {
    expect(checkLevel10(1, true).lights.map((l) => l.ok)).toEqual([true, false]);
    expect(checkLevel10(2, false).lights.map((l) => l.ok)).toEqual([true, true]);
  });
  it("the start does not break it, and the slider plus the switch do", () => {
    const { p, alt } = level10Start();
    expect(checkLevel10(p, alt).broken).toBe(false);
    expect(checkLevel10(1, !alt).broken).toBe(true);
  });
});

describe("absSums", () => {
  it("add up the sizes, whatever the signs", () => {
    expect(absSums(1, 4)).toEqual(partialSums(1, false, 4));
    expect(absSums(2, 3)).toEqual([1, 1.25, 1.25 + 1 / 9]);
  });
});
