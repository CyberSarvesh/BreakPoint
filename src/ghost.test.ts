import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CurveEditor } from "./CurveEditor";
import { level2Start } from "./engine/curve";
import { sameCurve, setHeight } from "./engine/edit";
import { LEVELS } from "./levels";

const draw = (curve = level2Start(), ghost = level2Start()) =>
  renderToStaticMarkup(createElement(CurveEditor, { curve, onChange: () => {}, ghost }));

describe("sameCurve", () => {
  it("is true for equal copies and false after any change", () => {
    expect(sameCurve(level2Start(), level2Start())).toBe(true);
    expect(sameCurve(level2Start(), setHeight(level2Start(), 3, 0.25))).toBe(false);
  });
});

describe("the ghost of the starting curve", () => {
  it("is not drawn while the curve is unchanged", () => {
    expect(draw()).not.toContain('class="ghost"');
  });
  it("is drawn, behind the curve, once the curve changes", () => {
    const html = draw(setHeight(level2Start(), 2, -1));
    expect(html).toContain('class="ghost"');
    expect(html.indexOf('class="ghost"')).toBeLessThan(html.indexOf('class="curve"'));
  });
  it("disappears again when the player puts the curve back", () => {
    const moved = setHeight(level2Start(), 2, -1);
    expect(draw(setHeight(moved, 2, 1))).not.toContain('class="ghost"');
  });
  it("is the start of every curve level, and never changes the answer", () => {
    for (const l of LEVELS) {
      if (l.kind !== "curve") continue;
      const before = l.check(l.start());
      draw(l.start(), l.start());
      expect(l.check(l.start())).toEqual(before);
    }
  });
});
