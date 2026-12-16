import { describe, expect, it } from "vitest";
import { shuffled } from "./repair";

/** A tiny repeatable random source, so the tests do not flake. */
const seeded = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};

describe("shuffled", () => {
  it("keeps every item exactly once and does not change the input", () => {
    const input = [0, 1, 2];
    const out = shuffled(input, seeded(1));
    expect([...out].sort()).toEqual([0, 1, 2]);
    expect(input).toEqual([0, 1, 2]);
  });
  it("is repeatable for the same random source", () => {
    expect(shuffled([0, 1, 2], seeded(7))).toEqual(shuffled([0, 1, 2], seeded(7)));
  });
  it("puts the first item in every position over many shuffles", () => {
    const seen = new Set<number>();
    const rng = seeded(42);
    for (let i = 0; i < 60; i++) seen.add(shuffled([0, 1, 2], rng).indexOf(0));
    expect([...seen].sort()).toEqual([0, 1, 2]);
  });
});
