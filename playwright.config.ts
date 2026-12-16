import { defineConfig } from "@playwright/test";

// Runs the game in the Chrome that is already installed (no browser download),
// against the dev server, which Playwright starts if it is not running.
// Set E2E_PORT to reuse a dev server that runs on another port.
const port = process.env.E2E_PORT ?? "5173";
const url = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: "e2e",
  timeout: 90_000,
  workers: 1,
  reporter: "list",
  use: {
    baseURL: url,
    channel: "chrome",
    viewport: { width: 360, height: 640 },
  },
  webServer: {
    command: `npx vite --host 127.0.0.1 --port ${port} --strictPort`,
    url,
    reuseExistingServer: true,
    timeout: 60_000,
  },
});
