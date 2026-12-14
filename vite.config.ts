import react from "@vitejs/plugin-react"
import { defineConfig } from "vitest/config"

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5175,
    strictPort: true,
    // With the station server running locally (PORT=8787 CAMERA=off node station/server.mjs),
    // the dev app talks to it like the iPad talks to the Pi.
    proxy: {
      "/api": "http://localhost:8787",
      "/shots": "http://localhost:8787",
    },
  },
  preview: { port: 5175, strictPort: true },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts", "station/**/*.test.mjs"],
  },
})
