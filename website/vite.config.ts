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
        branchPhase4Review: "branch-phase4-playback.html",
        combinedReview: "combined-animation-review.html",
        contactIntegrationReview: "contact-integration-review.html",
        sailingPixelReview: "sailing-pixel-review.html",
      },
    },
  },
});
