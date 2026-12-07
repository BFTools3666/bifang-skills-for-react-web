import { createAppConfig, isReleaseStage } from "./environment.schema"
import { WORKSPACE_API_PREFIX } from "./workspaceApi"

const packagedConfig = globalThis.document
  ?.querySelector<HTMLMetaElement>('meta[name="bifang-web-config"]')
  ?.content

const workspaceProxyOrigin = import.meta.env.DEV && import.meta.env.MODE === "dev" &&
  import.meta.env.VITE_WORKSPACE_API_PROXY === "1" ? globalThis.location?.origin : undefined

/** 说明 APP_CONFIG 的稳定结构与职责边界。 */
export const APP_CONFIG = createAppConfig(packagedConfig ? JSON.parse(decodeURIComponent(packagedConfig)) : {
  appEnv: import.meta.env.VITE_APP_ENV,
  apiBaseUrl: workspaceProxyOrigin ? workspaceProxyOrigin + WORKSPACE_API_PREFIX : import.meta.env.VITE_API_BASE_URL,
  logLevel: import.meta.env.VITE_LOG_LEVEL,
  requestTimeoutMs: import.meta.env.VITE_REQUEST_TIMEOUT_MS
})

/** 说明 IS_RELEASE_BUILD 的稳定结构与职责边界。 */
export const IS_RELEASE_BUILD = isReleaseStage(APP_CONFIG.environment)
