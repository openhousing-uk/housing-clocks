import { defineConfig } from "vitest/config";

// The golden tests: hand-worked cases in tests/golden/*.yaml, run through the engine.
export default defineConfig({
  test: { include: ["tests/golden/**/*.test.ts"] },
});
