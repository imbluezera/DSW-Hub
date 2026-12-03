// Adapted from daltonmenezes/electron-app (MIT); see licenses/.

import { resolve } from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "electron-vite";
import pkg from "./package.json";
export default defineConfig({
  main: {
    build: {
      rollupOptions: { input: resolve("src/main/index.ts"), external: ["serialport", "node-hid", "usb"] },
    },
  },
  preload: {
    build: {
      rollupOptions: {
        input: resolve("src/preload/index.ts"),
        output: { format: "cjs", entryFileNames: "index.cjs" },
      },
    },
  },
  renderer: {
    resolve: { alias: { "@": resolve("src/renderer") } },
    define: { __APP_VERSION__: JSON.stringify(pkg.version) },
    plugins: [react(), tailwindcss()],
  },
});
