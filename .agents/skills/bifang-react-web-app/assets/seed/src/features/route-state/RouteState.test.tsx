// @vitest-environment jsdom
import "../../i18n"
import { act, cleanup, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { useQuery } from "@tanstack/react-query"
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Link,
  Outlet,
  RouterProvider
} from "@tanstack/react-router"
import { useState } from "react"
import type { ReactElement } from "react"
import { afterEach, expect, test, vi } from "vitest"
import { AppProviders } from "../../app/AppProviders"
import { Route as RootRoute } from "../../routes/__root"
import { RouteErrorContent, RoutePendingContent, routeStateDefaults } from "./RouteState"

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

/** 使用真实根路由和生产状态配置，只替换测试所需的页面与 loader。 */
function testRouter(
  options: { loader?: () => Promise<unknown>; component?: () => ReactElement } = {}
) {
  const root = createRootRoute({
    component: RootRoute.options.component,
    notFoundComponent: RootRoute.options.notFoundComponent
  })
  const index = createRoute({
    getParentRoute: () => root,
    path: "/",
    loader: options.loader,
    component: options.component ?? (() => <h1>Ready route</h1>)
  })
  return createRouter({
    ...routeStateDefaults,
    routeTree: root.addChildren([index]),
    history: createMemoryHistory({ initialEntries: ["/"] }),
    defaultPendingMs: 0,
    defaultPendingMinMs: 0
  })
}

/** 验证加载状态可感知且解析后呈现真正页面。 */
test("announces a slow loader and then shows the loaded route", async () => {
  let finish: (() => void) | undefined
  const pending = new Promise<void>((resolve) => {
    finish = resolve
  })
  const router = testRouter({ loader: () => pending })
  render(
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>
  )
  expect(await screen.findByRole("status")).toHaveTextContent("Loading page")
  expect(screen.getAllByRole("main")).toHaveLength(1)
  await act(async () => {
    finish?.()
    await pending
  })
  expect(await screen.findByRole("heading", { name: "Ready route" })).toBeInTheDocument()
  expect(screen.queryByRole("status")).not.toBeInTheDocument()
})

/** 验证慢子路由守卫只替换正文，并保留父布局节点和局部交互状态。 */
test("keeps a parent shell mounted while a child guard is pending", async () => {
  vi.spyOn(console, "error").mockImplementation(() => undefined)
  let finish: (() => void) | undefined
  const pending = new Promise<void>((resolve) => {
    finish = resolve
  })
  const beforeLoad = vi.fn(() => pending)
  const loader = vi
    .fn()
    .mockRejectedValueOnce(new Error("private child failure"))
    .mockResolvedValue(undefined)
  /** 用持久父布局和局部状态验证正文插槽，不预置产品或认证实现。 */
  function Shell(): ReactElement {
    const [collapsed, setCollapsed] = useState(false)
    return (
      <>
        <nav aria-label="Workspace navigation">
          <label>
            <input
              type="checkbox"
              checked={collapsed}
              onChange={(event) => setCollapsed(event.currentTarget.checked)}
            />
            Collapse navigation
          </label>
          <Link<typeof router, string, "/workspace/first"> to="/workspace/first" preload={false}>
            First page
          </Link>
          <Link<typeof router, string, "/workspace/second"> to="/workspace/second" preload={false}>
            Second page
          </Link>
        </nav>
        <main>
          <Outlet />
        </main>
        <footer aria-label="Layout context">Stable context</footer>
      </>
    )
  }
  const root = createRootRoute({ component: () => <Outlet /> })
  const layout = createRoute({ getParentRoute: () => root, path: "workspace", component: Shell })
  const first = createRoute({
    getParentRoute: () => layout,
    path: "first",
    component: () => <h1>First content</h1>
  })
  const second = createRoute({
    getParentRoute: () => layout,
    path: "second",
    beforeLoad,
    loader,
    pendingComponent: RoutePendingContent,
    errorComponent: RouteErrorContent,
    component: () => <h1>Second content</h1>
  })
  const router = createRouter({
    ...routeStateDefaults,
    routeTree: root.addChildren([layout.addChildren([first, second])]),
    history: createMemoryHistory({ initialEntries: ["/workspace/first"] }),
    defaultPendingMs: 0,
    defaultPendingMinMs: 0
  })
  const user = userEvent.setup()
  render(
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>
  )
  await screen.findByRole("heading", { name: "First content" })
  const navigation = screen.getByRole("navigation", { name: "Workspace navigation" })
  const context = screen.getByRole("contentinfo", { name: "Layout context" })
  await user.click(screen.getByRole("checkbox", { name: "Collapse navigation" }))
  await user.click(screen.getByRole("link", { name: "Second page" }))
  expect(await screen.findByRole("status")).toHaveTextContent("Loading page")
  expect(loader).not.toHaveBeenCalled()
  expect(screen.queryByRole("heading", { name: "Second content" })).not.toBeInTheDocument()
  expect(screen.getByRole("navigation", { name: "Workspace navigation" })).toBe(navigation)
  expect(screen.getByRole("contentinfo", { name: "Layout context" })).toBe(context)
  expect(screen.getByRole("checkbox", { name: "Collapse navigation" })).toBeChecked()
  expect(screen.getAllByRole("main")).toHaveLength(1)
  await act(async () => {
    finish?.()
    await pending
  })
  expect(await screen.findByRole("alert")).toHaveTextContent("Unable to open this page")
  expect(screen.queryByText("private child failure")).not.toBeInTheDocument()
  expect(screen.getAllByRole("main")).toHaveLength(1)
  expect(screen.getByRole("navigation", { name: "Workspace navigation" })).toBe(navigation)
  expect(screen.getByRole("contentinfo", { name: "Layout context" })).toBe(context)
  expect(screen.getByRole("checkbox", { name: "Collapse navigation" })).toBeChecked()
  await user.click(screen.getByRole("button", { name: "Retry page" }))
  await screen.findByRole("heading", { name: "Second content" })
  expect(loader).toHaveBeenCalledTimes(2)
  expect(router.state.location.pathname).toBe("/workspace/second")
  expect(screen.getByRole("contentinfo", { name: "Layout context" })).toBe(context)
  await act(async () => {
    router.history.back()
  })
  await screen.findByRole("heading", { name: "First content" })
  expect(screen.getByRole("navigation", { name: "Workspace navigation" })).toBe(navigation)
  expect(screen.getByRole("checkbox", { name: "Collapse navigation" })).toBeChecked()
})

/** 验证首次加载失败不会暴露异常，重试真正重新执行 loader。 */
test("recovers a failed loader through the retry action", async () => {
  vi.spyOn(console, "error").mockImplementation(() => undefined)
  const loader = vi
    .fn()
    .mockRejectedValueOnce(new Error("private server failure"))
    .mockResolvedValue(undefined)
  const router = testRouter({ loader })
  const user = userEvent.setup()
  render(
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>
  )
  expect(await screen.findByRole("alert")).toHaveTextContent("Unable to open this page")
  expect(screen.queryByText("private server failure")).not.toBeInTheDocument()
  await user.click(screen.getByRole("button", { name: "Retry page" }))
  expect(await screen.findByRole("heading", { name: "Ready route" })).toBeInTheDocument()
  expect(loader).toHaveBeenCalledTimes(2)
})

/** 验证持续失败保留恢复入口，连续重试都会重新执行 loader。 */
test("keeps persistent loader failures recoverable", async () => {
  vi.spyOn(console, "error").mockImplementation(() => undefined)
  const loader = vi.fn().mockRejectedValue(new Error("private repeated failure"))
  const router = testRouter({ loader })
  const user = userEvent.setup()
  render(
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>
  )
  await screen.findByRole("alert")
  await user.click(screen.getByRole("button", { name: "Retry page" }))
  await waitFor(() => expect(loader).toHaveBeenCalledTimes(2))
  await waitFor(() => expect(screen.getByRole("button", { name: "Retry page" })).toBeEnabled())
  expect(screen.getByRole("alert")).toHaveTextContent("Unable to open this page")
  expect(screen.queryByText("private repeated failure")).not.toBeInTheDocument()
  await user.click(screen.getByRole("button", { name: "Retry page" }))
  await waitFor(() => expect(loader).toHaveBeenCalledTimes(3))
  await waitFor(() => expect(screen.getByRole("button", { name: "Retry page" })).toBeEnabled())
})

/** 验证真实 Query 连续失败后，每次重试都能重置读取边界并最终恢复。 */
test("resets failed Query reads on every retry", async () => {
  vi.spyOn(console, "error").mockImplementation(() => undefined)
  const queryFn = vi
    .fn()
    .mockRejectedValueOnce(new Error("first query failure"))
    .mockRejectedValueOnce(new Error("second query failure"))
    .mockResolvedValue("Recovered query")
  /** 用真实 Query 的抛错行为验证路由 fallback 与缓存边界协作。 */
  function QueryPage() {
    const { data } = useQuery({
      queryKey: ["route-state-retry-test"],
      queryFn,
      retry: false,
      throwOnError: true,
      staleTime: Infinity,
      gcTime: 0
    })
    return <h1>{data ?? "Loading query"}</h1>
  }
  const router = testRouter({ component: QueryPage })
  const user = userEvent.setup()
  render(
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>
  )
  await screen.findByRole("alert")
  await user.click(screen.getByRole("button", { name: "Retry page" }))
  await waitFor(() => expect(queryFn).toHaveBeenCalledTimes(2))
  await screen.findByRole("alert")
  await user.click(screen.getByRole("button", { name: "Retry page" }))
  expect(await screen.findByRole("heading", { name: "Recovered query" })).toBeInTheDocument()
  expect(queryFn).toHaveBeenCalledTimes(3)
})

/** 验证慢重试期间双击不会再次执行 loader。 */
test("prevents repeated retry while the loader is pending", async () => {
  vi.spyOn(console, "error").mockImplementation(() => undefined)
  let finish: (() => void) | undefined
  const pending = new Promise<void>((resolve) => {
    finish = resolve
  })
  const loader = vi
    .fn()
    .mockRejectedValueOnce(new Error("initial failure"))
    .mockImplementation(() => pending)
  const router = testRouter({ loader })
  const user = userEvent.setup()
  render(
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>
  )
  await screen.findByRole("alert")
  await user.dblClick(screen.getByRole("button", { name: "Retry page" }))
  expect(loader).toHaveBeenCalledTimes(2)
  await act(async () => {
    finish?.()
    await pending
  })
  expect(await screen.findByRole("heading", { name: "Ready route" })).toBeInTheDocument()
})

/** 验证页面渲染异常由路由安全接管，修复原因后可以重新呈现。 */
test("contains route render errors and recovers after retry", async () => {
  const errorLog = vi.spyOn(console, "error").mockImplementation(() => undefined)
  let broken = true
  /** 模拟页面渲染边界，不把原始错误交给用户界面。 */
  function Page() {
    if (broken) throw new Error("private render failure")
    return <h1>Recovered render</h1>
  }
  const router = testRouter({ component: Page })
  const user = userEvent.setup()
  render(
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>
  )
  await screen.findByRole("alert")
  expect(screen.queryByText("private render failure")).not.toBeInTheDocument()
  expect(errorLog).toHaveBeenCalledWith(expect.objectContaining({ event: "route_failed" }))
  broken = false
  await user.click(screen.getByRole("button", { name: "Retry page" }))
  expect(await screen.findByRole("heading", { name: "Recovered render" })).toBeInTheDocument()
})

/** 验证未知地址走 404 而非系统错误，首页链接仍能完成真实导航。 */
test("returns home from an unknown route without an error retry", async () => {
  const router = testRouter()
  router.history.replace("/missing")
  const user = userEvent.setup()
  render(
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>
  )
  expect(await screen.findByRole("heading", { name: "Page not found" })).toBeInTheDocument()
  expect(screen.queryByRole("button", { name: "Retry page" })).not.toBeInTheDocument()
  await user.click(screen.getByRole("link", { name: "Back to home" }))
  expect(await screen.findByRole("heading", { name: "Ready route" })).toBeInTheDocument()
})
