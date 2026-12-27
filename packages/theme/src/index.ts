/**
 * @fit-internal/theme — FitUI 2.0 设计系统主题包。
 * 纯 CSS + TS，不依赖 vue 与任何业务组件。
 * 样式入口：`@fit-internal/theme/styles`（primitive → semantic → semantic-tokens → base）。
 */
export type { FitThemeMode, FitResolvedTheme, FitSize, FitColor, FitVariant } from './types'
export { FIT_THEME_ATTRIBUTE, FIT_THEME_STORAGE_KEY } from './constants'
export { normalizeHex, contrastRatio, derivePrimaryPalette } from './color'
export type { FitPrimaryPalette } from './color'
export { createThemeInitScript } from './init-script'
export type { ThemeInitScriptOptions } from './init-script'
export {
  FIT_STATE_MATRIX_COMPONENTS,
  FIT_STATE_MATRIX_STATES,
  getStateMatrixCellId,
  getStateMatrixComponent,
  getStateMatrixStatesFor,
} from './state-matrix'
export type { FitStateDefinition, FitStateKey, FitStateMatrixComponent } from './state-matrix'
