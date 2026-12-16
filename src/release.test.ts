import { describe, expect, it, vi } from "vitest";
import { pointerGate } from "./release";

describe("pointerGate", () => {
  it("runs at once when no pointer is down", () => {
    const run = vi.fn();
    pointerGate(new EventTarget())(run);
    expect(run).toHaveBeenCalledTimes(1);
  });

  // Scrolling mid-drag moves the plot under the finger.
  it("waits for release while a pointer is down", () => {
    const target = new EventTarget();
    const whenReleased = pointerGate(target);
    const run = vi.fn();
    target.dispatchEvent(new Event("pointerdown"));
    whenReleased(run);
    expect(run).not.toHaveBeenCalled();
    target.dispatchEvent(new Event("pointerup"));
    target.dispatchEvent(new Event("pointerup"));
    expect(run).toHaveBeenCalledTimes(1);
  });

  it("can be cancelled before release", () => {
    const target = new EventTarget();
    const whenReleased = pointerGate(target);
    const run = vi.fn();
    target.dispatchEvent(new Event("pointerdown"));
    whenReleased(run)();
    target.dispatchEvent(new Event("pointerup"));
    expect(run).not.toHaveBeenCalled();
  });
});
