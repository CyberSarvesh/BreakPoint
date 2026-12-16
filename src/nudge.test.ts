import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CurveEditor } from "./CurveEditor";
import { level2Start } from "./engine/curve";
import { LEVELS } from "./levels";

const draw = (nudge?: number) =>
  renderToStaticMarkup(
    createElement(CurveEditor, { curve: level2Start(), onChange: () => {}, nudge }),
  );

describe("the nudge on level 2", () => {
  it("points at the dot left of c with a pulse and two arrows", () => {
    const html = draw(2);
    expect(html).toContain('class="nudge overlay"');
    expect(html).toContain('class="pulse"');
    // x = -1 is knot 2: x = 30 + 2 * 50 = 130, y = 90 (height 1).
    expect(html).toContain('cx="130" cy="90"');
    expect(html.match(/<path d="M130,(56|124) /g)).toHaveLength(2);
  });
  it("is not drawn when no dot is named", () => {
    expect(draw()).not.toContain("nudge");
  });
  it("is set only on level 2, on the dot just left of c", () => {
    expect(LEVELS.filter((l) => l.kind === "curve" && l.nudge !== undefined).map((l) => l.id)).toEqual([2]);
    const l2 = LEVELS.find((l) => l.id === 2)!;
    expect(l2.kind === "curve" && l2.start().x0 + 2 + 1).toBe(0);
  });
  it("keeps the arrows but not the pulse under reduced motion", () => {
    const css = readFileSync(new URL("./styles.css", import.meta.url), "utf8");
    const block = css.slice(css.indexOf("prefers-reduced-motion"));
    expect(block).toContain(".pulse { display: none; }");
    expect(block).not.toContain(".nudge");
  });
});
