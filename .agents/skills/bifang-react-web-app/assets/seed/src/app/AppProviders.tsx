import { MantineProvider } from "@mantine/core"
import { QueryClientProvider } from "@tanstack/react-query"
import type { ReactNode } from "react"
import { colorSchemeManager } from "../data/storage/colorScheme"
import { queryClient } from "./queryClient"
import { HttpFeedback } from "../data/api/client/HttpErrorView"
import { theme } from "./theme"
import { designVariables } from "../theme/designTokens"

/** 说明 AppProvidersProps 的稳定结构与职责边界。 */
interface AppProvidersProps {
  children: ReactNode
}

/** 说明 AppProviders 的稳定结构与职责边界。 */
export function AppProviders({ children }: AppProvidersProps) {
  return (
    <MantineProvider
      theme={theme}
      cssVariablesResolver={designVariables}
      defaultColorScheme="auto"
      colorSchemeManager={colorSchemeManager}
    >
      <QueryClientProvider client={queryClient}>
        <HttpFeedback />
        {children}
      </QueryClientProvider>
    </MantineProvider>
  )
}
