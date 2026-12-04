// vitest.config.ts (project root, next to package.json)
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    // Makes "@/lib/..." work in tests, like the "@/*" path in tsconfig.json
    alias: { "@": fileURLToPath(new URL(".", import.meta.url)) },
  },
  test: {
    environment: "node",             // default; useRun.test.ts switches to jsdom itself
    include: ["**/*.test.ts"], // helpers.ts is not matched, so it never runs as a test
  },
});