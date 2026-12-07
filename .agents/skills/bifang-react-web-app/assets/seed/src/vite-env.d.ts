/// <reference types="vite/client" />

/** 说明 ImportMetaEnv 的稳定结构与职责边界。 */
interface ImportMetaEnv {
  readonly VITE_APP_ENV: "dev" | "test" | "beta" | "release"
  readonly VITE_API_BASE_URL: string
  readonly VITE_WORKSPACE_API_PROXY?: "1"
  readonly VITE_BUILD_VERSION?: string
  readonly VITE_LOG_LEVEL: "debug" | "info" | "warn" | "error"
  readonly VITE_REQUEST_TIMEOUT_MS: string
}

/** 说明 ImportMeta 的稳定结构与职责边界。 */
interface ImportMeta {
  readonly env: ImportMetaEnv
}
