// @vitest-environment jsdom
import "../i18n"
import { render, screen } from "@testing-library/react"
import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter
} from "@tanstack/react-router"
import { expect, test } from "vitest"
import i18n from "../i18n"
import { AppProviders } from "./AppProviders"
import { RootLayout } from "./RootLayout"

/** 验证根路径的工程注册不渲染演示首页，也不会误报未知页面。 */
test("mounts the root without a demo homepage", async () => {
  await i18n.changeLanguage("en")
  const root = createRootRoute({
    component: RootLayout,
    notFoundComponent: () => <h1>Missing route</h1>
  })
  const index = createRoute({ getParentRoute: () => root, path: "/" })
  const router = createRouter({
    routeTree: root.addChildren([index]),
    history: createMemoryHistory({ initialEntries: ["/"] })
  })
  render(
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>
  )
  expect(await screen.findByText("Build version: development")).toBeInTheDocument()
  expect(screen.queryByRole("heading")).not.toBeInTheDocument()
  expect(screen.queryByRole("button")).not.toBeInTheDocument()
})

/** 验证工程布局挂载调用方页面，构建版本继续随应用语言变化。 */
test("mounts a supplied page with the localized build version", async () => {
  await i18n.changeLanguage("en")
  const root = createRootRoute({ component: RootLayout })
  const page = createRoute({
    getParentRoute: () => root,
    path: "/",
    component: () => <main>Fixture content</main>
  })
  const router = createRouter({
    routeTree: root.addChildren([page]),
    history: createMemoryHistory({ initialEntries: ["/"] })
  })
  const view = render(
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>
  )
  expect(await screen.findByText("Fixture content")).toBeInTheDocument()
  expect(screen.getByText("Build version: development")).toBeInTheDocument()
  await i18n.changeLanguage("zh")
  expect(await screen.findByText("构建版本：development")).toBeInTheDocument()
  view.unmount()
  await i18n.changeLanguage("en")
})
