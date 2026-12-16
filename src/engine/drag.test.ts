import { describe, expect, it } from "vitest";
import { clampY, yFromPointer } from "./drag";

describe("yFromPointer", () => {
  it("maps the zero line to 0", () => {
    expect(yFromPointer(130, 130, 40)).toBe(0);
  });
  it("snaps to 0.25", () => {
    expect(yFromPointer(130 - 40 * 0.3, 130, 40)).toBe(0.25);
    expect(yFromPointer(130 + 40 * 1.9, 130, 40)).toBe(-2);
  });
  it("clamps to the limits", () => {
    expect(yFromPointer(-500, 130, 40)).toBe(3);
    expect(yFromPointer(900, 130, 40)).toBe(-3);
  });
  it("never returns negative zero", () => {
    expect(Object.is(yFromPointer(130 + 1, 130, 40), 0)).toBe(true);
  });
});

describe("clampY", () => {
  it("keeps values already in range", () => {
    expect(clampY(1.25)).toBe(1.25);
    expect(clampY(3.25)).toBe(3);
  });
});
