import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LevelSelect } from "./App";
import { LEVELS } from "./levels";

const draw = (done: number[]) =>
  renderToStaticMarkup(
    createElement(LevelSelect, {
      done,
      onPick: () => {},
      onClaim: () => {},
      onReset: () => {},
      focusOnMount: false,
    }),
  );

describe("the one-line claims", () => {
  it("every level has a short plain-text claim that fits on a line", () => {
    for (const l of LEVELS) {
      expect(l.short.length, `level ${l.id}`).toBeGreaterThan(10);
      expect(l.short.length, `level ${l.id}`).toBeLessThanOrEqual(46);
      expect(l.short).not.toMatch(/[<>$\\]/);
    }
    expect(new Set(LEVELS.map((l) => l.short)).size).toBe(LEVELS.length);
  });
});

describe("the level list", () => {
  it("shows each claim in one line under the level name", () => {
    const html = draw([]);
    for (const l of LEVELS) expect(html).toContain(`<span class="claim-line">${l.short}</span>`);
  });
  it("marks repaired levels", () => {
    expect(draw([2]).match(/Repaired/g)).toHaveLength(1);
  });
  it("offers Reset progress only when there is progress to reset", () => {
    expect(draw([])).not.toContain("Reset progress");
    expect(draw([3])).toContain("Reset progress");
  });
  it("has a Break my claim card after the levels", () => {
    const html = draw([]);
    expect(html).toContain("Break my claim");
    expect(html.indexOf("Break my claim")).toBeGreaterThan(html.indexOf(LEVELS[LEVELS.length - 1].short));
  });
  it("does not ask for confirmation until the button is pressed", () => {
    expect(draw([3])).not.toContain("Yes, reset");
  });
});
