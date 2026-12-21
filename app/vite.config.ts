// Builds the React app. The client bundle goes into ../public/assets (served
// by Vercel next to the photos); the server bundle (dist-ssr) is used once at
// build time by ../build.mjs to write the finished HTML for / and /en/.
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  publicDir: false,
  build: {
    outDir: "../public",
    emptyOutDir: false,
    assetsDir: "assets",
    manifest: true,
    rollupOptions: { input: "src/main.tsx" },
  },
});
