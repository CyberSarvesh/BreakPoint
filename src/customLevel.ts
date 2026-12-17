import {
  type Claim,
  type ClaimObject,
  checkClaim,
  findCondition,
  sentence,
  validateClaim,
} from "./engine/conditions";
import type { LevelResult } from "./engine/curve";
import { findCounterexample } from "./engine/search";
import type { SeriesView } from "./SeriesEditor";

/** What the game says when it could not make a level. It never says a claim is true. */
export const NO_LEVEL_MESSAGE = "I couldn't build a level from this";

/** Three fixed claims, one for each kind of object. They go through the same registry and search. */
export const EXAMPLES: { name: string; claim: Claim }[] = [
  {
    name: "A local max has a flat slope",
    claim: { kind: "curve", assume: ["local-max"], then: "slope-zero" },
  },
  {
    name: "Invertible matrices commute",
    claim: { kind: "matrix", assume: ["a-invertible"], then: "ab-commute" },
  },
  {
    name: "Terms to 0 give absolute sums",
    claim: { kind: "series", assume: ["terms-to-zero"], then: "absolutely" },
  },
];

export type Custom = {
  claim: Claim;
  /** "If ..., then ..." built from the registry's own labels. */
  reading: string;
  /** An object that does not break the claim. */
  start: ClaimObject;
  /** An object that does. Only used by tests; the player has to find one. */
  answer: ClaimObject;
};

/** Validates the claim and searches for a counterexample. Null if either fails. */
export function buildCustom(claim: Claim): Custom | null {
  const valid = validateClaim(claim);
  if (!valid) return null;
  const found = findCounterexample(valid);
  if (!found) return null;
  return { claim: valid, reading: sentence(valid), start: found.start, answer: found.answer };
}

/** One light for each assumption and one for the conclusion, from the engine's own checks. */
export function lightsFor(claim: Claim, object: ClaimObject): LevelResult {
  const { broken, assumptions, conclusion } = checkClaim(claim, object);
  const label = (id: string) => findCondition(claim.kind, id)?.label ?? id;
  return {
    lights: [
      ...claim.assume.map((id, i) => ({ id: `assume-${i}`, label: label(id), ok: assumptions[i] })),
      { id: "then", label: label(claim.then), ok: conclusion },
    ],
    broken,
  };
}

/** The last picture on a matrix screen: AB, A + B, or A squared when only A is used. */
export function thirdFor(claim: Claim): "product" | "sum" | "square" {
  const ids = [...claim.assume, claim.then];
  if (ids.includes("sum-invertible")) return "sum";
  const usesB = ids.some((id) => ["b-zero", "a-or-b-zero", "ab-zero", "b-invertible", "ab-commute"].includes(id));
  return usesB ? "product" : "square";
}

/** The series pictures: the sizes or the squares when the claim is about them. */
export function viewFor(claim: Claim): SeriesView {
  const ids = [...claim.assume, claim.then];
  if (ids.includes("absolutely")) return "abs";
  if (ids.includes("squares-converge")) return "squares";
  return "bars";
}

/** Text that is safe to put in a page as HTML. */
export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
