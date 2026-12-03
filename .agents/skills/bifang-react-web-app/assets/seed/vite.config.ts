import react from "@vitejs/plugin-react"
import { tanstackRouter } from "@tanstack/router-plugin/vite"
import { defineConfig } from "vite"

export default defineConfig(({ mode, command }) => ({
  plugins: [
    {
      name: "bifang-web-config",
      apply: "build",
      transformIndexHtml: () => {
        const config = process.env.BIFANG_WEB_CONFIG
        if (!config) throw new Error("Run pnpm run build to prepare the Web runtime configuration")
        return [{ tag: "meta", attrs: { name: "bifang-web-config", content: config }, injectTo: "head-prepend" }]
      }
    },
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
    outDir: (command === "build" && process.env.BIFANG_WEB_OUTPUT) ||
      (["test", "beta"].includes(mode) ? "dist-" + mode : "dist"),
    sourcemap: false,
    rolldownOptions: {
      treeshake:
        mode === "beta" || mode === "release"
          ? { manualPureFunctions: ["console.debug", "console.info"] }
          : undefined
    }
  }
}))
