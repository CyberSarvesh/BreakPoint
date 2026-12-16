/**
 * Holds work back while a pointer is down. Scrolling mid-drag would move the
 * plot under the finger and change the value being dragged.
 */
export function pointerGate(target: EventTarget) {
  let down = false;
  target.addEventListener("pointerdown", () => (down = true), true);
  for (const type of ["pointerup", "pointercancel"]) {
    target.addEventListener(type, () => (down = false), true);
  }
  /** Run now, or on release. Returns a function that cancels it. */
  return (run: () => void): (() => void) => {
    if (!down) {
      run();
      return () => {};
    }
    const once = () => {
      cancel();
      run();
    };
    const cancel = () => {
      target.removeEventListener("pointerup", once);
      target.removeEventListener("pointercancel", once);
    };
    target.addEventListener("pointerup", once);
    target.addEventListener("pointercancel", once);
    return cancel;
  };
}

export const whenReleased = pointerGate(typeof window === "undefined" ? new EventTarget() : window);
