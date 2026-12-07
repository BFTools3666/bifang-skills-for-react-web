import react from "@vitejs/plugin-react"
import { tanstackRouter } from "@tanstack/router-plugin/vite"
import { defineConfig, loadEnv, type ServerOptions } from "vite"
import { createAppConfig } from "./src/config/environment.schema.ts"
import { WORKSPACE_API_PREFIX } from "./src/config/workspaceApi.ts"

function workspaceApiServer(mode: string): ServerOptions | undefined {
  if (mode !== "dev") return undefined
  const env = loadEnv(mode, process.cwd())
  if (env.VITE_WORKSPACE_API_PROXY !== "1") return undefined
  const { apiBaseUrl } = createAppConfig({
    appEnv: env.VITE_APP_ENV,
    apiBaseUrl: env.VITE_API_BASE_URL,
    logLevel: env.VITE_LOG_LEVEL,
    requestTimeoutMs: env.VITE_REQUEST_TIMEOUT_MS
  })
  if (!apiBaseUrl) throw new Error("VITE_API_BASE_URL is required for the Workspace API proxy")
  return {
    proxy: {
      [WORKSPACE_API_PREFIX + "/"]: {
        target: apiBaseUrl,
        changeOrigin: true,
        rewrite: (requestPath) => requestPath.slice(WORKSPACE_API_PREFIX.length)
      }
    }
  }
}

export default defineConfig(({ mode, command, isPreview }) => ({
  server: command === "serve" && !isPreview ? workspaceApiServer(mode) : undefined,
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
