import { expect, it } from "vitest";
import { checkClaim } from "./conditions";
import { slopeSurvey } from "./curveLevels";
import type { Curve } from "./curve";

// Every piece falls; the steepness dips to about 0.015 but never reaches 0.
const nearFlat: Curve = {
  x0: -3,
  knots: [
    [3, -2.75], [2.25, -1.5], [0.75, -1.5], [-0.75, -1.5], [-1.5, -1.5], [-2.25, -1], [-3, -1],
  ].map(([y, s]) => ({ y, leftSlope: s, rightSlope: s, mode: "smooth" as const })),
};

it("an assumption is only yes when f' really is 0 somewhere", () => {
  expect(slopeSurvey(nearFlat).zero).toBe(false);
  expect(slopeSurvey(nearFlat).minAbs).toBeLessThan(0.05);
  const asAssumption = checkClaim({ kind: "curve", assume: ["slope-zero-somewhere"], then: "ends-equal" }, nearFlat);
  expect(asAssumption.assumptions).toEqual([false]);
  expect(asAssumption.broken).toBe(false);
  // As a conclusion, "too close to call" still does not count as broken.
  const asConclusion = checkClaim({ kind: "curve", assume: ["continuous"], then: "slope-zero-somewhere" }, nearFlat);
  expect(asConclusion.broken).toBe(false);
});
