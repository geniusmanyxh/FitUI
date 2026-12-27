import { computed, type ComputedRef } from 'vue'
import { useConfig } from '@fit-internal/composables'
import {
  getFitAiLocaleMessages,
  resolveFitAiLocale,
  type FitAiLocale,
  type FitAiLocaleMessages,
} from './messages'

/** useFitAiLocale 返回的语言上下文（locale 与文案字典均为响应式）。 */
export interface FitAiLocaleContext {
  /** 解析后的内置语言标记（未识别值回退 zh-CN）。 */
  locale: ComputedRef<FitAiLocale>
  /** 当前语言对应的类型化文案字典。 */
  messages: ComputedRef<FitAiLocaleMessages>
}

/**
 * 获取 AI 组件语言上下文。
 * 读取 FitAiConfigProvider（或 Core FitConfigProvider）注入的 locale，无 Provider 时默认 zh-CN；
 * locale 变化时响应式更新，未识别语言回退 zh-CN。
 */
export function useFitAiLocale(): FitAiLocaleContext {
  const config = useConfig()
  const locale = computed(() => resolveFitAiLocale(config.locale?.value))
  const messages = computed(() => getFitAiLocaleMessages(locale.value))
  return { locale, messages }
}

export { default as FitAiConfigProvider } from './config-provider.vue'
export type { FitAiConfigProviderProps } from './types'
export {
  enUSAiLocaleMessages,
  fitAiLocaleMessages,
  getFitAiLocaleMessages,
  resolveFitAiLocale,
  zhCNAiLocaleMessages,
} from './messages'
export type {
  FitAiBubbleListLocaleMessages,
  FitAiBubbleLocaleMessages,
  FitAiChatLocaleMessages,
  FitAiLocale,
  FitAiLocaleMessages,
  FitAiMarkdownLocaleMessages,
  FitAiPromptsLocaleMessages,
  FitAiSenderLocaleMessages,
} from './messages'
