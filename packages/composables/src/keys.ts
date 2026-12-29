import type { InjectionKey } from 'vue'
import type { FitConfigContext } from './config-context'
import type { ThemeState } from './theme-context'

/** 生效主题上下文（含 Provider 局部覆盖后的解析结果），useTheme 消费。 */
export const THEME_CONTEXT_KEY: InjectionKey<ThemeState> = Symbol('fit-theme-context')

/** 根主题状态（全局用户设置），嵌套 Provider 复用以保证单实例。 */
export const THEME_STATE_KEY: InjectionKey<ThemeState> = Symbol('fit-theme-state')

/**
 * 全局配置上下文（尺寸/语言/品牌色/主题），useConfig 消费。
 * 使用全局 Symbol.for：UI 与 AI 包各自打包 composables 时仍共享同一注入键，
 * 使 Core 的 FitConfigProvider 与 AI 独立 FitAiConfigProvider 可跨包互操作。
 */
export const CONFIG_CONTEXT_KEY = Symbol.for('fit-config-context') as InjectionKey<FitConfigContext>
