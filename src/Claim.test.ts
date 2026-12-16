import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Claim, PIECES } from "./LevelShell";

const css = readFileSync(new URL("./styles.css", import.meta.url), "utf8");
const html = (broken: boolean) =>
  renderToStaticMarkup(createElement(Claim, { html: "<b>If x</b>", broken }));
const count = (text: string, part: string) => text.split(part).length - 1;

describe("the claim", () => {
  it("is one element with the sentence in one span when whole", () => {
    expect(html(false)).toBe('<div class="claim"><span><b>If x</b></span></div>');
  });

  it("breaks into the planned pieces, all hidden from screen readers", () => {
    const h = html(true);
    expect(count(h, 'class="shard p')).toBe(PIECES);
    expect(count(h, 'aria-hidden="true"')).toBe(PIECES);
  });

  it("keeps one whole copy that a screen reader can read", () => {
    const h = html(true);
    expect(count(h, 'class="settled"')).toBe(1);
    const settled = h.slice(h.indexOf('class="settled"'));
    expect(settled).not.toContain("aria-hidden");
  });

  it("has a crack shape for every piece, and the whole copy is not clipped", () => {
    for (let i = 0; i < PIECES; i++) expect(css).toContain(`.p${i} { clip-path: polygon(`);
    const settledRule = css.match(/\.settled \{[^}]*\}/)![0];
    expect(settledRule).not.toContain("clip-path");
  });

  it("finishes in under a second: the pieces take 0.8s and the whole copy is in by 0.85s", () => {
    expect(css).toMatch(/\.shard \{ animation: fly 0\.8s/);
    expect(css).toMatch(/animation: settle 0\.3s 0\.55s/);
  });

  it("turns the animation off for reduced motion, leaving the whole struck-through claim", () => {
    const block = css.slice(css.indexOf("prefers-reduced-motion"));
    expect(block).toContain(".shard { display: none; }");
    expect(block).toContain(".settled { animation: none; }");
  });
});
