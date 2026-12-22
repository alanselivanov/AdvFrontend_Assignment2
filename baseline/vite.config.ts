import { defineConfig } from "vite";

import react from "@vitejs/plugin-react";

import { fileURLToPath } from "node:url";

import { mockApi } from "../shared/server/mockApi";

import { bundleReport } from "../tools/bundleReport";

export default defineConfig({
  cacheDir: fileURLToPath(
    new URL("../node_modules/.vite-baseline", import.meta.url),
  ),
  optimizeDeps: {
    include: [
      "react-devtools-inline/frontend",
      "react-devtools-inline/backend",
      "react-is",
    ],
  },
  root: fileURLToPath(new URL(".", import.meta.url)),
  plugins: [react(), mockApi("baseline"), bundleReport("baseline")],
  server: {
    host: "127.0.0.1",
    port: 5174,
    strictPort: true,
    fs: { allow: [fileURLToPath(new URL("..", import.meta.url))] },
  },
  preview: { host: "127.0.0.1", port: 6174, strictPort: true },
  build: { emptyOutDir: true, sourcemap: true },
  resolve: { dedupe: ["react", "react-dom"] },
});
