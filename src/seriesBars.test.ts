import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SeriesEditor, termBars } from "./SeriesEditor";

describe("termBars", () => {
  it("makes 24 bars that stand on the baseline and shrink for p = 2", () => {
    const bars = termBars(2, false);
    expect(bars).toHaveLength(24);
    for (const b of bars) {
      expect(b.negative).toBe(false);
      expect(b.y + b.height).toBeCloseTo(176, 9);
    }
    expect(bars[0].height).toBe(150);
    for (let i = 1; i < bars.length; i++) expect(bars[i].height).toBeLessThan(bars[i - 1].height);
  });
  it("keeps every bar full height when p = 0, because the terms do not shrink", () => {
    expect(new Set(termBars(0, false).map((b) => b.height)).size).toBe(1);
  });
  it("hangs every second bar below the zero line when the signs alternate", () => {
    const bars = termBars(1, true);
    expect(bars.map((b) => b.negative)).toEqual(bars.map((_, i) => i % 2 === 1));
    for (const b of bars) expect(b.negative ? b.y : b.y + b.height).toBeCloseTo(108, 9);
  });
  it("shrinks more slowly for a smaller p", () => {
    expect(termBars(0.5, false)[23].height).toBeGreaterThan(termBars(2, false)[23].height);
  });
});

describe("the series screen", () => {
  it("shows the bars and the partial sums side by side", () => {
    const html = renderToStaticMarkup(
      createElement(SeriesEditor, { state: { p: 2, alt: false }, onChange: () => {} }),
    );
    expect(html.match(/class="bar"/g)).toHaveLength(24);
    expect(html).toContain('class="seriesplots"');
    expect(html).toContain(">terms<");
    expect(html).toContain(">partial sums<");
  });
});

describe("the pictures for level 10", () => {
  it("draw the sums of a_n solid and the sums of the sizes dashed, with a key for each", () => {
    const html = renderToStaticMarkup(
      createElement(SeriesEditor, { state: { p: 1, alt: true }, onChange: () => {}, view: "abs" }),
    );
    expect(html).toContain('class="curve"');
    expect(html).toContain('class="curve dashed"');
    expect(html).toContain("sums of a\u2099");
    expect(html).toContain("sums of |a\u2099|");
    expect(html).not.toContain('class="bar"');
  });
});

describe("the pictures for level 11", () => {
  it("draw the sums of a_n solid and the sums of the squares dashed, with a key for each", () => {
    const html = renderToStaticMarkup(
      createElement(SeriesEditor, { state: { p: 0.5, alt: true }, onChange: () => {}, view: "squares" }),
    );
    expect(html).toContain('class="curve dashed"');
    expect(html).toContain("sums of a\u2099");
    expect(html).toContain("sums of a\u2099\u00B2");
  });
});
