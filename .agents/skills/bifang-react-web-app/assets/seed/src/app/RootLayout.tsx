import { Text } from "@mantine/core"
import { Outlet } from "@tanstack/react-router"
import { useTranslation } from "react-i18next"
import { BUILD_VERSION } from "../buildVersion"

/** 挂载真实子路由并保留工程构建版本，不生成默认产品页面。 */
export function RootLayout() {
  const { t } = useTranslation()
  return (
    <>
      <Outlet />
      <footer>
        <Text c="dimmed" size="xs">
          {t("buildVersion", { version: BUILD_VERSION })}
        </Text>
      </footer>
    </>
  )
}
