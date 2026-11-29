import "@mantine/core/styles.css"
import "./styles.css"
import "./i18n"
import { RouterProvider } from "@tanstack/react-router"
import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { AppProviders } from "./app/AppProviders"
import { router } from "./app/router"
import { AppErrorBoundary } from "./observability/AppErrorBoundary"
import { createLogger } from "./observability/logger"
import { reactRootErrorHandlers } from "./observability/reactRoot"

const root = document.getElementById("root")
const logger = createLogger("bootstrap")

const handleWindowError = (event: ErrorEvent) => {
  logger.error("window_error", { error: event.error ?? event.message, surface: "web" })
}
const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
  logger.error("unhandled_rejection", { error: event.reason, surface: "web" })
}
window.addEventListener("error", handleWindowError)
window.addEventListener("unhandledrejection", handleUnhandledRejection)
import.meta.hot?.dispose(() => {
  window.removeEventListener("error", handleWindowError)
  window.removeEventListener("unhandledrejection", handleUnhandledRejection)
})

if (root === null) throw new Error("Missing #root element")

if (import.meta.env.VITE_APP_ENV !== "release") {
  logger.info("application_started", { surface: "web" })
}

createRoot(root, reactRootErrorHandlers).render(
  <StrictMode>
    <AppErrorBoundary>
      <AppProviders>
        <RouterProvider router={router} />
      </AppProviders>
    </AppErrorBoundary>
  </StrictMode>
)
