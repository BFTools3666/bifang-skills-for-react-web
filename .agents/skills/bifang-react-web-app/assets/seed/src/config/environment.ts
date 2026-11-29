import { createAppConfig, isReleaseStage } from "./environment.schema"

/** 说明 IS_RELEASE_BUILD 的稳定结构与职责边界。 */
export const IS_RELEASE_BUILD = isReleaseStage(import.meta.env.VITE_APP_ENV)

/** 说明 APP_CONFIG 的稳定结构与职责边界。 */
export const APP_CONFIG = createAppConfig({
  appEnv: import.meta.env.VITE_APP_ENV,
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL,
  logLevel: import.meta.env.VITE_LOG_LEVEL,
  requestTimeoutMs: import.meta.env.VITE_REQUEST_TIMEOUT_MS
})
