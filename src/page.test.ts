import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");
const html = read("../index.html");
const app = read("./App.tsx");

describe("index.html", () => {
  it("has a description of a sensible length", () => {
    const text = html.match(/<meta name="description" content="([^"]+)"/)?.[1] ?? "";
    expect(text.length).toBeGreaterThan(50);
    expect(text.length).toBeLessThanOrEqual(160);
  });
  it("points to an SVG favicon that exists", () => {
    expect(html).toContain('<link rel="icon" type="image/svg+xml" href="/favicon.svg" />');
    const svg = read("../public/favicon.svg");
    expect(svg.startsWith("<svg")).toBe(true);
    expect(svg).toContain('xmlns="http://www.w3.org/2000/svg"');
    expect(svg).toContain("viewBox");
    expect(svg.length).toBeLessThan(2000);
  });
  it("keeps the title and a theme colour", () => {
    expect(html).toContain("<title>BREAKPOINT</title>");
    expect(html).toContain('<meta name="theme-color"');
  });
});

describe("build config", () => {
  const config = read("../vite.config.ts");
  it("puts katex and react in their own files so the main file stays small", () => {
    expect(config).toContain("codeSplitting");
    expect(config).toMatch(/name: "katex"/);
    expect(config).toMatch(/name: "react"/);
  });
});

describe("lazy screens", () => {
  it("loads the matrix and series screens only when a level needs them", () => {
    expect(app).toMatch(/lazy\(\(\) =>\s*import\("\.\/MatrixEditor"\)/);
    expect(app).toMatch(/lazy\(\(\) =>\s*import\("\.\/SeriesEditor"\)/);
    expect(app).not.toMatch(/^import .* from "\.\/MatrixEditor";/m);
    expect(app).not.toMatch(/^import .* from "\.\/SeriesEditor";/m);
  });
  it("shows a placeholder while one loads", () => {
    expect(app).toContain("<Suspense");
  });
});
