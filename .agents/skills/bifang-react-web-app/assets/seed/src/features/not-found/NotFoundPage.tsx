import { Anchor, Container, Paper, Stack, Text, Title } from "@mantine/core"
import { Link } from "@tanstack/react-router"
import { useTranslation } from "react-i18next"

/** 说明 NotFoundPage 的稳定结构与职责边界。 */
export function NotFoundPage() {
  const { t } = useTranslation()

  return (
    <main className="page-shell">
      <Container size="sm">
        <Paper radius="lg" p="xl" withBorder>
          <Stack gap="md">
            <Title order={1}>{t("notFoundTitle")}</Title>
            <Text c="dimmed">{t("notFoundDescription")}</Text>
            <Anchor component={Link} to="/">
              {t("backHome")}
            </Anchor>
          </Stack>
        </Paper>
      </Container>
    </main>
  )
}
