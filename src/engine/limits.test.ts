import { describe, expect, it } from "vitest";
import { LIMITS, snap } from "./limits";

describe("limits", () => {
  it("snaps to 0.25 and keeps the limits", () => {
    expect(snap(0.3)).toBe(0.25);
    expect(snap(-1.9)).toBe(-2);
    expect(LIMITS.y).toBe(3);
    expect(LIMITS.slope).toBe(4);
  });
});
