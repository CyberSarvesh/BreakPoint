import { describe, expect, it } from "vitest";
import { nearestHit } from "./drag";

const dot = { name: "dot", x: 130, y: 120, r: 26 };
const handle = { name: "handle", x: 150, y: 130, r: 18 };

describe("nearestHit", () => {
  it("picks the thing whose centre is closest, even if a bigger target also covers the spot", () => {
    // 9 units right of the dot's centre: inside both targets, but the dot is nearer.
    expect(nearestHit([dot, handle], 139, 120)?.name).toBe("dot");
    expect(nearestHit([handle, dot], 139, 120)?.name).toBe("dot");
  });
  it("picks the handle at the handle's own centre", () => {
    expect(nearestHit([dot, handle], 150, 130)?.name).toBe("handle");
  });
  it("picks nothing outside every target", () => {
    expect(nearestHit([dot, handle], 300, 300)).toBeUndefined();
    expect(nearestHit([], 0, 0)).toBeUndefined();
  });
  it("only counts a target inside its own radius", () => {
    // 20 units from the handle (r 18) and 20 from nothing else.
    expect(nearestHit([handle], 170, 130)).toBeUndefined();
    expect(nearestHit([handle], 168, 130)?.name).toBe("handle");
  });
  it("keeps the first of two equally near targets", () => {
    const a = { name: "a", x: 0, y: 0, r: 10 };
    const b = { name: "b", x: 10, y: 0, r: 10 };
    expect(nearestHit([a, b], 5, 0)?.name).toBe("a");
  });
});
