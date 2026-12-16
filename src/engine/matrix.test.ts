import { describe, expect, it } from "vitest";
import {
  type Mat,
  add,
  checkLevel6,
  checkLevel7,
  clampEntry,
  det,
  level6Start,
  level7Start,
  mul,
  setEntry,
  squareImage,
} from "./matrix";

const I: Mat = [1, 0, 0, 1];
const negI: Mat = [-1, 0, 0, -1];
const zero: Mat = [0, 0, 0, 0];

describe("matrix arithmetic", () => {
  it("multiplies row by column", () => {
    expect(mul([1, 2, 3, 4], [5, 6, 7, 8])).toEqual([19, 22, 43, 50]);
  });
  it("adds entry by entry", () => {
    expect(add([1, 2, 3, 4], [5, 6, 7, 8])).toEqual([6, 8, 10, 12]);
  });
  it("finds the determinant", () => {
    expect(det([1, 2, 3, 4])).toBe(-2);
    expect(det(I)).toBe(1);
  });
  it("order matters for products", () => {
    expect(mul([0, 1, 0, 0], [0, 0, 1, 0])).not.toEqual(mul([0, 0, 1, 0], [0, 1, 0, 0]));
  });
  it("squareImage sends the corners of the unit square where the columns say", () => {
    expect(squareImage([2, 1, 0, 3])).toEqual([
      [0, 0],
      [2, 0],
      [3, 3],
      [1, 3],
    ]);
  });
});

describe("setEntry", () => {
  it("keeps whole numbers from -5 to 5 and does not change the input", () => {
    const m: Mat = [1, 0, 0, 1];
    expect(setEntry(m, 0, 9)).toEqual([5, 0, 0, 1]);
    expect(setEntry(m, 3, -9)).toEqual([1, 0, 0, -5]);
    expect(setEntry(m, 1, 2.6)).toEqual([1, 3, 0, 1]);
    expect(m).toEqual([1, 0, 0, 1]);
  });
  it("never gives negative zero", () => {
    expect(Object.is(clampEntry(-0.2), 0)).toBe(true);
  });
});

describe("level 6", () => {
  it("A = [[1,0],[0,0]], B = [[0,0],[0,1]] breaks it", () => {
    expect(checkLevel6([1, 0, 0, 0], [0, 0, 0, 1]).broken).toBe(true);
  });
  it("A = 0 does not break it", () => {
    expect(checkLevel6(zero, [1, 2, 3, 4]).broken).toBe(false);
  });
  it("B = 0 does not break it", () => {
    expect(checkLevel6([1, 2, 3, 4], zero).broken).toBe(false);
  });
  it("AB not 0 does not break it", () => {
    expect(checkLevel6(I, I).broken).toBe(false);
  });
  it("uses the product AB, not BA", () => {
    // AB = 0 but BA is not.
    const A: Mat = [0, 1, 0, 0];
    const B: Mat = [1, 0, 0, 0];
    expect(mul(A, B)).toEqual([0, 0, 0, 0]);
    expect(checkLevel6(A, B).broken).toBe(true);
    expect(checkLevel6(B, A).broken).toBe(false);
  });
  it("the start does not break it", () => {
    const [A, B] = level6Start();
    expect(checkLevel6(A, B).broken).toBe(false);
  });
  it("two entry changes from the start break it", () => {
    let [A, B] = level6Start();
    A = setEntry(A, 3, 0);
    B = setEntry(B, 0, 0);
    expect(checkLevel6(A, B).broken).toBe(true);
  });
});

describe("level 7", () => {
  it("A = I, B = -I breaks it", () => {
    expect(checkLevel7(I, negI).broken).toBe(true);
  });
  it("A = I, B = I does not", () => {
    expect(checkLevel7(I, I).broken).toBe(false);
  });
  it("a singular A does not break it", () => {
    expect(checkLevel7([1, 0, 0, 0], [0, 0, 0, 1]).broken).toBe(false);
  });
  it("the start does not break it", () => {
    const [A, B] = level7Start();
    expect(checkLevel7(A, B).broken).toBe(false);
  });
  it("changing B to -I from the start breaks it", () => {
    let [A, B] = level7Start();
    B = setEntry(setEntry(B, 0, -1), 3, -1);
    expect(checkLevel7(A, B).broken).toBe(true);
  });
  it("exact arithmetic at the largest entries", () => {
    const A: Mat = [5, 5, 5, 5];
    const B: Mat = [5, -5, -5, 5];
    // det A = 0, so the hypothesis fails.
    expect(checkLevel7(A, B).broken).toBe(false);
    expect(det(add([5, -5, 5, -5], [-5, 5, -5, 5]))).toBe(0);
  });
});
