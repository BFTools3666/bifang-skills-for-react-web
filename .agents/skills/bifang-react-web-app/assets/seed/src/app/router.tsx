import { createRouter } from "@tanstack/react-router"
import { routeTree } from "../routeTree.gen"
import { routeStateDefaults } from "../features/route-state/RouteState"

export const router = createRouter({ routeTree, ...routeStateDefaults })

declare module "@tanstack/react-router" {
  /** 说明 Register 的稳定结构与职责边界。 */
  interface Register {
    router: typeof router
  }
}
