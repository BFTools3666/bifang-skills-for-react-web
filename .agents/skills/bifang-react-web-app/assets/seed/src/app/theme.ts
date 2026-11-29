import { createTheme } from "@mantine/core"
import { BRAND } from "../brand"
import { BRAND_TEXT_LUMINANCE_THRESHOLD, createBrandScale } from "../theme/brandScale"
import { designTokens } from "../theme/designTokens"

export const theme = createTheme({
  ...designTokens,
  colors: { brand: createBrandScale(BRAND.primaryColor) },
  primaryColor: "brand",
  primaryShade: { light: 6, dark: 4 },
  autoContrast: true,
  luminanceThreshold: BRAND_TEXT_LUMINANCE_THRESHOLD,
  focusRing: "auto",
  respectReducedMotion: true
})
