// Vitest setup for the tests in tests/.
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const path = (relative: string) => fileURLToPath(new URL(relative, import.meta.url));

export default defineConfig({
  // Next keeps JSX as is for its own compiler; the tests that render a page need it turned into calls.
  oxc: { jsx: { runtime: "automatic" } },
  resolve: { alias: { "@": path("."), "server-only": path("./tests/server-only.ts") } },
});
