import { describe, expect, it } from "vitest";
import { FULL, MIN, PENALTY, bestOf, recordScore, scoreFor, starsFor, totalScore } from "./score";

describe("scoreFor", () => {
  it("is 100 for a clean repair and 25 less for each wrong pick", () => {
    expect(scoreFor(0)).toBe(100);
    expect(scoreFor(1)).toBe(75);
    expect(scoreFor(2)).toBe(50);
  });
  it("never goes below 25", () => {
    expect(scoreFor(3)).toBe(25);
    expect(scoreFor(9)).toBe(25);
  });
  it("treats odd counts as 0 wrong picks or as many as given", () => {
    expect(scoreFor(-1)).toBe(100);
    expect(scoreFor(1.7)).toBe(75);
  });
  it("uses the numbers from the brief", () => {
    expect([FULL, PENALTY, MIN]).toEqual([100, 25, 25]);
  });
});

describe("starsFor", () => {
  it("gives 3 stars for 100, 2 for 75 and 1 for less", () => {
    expect(starsFor(100)).toBe(3);
    expect(starsFor(75)).toBe(2);
    expect(starsFor(50)).toBe(1);
    expect(starsFor(25)).toBe(1);
  });
  it("gives no stars when there is no score", () => {
    expect(starsFor(undefined)).toBe(0);
  });
});

describe("keeping the best score", () => {
  it("keeps the higher of two scores", () => {
    expect(bestOf(75, 100)).toBe(100);
    expect(bestOf(100, 50)).toBe(100);
    expect(bestOf(undefined, 50)).toBe(50);
  });
  it("records a new score without lowering an old one, and does not change the input", () => {
    const before = { 2: 100 };
    expect(recordScore(before, 2, 50)).toEqual({ 2: 100 });
    expect(recordScore(before, 3, 75)).toEqual({ 2: 100, 3: 75 });
    expect(before).toEqual({ 2: 100 });
  });
});

describe("totalScore", () => {
  it("adds every level's best score", () => {
    expect(totalScore({ 1: 100, 2: 75, 5: 25 })).toBe(200);
    expect(totalScore({})).toBe(0);
  });
});
