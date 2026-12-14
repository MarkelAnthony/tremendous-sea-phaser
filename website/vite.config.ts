import { defineConfig } from "vite";

export default defineConfig({
  base: "./",
  build: {
    outDir: "out",
    emptyOutDir: true,
    sourcemap: true,
    rollupOptions: {
      input: {
        main: "index.html",
        rileyPhase2Review: "riley-phase2-review.html",
      },
    },
  },
});
