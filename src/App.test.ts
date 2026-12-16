import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { App } from "./App";

describe("level 2 screen", () => {
  const html = renderToStaticMarkup(createElement(App));

  // .claim is a grid: loose text and math would each become their own row.
  it("keeps the claim sentence in one element", () => {
    expect(html).toMatch(/<div class="claim"><span>If /);
  });

  // The badge must hold its space, or the plot moves under the finger.
  it("reserves room for the badge before the claim breaks", () => {
    expect(html).toContain('class="badge hidden"');
  });
});
