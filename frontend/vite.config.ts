import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // Development only: lets the dev server answer on a remote preview address.
    allowedHosts: true,
    proxy: { "/api": "http://127.0.0.1:4000" },
  },
});
