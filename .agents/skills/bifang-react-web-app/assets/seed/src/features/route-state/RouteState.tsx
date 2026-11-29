import { Anchor, Container, Loader, Paper, Stack, Text } from "@mantine/core"
import { useQueryErrorResetBoundary } from "@tanstack/react-query"
import { Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router"
import { HttpErrorView } from "../../data/api/client/HttpErrorView"
import { useEffect, useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import { createLogger } from "../../observability/logger"

const logger = createLogger("router")

/** 呈现正文插槽内的本地化加载状态，由外层布局拥有主内容 landmark。 */
export function RoutePendingContent() {
  const { t } = useTranslation()
  return (
    <section>
      <Container size="sm">
        <Stack align="center" role="status" aria-live="polite" aria-atomic="true">
          <Loader aria-hidden="true" />
          <Text>{t("routeLoading")}</Text>
        </Stack>
      </Container>
    </section>
  )
}

/** 为独立页面提供主内容 landmark，工作区子路由使用 Content 版本。 */
export function RoutePendingPage() {
  return (
    <main className="page-shell">
      <RoutePendingContent />
    </main>
  )
}

/** 隐藏原始异常，以显式重试恢复路由和 Query 边界，不重放 mutation。 */
export function RouteErrorContent({ error }: ErrorComponentProps) {
  const { t } = useTranslation()
  const router = useRouter()
  const { reset } = useQueryErrorResetBoundary()
  const [retrying, setRetrying] = useState(false)
  const inFlight = useRef(false)
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    reset()
    return () => {
      mounted.current = false
    }
  }, [reset])

  /** 等待路由重新加载，防止重复点击并避免卸载后更新界面。 */
  async function retry(): Promise<void> {
    if (inFlight.current) return
    inFlight.current = true
    setRetrying(true)
    try {
      reset()
      await router.invalidate({ sync: true })
    } catch {
      logger.error("route_retry_failed", { surface: "web", reason: "retry_failed" })
    } finally {
      inFlight.current = false
      if (mounted.current) setRetrying(false)
    }
  }

  return (
    <section>
      <Container size="sm">
        <Paper radius="lg" p="xl" withBorder>
          <HttpErrorView
            error={error}
            headingOrder={1}
            onRetry={retry}
            retrying={retrying}
            homeLink={
              <Anchor component={Link} to="/">
                {t("backHome")}
              </Anchor>
            }
          />
        </Paper>
      </Container>
    </section>
  )
}

/** 为独立错误页提供主内容 landmark，不将页面布局嵌入工作区正文。 */
export function RouteErrorPage(props: ErrorComponentProps) {
  return (
    <main className="page-shell">
      <RouteErrorContent {...props} />
    </main>
  )
}

/** 默认状态只接管路由加载和渲染，404 保留独立语义，异常统一进入安全日志。 */
export const routeStateDefaults = {
  defaultPendingComponent: RoutePendingPage,
  defaultErrorComponent: RouteErrorPage,
  defaultOnCatch: (error: unknown) => logger.error("route_failed", { surface: "web", error })
}
