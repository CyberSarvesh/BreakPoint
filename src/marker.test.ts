import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CurveEditor } from "./CurveEditor";
import { level3Start } from "./engine/curve";
import { LEVELS } from "./levels";

const draw = (marker?: boolean) =>
  renderToStaticMarkup(
    createElement(CurveEditor, { curve: level3Start(), onChange: () => {}, marker }),
  );

describe("the c marker", () => {
  it("is drawn by default: dashed line, label and a coloured dot", () => {
    const html = draw();
    expect(html).toContain('class="cline"');
    expect(html).toContain("c = 0");
    expect(html).toContain("knot at-c");
  });
  it("can be hidden: no line, no label, no coloured dot", () => {
    const html = draw(false);
    expect(html).not.toContain("cline");
    expect(html).not.toContain("c = 0");
    expect(html).not.toContain("at-c");
  });
  it("is hidden on levels 4 and 5 only", () => {
    const hidden = LEVELS.filter((l) => l.kind === "curve" && l.showC === false).map((l) => l.id);
    expect(hidden).toEqual([4, 5]);
  });
});
