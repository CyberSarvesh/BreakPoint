import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LevelShell, lightRole } from "./LevelShell";
import { LEVELS } from "./levels";

describe("lightRole", () => {
  it("calls the last light Then and the rest Assume", () => {
    expect([0, 1, 2].map((i) => lightRole(i, 3))).toEqual(["Assume", "Assume", "Then"]);
    expect([0, 1].map((i) => lightRole(i, 2))).toEqual(["Assume", "Then"]);
  });
});

describe("the lights on every level", () => {
  it("are one list with Assume first and a single Then at the end", () => {
    for (const level of LEVELS) {
      const result =
        level.kind === "curve"
          ? level.check(level.start())
          : level.kind === "matrix"
            ? level.check(...level.start())
            : level.check(level.start());
      const html = renderToStaticMarkup(
        createElement(LevelShell, {
          level,
          result,
          onReset: () => {},
          onMenu: () => {},
          onRepaired: () => {},
          children: null,
        }),
      );
      expect(html.match(/<ul class="lights">/g), `level ${level.id}`).toHaveLength(1);
      const roles = [...html.matchAll(/<span class="role">(Assume|Then)<\/span>/g)].map((m) => m[1]);
      expect(roles.length).toBe(result.lights.length);
      expect(roles.at(-1)).toBe("Then");
      expect(roles.filter((r) => r === "Then")).toHaveLength(1);
      expect(roles.slice(0, -1).every((r) => r === "Assume")).toBe(true);
    }
  });
});
