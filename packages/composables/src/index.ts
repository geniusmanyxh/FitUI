/**
 * @fit-internal/composables — FitUI 2.0 跨组件共享组合式函数。
 */
export { createThemeContext, useTheme } from './theme-context'
export type { ThemeState, ThemeContextOptions } from './theme-context'
export { useConfig } from './config-context'
export type { FitConfigContext, FitTeleportProps } from './config-context'
export { THEME_CONTEXT_KEY, THEME_STATE_KEY, CONFIG_CONTEXT_KEY } from './keys'
export type { FitThemeMode, FitResolvedTheme, FitSize } from '@fit-internal/theme'
