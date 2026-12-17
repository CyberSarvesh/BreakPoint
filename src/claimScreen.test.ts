import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ClaimScreen, CustomPlay, PRIVACY_NOTE } from "./ClaimScreen";
import { EXAMPLES, NO_LEVEL_MESSAGE, buildCustom } from "./customLevel";
import { sentence } from "./engine/conditions";

describe("the Break my claim screen", () => {
  const html = renderToStaticMarkup(createElement(ClaimScreen, { onMenu: () => {}, focusOnMount: false }));
  it("offers the three examples with the reading of each", () => {
    expect(html).toContain("Break my claim");
    for (const e of EXAMPLES) {
      expect(html).toContain(e.name);
      expect(html).toContain(sentence(e.claim).replace(/&/g, "&amp;"));
    }
  });
  it("has a text box of at most 200 characters with the privacy note", () => {
    expect(html).toMatch(/<textarea[^>]*maxLength="200"/);
    expect(PRIVACY_NOTE).toBe("Your text is sent to Google's Gemini. Don't type personal information.");
    expect(html).toContain("Your text is sent to Google&#x27;s Gemini. Don&#x27;t type personal information.");
  });
  it("does not show the failure message before anything is picked", () => {
    expect(html).not.toContain(NO_LEVEL_MESSAGE);
  });
  it("never says a claim is true", () => {
    expect(html.toLowerCase()).not.toMatch(/\b(is true|are true|this is correct|proved|proof)\b/);
  });
});

describe("playing a custom claim", () => {
  for (const example of EXAMPLES) {
    it(`${example.name}: shows how the claim was read, lights, and no repair step`, () => {
      const custom = buildCustom(example.claim)!;
      const html = renderToStaticMarkup(createElement(CustomPlay, { custom, onMenu: () => {}, focusOnMount: false }));
      expect(html).toContain("We read your claim as:");
      expect(html).toContain(">Assume<");
      expect(html).toContain(">Then<");
      expect(html).toContain('class="badge hidden"');
      expect(html).not.toContain("Repair the theorem");
      expect(html).not.toContain("Next level");
    });
  }
  it("starts with a start that does not break the claim", () => {
    for (const example of EXAMPLES) {
      const custom = buildCustom(example.claim)!;
      const html = renderToStaticMarkup(createElement(CustomPlay, { custom, onMenu: () => {}, focusOnMount: false }));
      expect(html).toContain('<div class="claim"><span>');
      expect(html).toContain('class="badge hidden"');
    }
  });
});
