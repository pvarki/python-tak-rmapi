import path from "path";

import { federation } from "@module-federation/vite";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig(() => {
  return {
    server: {
      fs: {
        allow: [".", "../shared"],
      },
      proxy: {
        "/ui/tak": {
          target: "http://localhost:4174",
          rewrite: (path) => path.replace(/^\/ui\/tak/, ""),
        },
      },
    },
    build: {
      target: "chrome89",
      emptyOutDir: true,
      rollupOptions: {
        preserveEntrySignatures: "exports-only",
      },
    },
    plugins: [
      federation({
        filename: "remoteEntry.js",
        name: "tak-integration",
        exposes: {
          "./remote-ui": "./src/App.tsx",
        },
        remotes: {},
        shared: {
          react: { singleton: true },
          i18next: { singleton: true },
          "react-i18next": { singleton: true },
          "@tanstack/react-router": { singleton: true },
        },
        dts: false,
      }),
      react(),
      tailwindcss(),
    ],
    resolve: {
      alias: { "@": path.resolve(__dirname, "./src") },
    },
    define: {
      __USE_GLOBAL_CSS__: JSON.stringify(
        process.env.VITE_USE_GLOBAL_CSS === "true",
      ),
    },
  };
});
