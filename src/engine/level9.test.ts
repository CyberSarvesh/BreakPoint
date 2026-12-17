import { describe, expect, it } from "vitest";
import { type Mat, checkLevel9, level9Start, mul, setEntry } from "./matrix";

describe("level 9: if A squared is 0, then A is 0", () => {
  it("[[0,1],[0,0]] breaks it", () => {
    expect(checkLevel9([0, 1, 0, 0]).broken).toBe(true);
  });
  it("[[1,-1],[1,-1]] breaks it", () => {
    const A: Mat = [1, -1, 1, -1];
    expect(mul(A, A)).toEqual([0, 0, 0, 0]);
    expect(checkLevel9(A).broken).toBe(true);
  });
  it("A = 0 does not (its square is 0 and it is 0)", () => {
    expect(checkLevel9([0, 0, 0, 0]).broken).toBe(false);
  });
  it("the identity does not (its square is not 0)", () => {
    expect(checkLevel9([1, 0, 0, 1]).broken).toBe(false);
  });
  it("a matrix whose square is not 0 does not break it", () => {
    expect(checkLevel9([0, 1, 1, 0]).broken).toBe(false);
    expect(checkLevel9([5, 5, 5, 5]).broken).toBe(false);
  });
  it("the lights say what is true", () => {
    expect(checkLevel9([0, 1, 0, 0]).lights.map((l) => l.ok)).toEqual([true, false]);
    expect(checkLevel9([0, 0, 0, 0]).lights.map((l) => l.ok)).toEqual([true, true]);
    expect(checkLevel9([1, 0, 0, 1]).lights.map((l) => l.ok)).toEqual([false, false]);
  });
  it("a symmetric matrix never breaks it (that is the repair)", () => {
    for (let a = -5; a <= 5; a++)
      for (let b = -5; b <= 5; b++)
        for (let d = -5; d <= 5; d++) expect(checkLevel9([a, b, b, d]).broken).toBe(false);
  });
  it("the start is the identity and does not break it", () => {
    expect(level9Start()).toEqual([1, 0, 0, 1]);
    expect(checkLevel9(level9Start()).broken).toBe(false);
  });
  it("three button presses from the start break it", () => {
    let A = level9Start();
    A = setEntry(A, 0, 0); // lower the top left
    A = setEntry(A, 1, 1); // raise the top right
    A = setEntry(A, 3, 0); // lower the bottom right
    expect(checkLevel9(A).broken).toBe(true);
  });
});
