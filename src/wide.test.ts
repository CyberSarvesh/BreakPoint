import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LevelShell } from "./LevelShell";
import { LEVELS } from "./levels";

const css = readFileSync(new URL("./styles.css", import.meta.url), "utf8");
const wide = css.slice(css.indexOf("@media (min-width: 768px)"));
const block = wide.slice(0, wide.indexOf("\n}\n") + 3);

const rem = (text: string) => Number(text.match(/font-size:\s*([\d.]+)rem/)?.[1]);

describe("wide screens", () => {
  it("have their own rules, only from 768 px up", () => {
    expect(css).toContain("@media (min-width: 768px)");
    // Nothing below 768 px may change: the only min-width query is that one.
    expect(css.match(/@media \(min-width/g)).toHaveLength(1);
  });
  it("use two columns on level screens and on the list", () => {
    expect(block).toContain("main.level {");
    expect(block).toMatch(/main\.level \{[^}]*grid-template-columns/);
    expect(block).toMatch(/main\.list \.levels \{[^}]*grid-template-columns: 1fr 1fr/);
  });
  it("keep the claim the largest text", () => {
    const claim = rem(block.match(/\.claim \{[^}]*\}/)![0]);
    expect(claim).toBeGreaterThan(2); // bigger than the 2rem it can reach on a phone
    const others = [...block.matchAll(/font-size:\s*([\d.]+)rem/g)].map((m) => Number(m[1]));
    expect(others.filter((n) => n >= claim)).toEqual([claim]);
  });
});

describe("the level screen markup", () => {
  it("has a stage for the picture and a side for the lights, repair and Reset", () => {
    const level = LEVELS[0];
    const html = renderToStaticMarkup(
      createElement(LevelShell, {
        level,
        result: level.kind === "curve" ? level.check(level.start()) : { lights: [], broken: false },
        onReset: () => {},
        onMenu: () => {},
        onRepaired: () => {},
        children: createElement("p", { id: "editor" }, "editor"),
      }),
    );
    expect(html).toContain('<main tabindex="-1" class="level">');
    expect(html.indexOf('class="stage"')).toBeLessThan(html.indexOf('id="editor"'));
    expect(html.indexOf('id="editor"')).toBeLessThan(html.indexOf('class="side"'));
    expect(html.indexOf('class="side"')).toBeLessThan(html.indexOf('class="lights"'));
    expect(html.indexOf('class="lights"')).toBeLessThan(html.indexOf(">Reset<"));
  });
});
