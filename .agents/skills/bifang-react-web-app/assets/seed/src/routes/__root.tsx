import { createRootRoute } from "@tanstack/react-router"
import { RootLayout } from "../app/RootLayout"
import { NotFoundPage } from "../features/not-found/NotFoundPage"

/** 说明 Route 的稳定结构与职责边界。 */
export const Route = createRootRoute({
  component: RootLayout,
  notFoundComponent: NotFoundPage
})
