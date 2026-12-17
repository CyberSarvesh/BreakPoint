import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LEVELS } from "./levels";
import { SeriesEditor } from "./SeriesEditor";

// Plain text is not typeset, so "a_n" would be shown with its underscore.
describe("no raw subscripts on screen", () => {
  it("in the plain-text level strings", () => {
    for (const l of LEVELS) {
      for (const text of [l.name, l.short, l.hint, l.repair.reason]) {
        expect(text).not.toContain("a_n");
      }
    }
  });

  it("in the graph keys of levels 10 and 11", () => {
    for (const view of ["abs", "squares"] as const) {
      const html = renderToStaticMarkup(
        createElement(SeriesEditor, { state: { p: 1, alt: true }, onChange: () => {}, view }),
      );
      for (const key of html.match(/<text[^>]*>[^<]*<\/text>/g) ?? []) {
        expect(key).not.toContain("a_n");
      }
    }
  });
});
