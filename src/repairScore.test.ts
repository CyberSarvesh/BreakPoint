import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ScoreLine } from "./RepairPanel";
import { Stars } from "./Stars";

describe("Stars", () => {
  it("says how many stars in words and draws filled and empty stars", () => {
    const html = renderToStaticMarkup(createElement(Stars, { count: 2 }));
    expect(html).toContain('aria-label="2 of 3 stars"');
    expect(html).toContain("\u2605\u2605");
    expect(html).toContain('<span class="star-empty">\u2606</span>');
  });
  it("draws three empty stars for no score", () => {
    const html = renderToStaticMarkup(createElement(Stars, { count: 0 }));
    expect(html).toContain('aria-label="0 of 3 stars"');
    expect(html).toContain("\u2606\u2606\u2606");
  });
});

describe("ScoreLine", () => {
  const draw = (wrongPicks: number) => renderToStaticMarkup(createElement(ScoreLine, { wrongPicks }));
  it("shows +100 points and 3 stars for a clean repair, in words", () => {
    const html = draw(0);
    expect(html).toContain("+100 points");
    expect(html).toContain("3 of 3 stars");
  });
  it("shows +75 points and 2 stars after one wrong pick", () => {
    const html = draw(1);
    expect(html).toContain("+75 points");
    expect(html).toContain("2 of 3 stars");
  });
  it("never shows less than +25 points", () => {
    expect(draw(5)).toContain("+25 points");
    expect(draw(5)).toContain("1 of 3 stars");
  });
  it("is in a status region, so a screen reader reads it out", () => {
    expect(draw(0)).toMatch(/role="status"/);
  });
});

describe("score motion", () => {
  const css = readFileSync(new URL("./styles.css", import.meta.url), "utf8");
  it("animates only without reduced motion", () => {
    expect(css).toMatch(/\.score-line \{[^}]*animation:/);
    const reduced = css.slice(css.indexOf("prefers-reduced-motion"));
    expect(reduced).toContain(".score-line { animation: none; }");
  });
});
