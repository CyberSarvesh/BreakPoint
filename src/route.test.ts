import { describe, expect, it } from "vitest";
import { LEVELS } from "./levels";
import { hashFor, parseHash } from "./route";

describe("parseHash", () => {
  it("opens level 2 when there is no hash", () => {
    expect(parseHash("")).toBe(2);
    expect(parseHash("#")).toBe(2);
  });
  it("opens the level named by the hash", () => {
    expect(parseHash("#5")).toBe(5);
    expect(parseHash("#8")).toBe(8);
  });
  it("opens the level list for #levels", () => {
    expect(parseHash("#levels")).toBeNull();
  });
  it("falls back to level 2 for a level that does not exist or for junk", () => {
    expect(parseHash("#99")).toBe(2);
    expect(parseHash("#0")).toBe(2);
    expect(parseHash("#-3")).toBe(2);
    expect(parseHash("#3.5")).toBe(2);
    expect(parseHash("#hello")).toBe(2);
    expect(parseHash("#Levels")).toBe(2);
  });
});

describe("the claim screen", () => {
  it("is #claim", () => {
    expect(parseHash("#claim")).toBe("claim");
    expect(hashFor("claim")).toBe("#claim");
    expect(parseHash("#Claim")).toBe(2);
  });
});

describe("hashFor", () => {
  it("is #levels for the list and #n for a level", () => {
    expect(hashFor(null)).toBe("#levels");
    expect(hashFor(4)).toBe("#4");
  });
  it("round-trips for the list and every level", () => {
    expect(parseHash(hashFor(null))).toBeNull();
    for (const l of LEVELS) expect(parseHash(hashFor(l.id))).toBe(l.id);
  });
});
