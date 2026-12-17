import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LevelSelect } from "./App";
import { LEVELS } from "./levels";

const draw = (done: number[], scores: Record<number, number> = {}) =>
  renderToStaticMarkup(
    createElement(LevelSelect, {
      done,
      scores,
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
  it("shows the total score out of 100 per level", () => {
    expect(draw([])).toContain(`Score: 0 / ${100 * LEVELS.length}`);
    expect(draw([1, 2, 5], { 1: 100, 2: 75, 5: 25 })).toContain(`Score: 200 / ${100 * LEVELS.length}`);
    expect(LEVELS.length).toBe(11);
    expect(draw([])).toContain("Score: 0 / 1100");
  });
  it("shows stars on repaired cards, and no stars for a level repaired before scores", () => {
    const html = draw([1, 2, 3], { 1: 100, 2: 50 });
    expect(html).toContain("3 of 3 stars");
    expect(html).toContain("1 of 3 stars");
    expect(html).toContain("0 of 3 stars");
    expect(html.match(/aria-label="\d of 3 stars"/g)).toHaveLength(3);
  });
  it("gives no points or stars for Break my claim", () => {
    const html = draw([1], { 1: 100 });
    const from = html.indexOf("Break my claim");
    const own = html.slice(from, html.indexOf("</button>", from));
    expect(own).not.toMatch(/of 3 stars|points/);
  });
  it("marks repaired levels", () => {
    expect(draw([2]).match(/Repaired/g)).toHaveLength(1);
  });
  it("offers Reset progress only when there is progress to reset", () => {
    expect(draw([])).not.toContain("Reset progress");
    expect(draw([3])).toContain("Reset progress");
  });
  it("has a Break my claim card above the levels", () => {
    const html = draw([]);
    expect(html).toContain("Break my claim");
    expect(html.indexOf("Break my claim")).toBeLessThan(html.indexOf(LEVELS[0].short));
  });
  it("does not ask for confirmation until the button is pressed", () => {
    expect(draw([3])).not.toContain("Yes, reset");
  });
});
