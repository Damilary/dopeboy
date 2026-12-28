import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      "server-only": fileURLToPath(new URL("./src/test/empty.ts", import.meta.url)),
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
    clearMocks: true,
    restoreMocks: true,
    pool: "forks",
    // The catalogue/order integration tests share one SQLite file. Serial
    // file execution prevents Windows SQLite schema/seed races while keeping
    // each test file isolated in a forked worker.
    fileParallelism: false,
    testTimeout: 20000,
    exclude: ["node_modules/**", ".next/**", "tmp_test/**"],
  },
});
