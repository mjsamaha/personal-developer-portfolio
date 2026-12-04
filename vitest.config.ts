import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": process.cwd() } },
  test: {
    environment: "edge-runtime",
    server: { deps: { inline: ["convex-test"] } },
    include: ["tests/convex/**/*.test.ts", "tests/unit/**/*.test.ts"],
    passWithNoTests: true,
  },
});
