import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CurveEditor } from "./CurveEditor";
import { level1Start, level4Start, level5Start } from "./engine/curveLevels";
import { level2Start, level3Start } from "./engine/curve";
import { setHeight, setMode, setSlope } from "./engine/edit";
import { integralText, overlays, sideWords } from "./overlays";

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

const drawFive = (curve = level5Start()) =>
  renderToStaticMarkup(
    createElement(CurveEditor, { curve, onChange: () => {}, over: overlays[5].over, slopes: true }),
  );

describe("level 5 marks", () => {
  it("rings the one place where f-prime is 0 on the start, at the top of the hill", () => {
    const html = drawFive();
    expect(html.match(/class="zero-ring"/g)).toHaveLength(1);
    // x = 0 is plot x 180; height 3 is plot y 130 - 3 * 40 = 10.
    expect(html).toContain('<circle cx="180" cy="10" r="13" class="zero-circle"></circle>');
    expect(html).toContain("f\u2032 = 0 at the ring");
  });
  it("marks nothing, and says so, once the top is a corner with straight sides", () => {
    let c = setMode(level5Start(), 3, "corner");
    c = setSlope(setSlope(c, 3, "left", 1), 3, "right", -1);
    const html = drawFive(c);
    expect(html).not.toContain("zero-ring");
    expect(html).toContain("f\u2032 is never 0");
  });
  it("marks a flat stretch with a bar", () => {
    const c = level5Start();
    c.knots[1] = { ...c.knots[1], y: 3, rightSlope: 0, leftSlope: 0 };
    c.knots[2] = { ...c.knots[2], y: 3, rightSlope: 0, leftSlope: 0 };
    expect(drawFive(c)).toContain("zero-flat");
  });
});

const drawOne = (curve = level1Start()) =>
  renderToStaticMarkup(
    createElement(CurveEditor, { curve, onChange: () => {}, over: overlays[1].over }),
  );

describe("level 1 highest mark", () => {
  it("sits at c, the top of the hill, on the start", () => {
    const html = drawOne();
    // Height 2 is plot y 130 - 2 * 40 = 50.
    expect(html).toContain('<line class="high-line" x1="0" x2="360" y1="50" y2="50"></line>');
    expect(html).toContain("highest");
  });
  it("moves to the raised end, and the label goes under it near the top edge", () => {
    const c = level1Start();
    c.knots[6] = { ...c.knots[6], y: 3 };
    const html = drawOne(c);
    expect(html).toContain('y1="10" y2="10"');
    expect(html).toContain('<text class="high-text" x="326" y="52" text-anchor="middle">highest</text>');
  });
});

const drawThree = (curve = level3Start()) =>
  renderToStaticMarkup(
    createElement(CurveEditor, { curve, onChange: () => {}, over: overlays[3].over, slopes: true }),
  );

describe("level 3 tangents", () => {
  it("draws two flat tangents through c on the smooth start, and writes both slopes", () => {
    const html = drawThree();
    // c is at plot x 180, y 130. Each tangent reaches 1.4 units = 70.
    expect(html).toContain('<line class="tan-left" x1="110" y1="130" x2="180" y2="130"></line>');
    expect(html).toContain('<line class="tan-right" x1="180" y1="130" x2="250" y2="130"></line>');
    expect(html).toContain("left slope 0");
    expect(html).toContain("right slope 0");
  });
  it("tilts each side by its own slope at a corner", () => {
    let c = setMode(level3Start(), 3, "corner");
    c = setSlope(setSlope(c, 3, "left", -1), 3, "right", 1);
    const html = drawThree(c);
    // Left slope -1: going left from c the curve rises, so the left end is higher (y smaller)... 
    // y = cy + slope * 1.4 * 40 = 130 - 56 = 74.
    expect(html).toContain('x1="110" y1="74" x2="180" y2="130"');
    // Right slope 1: the right end is higher: 130 - 56 = 74.
    expect(html).toContain('x1="180" y1="130" x2="250" y2="74"');
    expect(html).toContain("left slope \u22121");
    expect(html).toContain("right slope 1");
  });
});

const drawTwo = (curve = level2Start()) =>
  renderToStaticMarkup(
    createElement(CurveEditor, { curve, onChange: () => {}, over: overlays[2].over }),
  );

describe("level 2 beside c", () => {
  it("has words and a symbol for each answer", () => {
    expect(sideWords(1)).toBe("\u25B2 above");
    expect(sideWords(-1)).toBe("\u25BC below");
    expect(sideWords(0)).toBe("= equal");
  });
  it("says above on both sides of the valley at the start", () => {
    const html = drawTwo();
    expect(html).toContain("left \u25B2 above");
    expect(html).toContain("right \u25B2 above");
  });
  it("says below on the left once the dot left of c goes under", () => {
    const html = drawTwo(setHeight(level2Start(), 2, -1));
    expect(html).toContain("left \u25BC below");
    expect(html).toContain("right \u25B2 above");
  });
  it("says equal beside a flat stretch", () => {
    const html = drawTwo(setHeight(level2Start(), 2, 0));
    expect(html).toContain("left = equal");
  });
});
