import { describe, expect, it } from "vitest";
import { partialSums, terms } from "./series";

describe("terms", () => {
  it("are 1/n^p", () => {
    expect(terms(2, false, 3)).toEqual([1, 0.25, 1 / 9]);
    expect(terms(0, false, 4)).toEqual([1, 1, 1, 1]);
  });
  it("alternate signs, starting with +", () => {
    expect(terms(1, true, 4)).toEqual([1, -0.5, 1 / 3, -0.25]);
  });
  it("always start at 1, so a picture can use one fixed scale", () => {
    for (const p of [0, 0.25, 1, 2.5]) expect(terms(p, false, 1)[0]).toBe(1);
  });
  it("shrink exactly when p > 0", () => {
    const flat = terms(0, false, 10).map(Math.abs);
    expect(new Set(flat).size).toBe(1);
    const shrinking = terms(0.25, false, 10).map(Math.abs);
    for (let i = 1; i < shrinking.length; i++) expect(shrinking[i]).toBeLessThan(shrinking[i - 1]);
  });
  it("add up to the partial sums", () => {
    const t = terms(1.5, true, 20);
    let sum = 0;
    const sums = t.map((x) => (sum += x));
    expect(sums).toEqual(partialSums(1.5, true, 20));
  });
});
