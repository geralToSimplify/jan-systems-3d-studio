import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Em desenvolvimento serve na raiz (porta 3000); no build usa a subpasta do GitHub Pages.
export default defineConfig(({ command }) => ({
  plugins: [react()],
  base: command === "build" ? "/jan-systems-3d-studio/" : "/",
  build: {
    rollupOptions: {
      output: {
        manualChunks: { three: ["three"] }
      }
    }
  },
  server: {
    host: "0.0.0.0",
    port: 3000,
    allowedHosts: true
  }
}));
