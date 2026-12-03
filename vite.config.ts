import { resolve } from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import pkg from "./package.json";
export default defineConfig({
  root: "src/renderer",
  resolve: { alias: { "@": resolve("src/renderer") } },
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  plugins: [react(), tailwindcss()],
  server: { host: "127.0.0.1" },
});
