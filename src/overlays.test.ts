import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CurveEditor } from "./CurveEditor";
import { level4Start } from "./engine/curveLevels";
import { setHeight } from "./engine/edit";
import { integralText, overlays } from "./overlays";

const draw = (curve = level4Start()) =>
  renderToStaticMarkup(
    createElement(CurveEditor, { curve, onChange: () => {}, under: overlays[4].under }),
  );

describe("integralText", () => {
  it("writes exactly 0 as 0, and others with two decimals and a minus sign", () => {
    expect(integralText(0)).toBe("0");
    expect(integralText(4)).toBe("4.00");
    expect(integralText(-1.5)).toBe("\u22121.50");
  });
});

describe("level 4 shading", () => {
  it("shows the integral from the engine", () => {
    expect(draw()).toContain("\u222B f = 4.00");
  });
  it("shows 0 once the area balances", () => {
    expect(draw(setHeight(level4Start(), 3, -2))).toContain("\u222B f = 0<");
  });
  it("tells above and below the axis apart with marks, not only colour", () => {
    const html = draw();
    expect(html).toContain(">+<");
    expect(html).toContain(">\u2212<");
    expect(html).toContain('clip-path="url(#clip-above)"');
    expect(html).toContain('clip-path="url(#clip-below)"');
  });
  it("does not catch pointer events", () => {
    expect(draw()).toContain('class="overlay"');
  });
});
