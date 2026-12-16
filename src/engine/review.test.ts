import { describe, expect, it } from "vitest";
import type { Curve, Knot } from "./curve";
import { checkLevel5, slopeSurvey } from "./curveLevels";
import { squareExtent } from "./matrix";

const knot = (y: number, leftSlope: number, rightSlope = leftSlope): Knot => ({
  y,
  leftSlope,
  rightSlope,
  mode: "corner",
});

describe("level 5 flat stretch", () => {
  // Rises, stays flat from x = -1 to 1, falls. f' = 0 on the whole middle.
  const plateau: Curve = {
    x0: -2,
    knots: [knot(0, 1), knot(1, 1, 0), knot(1, 0), knot(1, 0, -1), knot(0, -1)],
  };
  const onlyFlatPiece: Curve = {
    x0: -1,
    knots: [knot(0, 1), knot(1, 1, 0), knot(1, 0, -1), knot(0, -1)],
  };

  it("counts as f' = 0", () => {
    expect(slopeSurvey(plateau).zero).toBe(true);
    expect(slopeSurvey(onlyFlatPiece).zero).toBe(true);
  });
  it("lights the conclusion and shows no 'too close' note", () => {
    const r = checkLevel5(onlyFlatPiece);
    expect(r.lights[1].ok).toBe(true);
    expect(r.note).toBeUndefined();
    expect(r.broken).toBe(false);
  });
});

describe("matrix picture size", () => {
  it("is at least 5", () => expect(squareExtent([1, 0, 0, 1])).toBe(5));
  it("grows to fit a big shape", () => expect(squareExtent([-25, -25, 3, 4])).toBe(50));
});
