import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  base: "./",
  plugins: [react()],
  // Local package archives can change without a version bump; restart with fresh browser module URLs.
  optimizeDeps: { exclude: ["@lopsta/rvg"], force: true },
  server: {
    host: "127.0.0.1",
    port: 5175,
    strictPort: true,
  },
  build: {
    outDir: "dist/renderer",
    emptyOutDir: true,
    sourcemap: false,
  },
});
