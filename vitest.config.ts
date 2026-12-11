import { defineConfig, configDefaults } from "vitest/config";
import path from "node:path";

// Unit/component tests live co-located with source or under tests/ (QA owns the
// Playwright regression in tests/e2e). QA's TEST-PLAN may extend this config.
export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "."),
      "@fontsource": path.resolve(__dirname, "node_modules/@fontsource"),
    },
  },
  esbuild: { jsx: "automatic" },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./tests/setup.ts"],
    include: ["tests/**/*.test.{ts,tsx}"],
    exclude: [...configDefaults.exclude, "tests/e2e/**"],
  },
});
