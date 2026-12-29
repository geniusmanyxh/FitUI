/**
 * FitConfigProvider — 全局配置提供者（主题/尺寸/语言/品牌色）。
 * 样式关联：包装层 display:contents，不参与布局。
 */
import './style/index.css'

export { default as FitConfigProvider } from './config-provider.vue'
export type { FitConfigProviderProps } from './types'
export {
  enUSLocaleMessages,
  fitLocaleMessages,
  getFitLocaleMessages,
  resolveFitLocale,
  useLocale,
  zhCNLocaleMessages,
} from '../locale'
export type { FitLocaleContext } from '../locale'
