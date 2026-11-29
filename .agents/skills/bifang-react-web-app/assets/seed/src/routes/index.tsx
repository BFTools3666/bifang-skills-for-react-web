import { createFileRoute } from "@tanstack/react-router"

/** 注册根路径供宿主路由匹配，页面内容由产品实现提供。 */
export const Route = createFileRoute("/")({})
