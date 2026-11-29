// @vitest-environment jsdom
import { Component, type PropsWithChildren } from "react"
import { createRoot } from "react-dom/client"
import { act } from "@testing-library/react"
import { expect, test, vi } from "vitest"
import { reactRootErrorHandlers } from "./reactRoot"

/** 用真实 React 边界验证根级已捕获错误的上报路径。 */
class TestBoundary extends Component<PropsWithChildren, { failed: boolean }> {
  state = { failed: false }
  /** 标记渲染错误，交给安全的测试回退界面。 */
  static getDerivedStateFromError() {
    return { failed: true }
  }
  /** 保留正常子树或显示已捕获错误的回退文案。 */
  render() {
    return this.state.failed ? <p>Safe fallback</p> : this.props.children
  }
}

/** 抛出包含诊断内容的渲染错误，验证框架不会直接输出 Error。 */
function BrokenPage(): never {
  throw new Error("Root render failed")
}

// 用真实根渲染验证异常只进入结构化 sink，而非原始 Error console 参数。
test("React catches render errors through the structured root handler", async () => {
  const error = vi.spyOn(console, "error").mockImplementation(() => undefined)
  const container = document.createElement("div")
  document.body.append(container)
  const root = createRoot(container, reactRootErrorHandlers)
  try {
    await act(async () => {
      root.render(
        <TestBoundary>
          <BrokenPage />
        </TestBoundary>
      )
    })
    expect(error).toHaveBeenCalledTimes(1)
    expect(error.mock.calls[0]).toEqual([
      expect.objectContaining({
        level: "error",
        scope: "react",
        event: "react_caught",
        context: expect.objectContaining({ surface: "web", component: "react-root" })
      })
    ])
    expect(error.mock.calls[0]?.[0]).not.toBeInstanceOf(Error)
    expect(container.textContent).toBe("Safe fallback")
  } finally {
    await act(async () => root.unmount())
    container.remove()
    error.mockRestore()
  }
})
