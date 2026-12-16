// vite.config.ts
import path from "path";
import { defineConfig, loadEnv, type Plugin } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { nitro } from "nitro/vite";
import { intlayer } from "vite-intlayer";
import { visualizer } from "rollup-plugin-visualizer";

const analyze = process.env.ANALYZE === "true";

// Run the bundle analyzer only for the browser bundle (not ssr / nitro).
const clientOnly = (plugin: Plugin): Plugin => ({
  ...plugin,
  applyToEnvironment: (env) => env.name === "client",
});

export default defineConfig({
  server: {
    port: 3000,
  },
  plugins: [
    tanstackStart(),
    tailwindcss(),
    nitro(),
    viteReact(),
    intlayer(),
    ...(analyze
      ? [
          clientOnly(
            visualizer({
              filename: "stats/client.html",
              template: "treemap",
              gzipSize: true,
              brotliSize: true,
            }),
          ),
          clientOnly(
            visualizer({
              filename: "stats/client.json",
              template: "raw-data",
              gzipSize: true,
            }),
          ),
        ]
      : []),
  ],
  resolve: {
    tsconfigPaths: true,
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
  build: {
    cssMinify: "lightningcss",
    chunkSizeWarningLimit: 2000,
    sourcemap: false,
    minify: "esbuild",
  },
  nitro: {
    preset: "bun",
    plugins: ["./src/server/plugins/mqtt.ts"],
    rolldownConfig: {
      // Libraries (radix, TanStack, sonner, vaul, cmdk) start with "use client".
      // That directive only matters for React Server Components, which this app
      // does not use, so drop the bundler's notice that it is ignored. All other
      // logs go on to nitro's own warning filter.
      onLog(level, log, handler) {
        if (
          log.code === "MODULE_LEVEL_DIRECTIVE" &&
          log.message.includes('"use client"')
        ) {
          return;
        }
        handler(level, log);
      },
    },
    prerender: {
      routes: ["/", "/tank", "/table", "/journal"],
    },
  },
});
