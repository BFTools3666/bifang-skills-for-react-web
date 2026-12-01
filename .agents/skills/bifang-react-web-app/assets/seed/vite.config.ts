import react from "@vitejs/plugin-react"
import { tanstackRouter } from "@tanstack/router-plugin/vite"
import { defineConfig } from "vite"

export default defineConfig(({ mode }) => ({
  plugins: [
    tanstackRouter({
      target: "react",
      routesDirectory: "./src/routes",
      generatedRouteTree: "./src/routeTree.gen.ts",
      routeFileIgnorePattern: "\\.(test|spec)\\.[cm]?[jt]sx?$",
      autoCodeSplitting: true
    }),
    react()
  ],
  build: {
    outDir: ["test", "beta"].includes(mode) ? "dist-" + mode : "dist",
    sourcemap: false,
    rolldownOptions: {
      treeshake:
        mode === "beta" || mode === "release"
          ? { manualPureFunctions: ["console.debug", "console.info"] }
          : undefined
    }
  }
}))
