import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  test: {
    // Node is the default; component tests opt into jsdom with a docblock comment.
    environment: "node",
    include: ["**/*.test.ts", "**/*.test.tsx"],
    exclude: ["node_modules", "vendor", ".next"],
    coverage: {
      provider: "v8",
      include: ["lib/**/*.ts"],
    },
  },
  resolve: {
    // The vendored map library is a file: dependency with its own node_modules, so a
    // fresh `npm ci` inside vendor/world-map can install a second React. Force the
    // app's copy for tests; two Reacts produce "Invalid hook call".
    dedupe: ["react", "react-dom"],
    alias: {
      "@": root,
      react: path.join(root, "node_modules", "react"),
      "react-dom": path.join(root, "node_modules", "react-dom"),
    },
  },
});
