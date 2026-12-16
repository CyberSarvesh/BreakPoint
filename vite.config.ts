import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  build: {
    rolldownOptions: {
      output: {
        // Keep the big libraries in their own files, so no file passes 500 kB
        // and the game's own code can change without the libraries reloading.
        codeSplitting: {
          groups: [
            { name: "katex", test: /node_modules[\\/]katex[\\/]/ },
            { name: "react", test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
          ],
        },
      },
    },
  },
  test: { include: ["src/**/*.test.ts"] },
});
