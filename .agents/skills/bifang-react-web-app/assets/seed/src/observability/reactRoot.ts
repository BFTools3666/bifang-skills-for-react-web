import type { RootOptions } from "react-dom/client"
import { createLogger } from "./logger"

const logger = createLogger("react")

/** 不传递 componentStack；所有 React 根错误都由 logger 按环境归一化。 */
export const reactRootErrorHandlers = {
  /** 将已被 UI 边界处理的异常归一化，替代 React 的原始 console 输出。 */
  onCaughtError(error: unknown) {
    logger.error("react_caught", { surface: "web", component: "react-root", error })
  },
  /** 记录没有边界承接的根渲染错误，不展开框架的组件栈。 */
  onUncaughtError(error: unknown) {
    logger.error("react_uncaught", { surface: "web", component: "react-root", error })
  },
  /** 以 warn 记录 React 自动恢复事件，不把恢复视为未处理失败。 */
  onRecoverableError(error: unknown) {
    logger.warn("react_recovered", { surface: "web", component: "react-root", error })
  }
} satisfies RootOptions
