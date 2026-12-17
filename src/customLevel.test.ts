import { describe, expect, it } from "vitest";
import { type Claim, checkClaim, sentence, validateClaim } from "./engine/conditions";
import {
  EXAMPLES,
  NO_LEVEL_MESSAGE,
  buildCustom,
  escapeHtml,
  lightsFor,
  thirdFor,
  viewFor,
} from "./customLevel";

const claim = (kind: Claim["kind"], assume: string[], then: string) => {
  const c = validateClaim({ kind, assume, then });
  if (!c) throw new Error("bad test claim");
  return c;
};

describe("the examples", () => {
  it("are three valid claims, one for each kind", () => {
    expect(EXAMPLES.map((e) => e.claim.kind)).toEqual(["curve", "matrix", "series"]);
    for (const e of EXAMPLES) expect(validateClaim(e.claim)).toEqual(e.claim);
  });
  it("each become a level whose start does not break the claim and whose answer does", () => {
    for (const e of EXAMPLES) {
      const built = buildCustom(e.claim);
      expect(built, e.name).not.toBeNull();
      expect(checkClaim(e.claim, built!.start).broken).toBe(false);
      expect(checkClaim(e.claim, built!.answer).broken).toBe(true);
    }
  });
  it("have names a player can read", () => {
    for (const e of EXAMPLES) expect(e.name.length).toBeGreaterThan(8);
  });
});

describe("buildCustom", () => {
  it("reads the claim back from the registry labels", () => {
    const c = claim("matrix", ["ab-zero"], "a-or-b-zero");
    expect(buildCustom(c)!.reading).toBe(sentence(c));
  });
  it("gives null when the search finds nothing, and never builds a level for a true claim", () => {
    expect(buildCustom(claim("matrix", ["a-symmetric", "a-square-zero"], "a-zero"))).toBeNull();
    expect(buildCustom(claim("series", ["all-positive", "converges"], "absolutely"))).toBeNull();
    expect(buildCustom(claim("curve", ["differentiable"], "continuous"))).toBeNull();
  });
  it("gives null for something that is not a valid claim", () => {
    expect(buildCustom({ kind: "curve", assume: ["nope"], then: "differentiable" } as Claim)).toBeNull();
  });
  it("uses exactly this sentence when there is no level", () => {
    expect(NO_LEVEL_MESSAGE).toBe("I couldn't build a level from this");
  });
});

describe("lightsFor", () => {
  const c = claim("matrix", ["a-invertible", "b-invertible"], "sum-invertible");
  it("has one light for each assumption and one for the conclusion", () => {
    const r = lightsFor(c, { A: [1, 0, 0, 1], B: [1, 0, 0, 1] });
    expect(r.lights.map((l) => l.label)).toEqual(["A is invertible", "B is invertible", "A + B is invertible"]);
    expect(r.lights.map((l) => l.ok)).toEqual([true, true, true]);
    expect(r.broken).toBe(false);
  });
  it("breaks when the assumptions hold and the conclusion does not", () => {
    const r = lightsFor(c, { A: [1, 0, 0, 1], B: [-1, 0, 0, -1] });
    expect(r.lights.map((l) => l.ok)).toEqual([true, true, false]);
    expect(r.broken).toBe(true);
  });
  it("agrees with checkClaim", () => {
    const o = { A: [1, 0, 0, 1], B: [0, 0, 0, 0] } as never;
    expect(lightsFor(c, o).broken).toBe(checkClaim(c, o).broken);
  });
  it("gives every light its own id", () => {
    const ids = lightsFor(c, { A: [1, 0, 0, 1], B: [1, 0, 0, 1] }).lights.map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("which pictures a claim gets", () => {
  it("shows AB for product claims, A + B for sums and A squared for one matrix", () => {
    expect(thirdFor(claim("matrix", ["ab-zero"], "a-or-b-zero"))).toBe("product");
    expect(thirdFor(claim("matrix", ["a-invertible", "b-invertible"], "sum-invertible"))).toBe("sum");
    expect(thirdFor(claim("matrix", ["a-square-zero"], "a-zero"))).toBe("square");
    expect(thirdFor(claim("matrix", ["a-invertible"], "ab-commute"))).toBe("product");
  });
  it("shows sums of sizes or squares when the claim is about them", () => {
    expect(viewFor(claim("series", ["converges"], "absolutely"))).toBe("abs");
    expect(viewFor(claim("series", ["converges"], "squares-converge"))).toBe("squares");
    expect(viewFor(claim("series", ["terms-to-zero"], "converges"))).toBe("bars");
  });
});

describe("escapeHtml", () => {
  it("makes text safe to put in a page", () => {
    expect(escapeHtml(`<b>"A" & 'B'</b>`)).toBe("&lt;b&gt;&quot;A&quot; &amp; &#39;B&#39;&lt;/b&gt;");
  });
});
