import { fileURLToPath, URL } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

/**
 * `npm run build`         production build (code-split, service worker, browser-history routing)
 * `npm run build:preview` one self-contained HTML file (in-memory routing, inlined assets)
 *                         for hosting a shareable demo where only a single page can be served
 */
export default defineConfig(({ mode }) => {
  const single = mode === "preview";
  return {
    plugins: single ? [react(), viteSingleFile()] : [react()],
    resolve: {
      alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
    },
    build: single
      ? { target: "es2022", outDir: "dist-preview" }
      : {
          target: "es2022",
          rollupOptions: {
            output: {
              manualChunks: {
                react: ["react", "react-dom", "react-router-dom"],
                motion: ["framer-motion"],
                radix: [
                  "@radix-ui/react-dialog",
                  "@radix-ui/react-dropdown-menu",
                  "@radix-ui/react-tooltip",
                  "@radix-ui/react-tabs",
                  "@radix-ui/react-select",
                  "@radix-ui/react-popover",
                ],
                charts: ["recharts"],
              },
            },
          },
        },
  };
});
