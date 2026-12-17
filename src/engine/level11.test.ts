import { describe, expect, it } from "vitest";
import { checkLevel11, level11Start, squareSums } from "./series";

describe("level 11: if the series of a_n converges, so does the series of a_n squared", () => {
  it("p = 0.5 with alternating signs breaks it", () => {
    expect(checkLevel11(0.5, true).broken).toBe(true);
  });
  it("p = 0.25 with alternating signs breaks it", () => {
    expect(checkLevel11(0.25, true).broken).toBe(true);
  });
  it("p = 0.75 with alternating signs does not (the squares converge)", () => {
    expect(checkLevel11(0.75, true).broken).toBe(false);
  });
  it("p = 0.5 with plain signs does not (the first series diverges)", () => {
    expect(checkLevel11(0.5, false).broken).toBe(false);
  });
  it("p = 2 with plain signs does not", () => {
    expect(checkLevel11(2, false).broken).toBe(false);
  });
  it("p = 0 does not (the terms do not go to 0)", () => {
    expect(checkLevel11(0, true).broken).toBe(false);
  });
  it("only p = 0.25 and 0.5, alternating, break it", () => {
    const broken: string[] = [];
    for (const alt of [false, true])
      for (let p = 0; p <= 2.5; p += 0.25) if (checkLevel11(p, alt).broken) broken.push(`${p}${alt}`);
    expect(broken).toEqual(["0.25true", "0.5true"]);
  });
  it("the lights say what is true", () => {
    expect(checkLevel11(0.5, true).lights.map((l) => l.ok)).toEqual([true, false]);
    expect(checkLevel11(2, false).lights.map((l) => l.ok)).toEqual([true, true]);
  });
  it("the start does not break it, and the slider plus the switch do", () => {
    const { p, alt } = level11Start();
    expect(checkLevel11(p, alt).broken).toBe(false);
    expect(checkLevel11(0.5, !alt).broken).toBe(true);
  });
});

describe("squareSums", () => {
  it("add up 1/n^(2p)", () => {
    expect(squareSums(1, 3)).toEqual([1, 1.25, 1.25 + 1 / 9]);
    expect(squareSums(0.5, 3)).toEqual([1, 1.5, 1.5 + 1 / 3]);
  });
});
