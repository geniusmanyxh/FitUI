import { computed, type ComputedRef } from 'vue'
import { useConfig } from '@fit-internal/composables'
import {
  getFitLocaleMessages,
  resolveFitLocale,
  type FitLocale,
  type FitLocaleMessages,
} from './messages'

/** useLocale 返回的语言上下文（locale 与文案字典均为响应式）。 */
export interface FitLocaleContext {
  /** 解析后的内置语言标记（未识别值回退 zh-CN）。 */
  locale: ComputedRef<FitLocale>
  /** 当前语言对应的类型化文案字典。 */
  messages: ComputedRef<FitLocaleMessages>
}

/**
 * 获取当前语言上下文。
 * 读取 FitConfigProvider 注入的 locale（无 Provider 时默认 zh-CN）；
 * locale 变化时 locale 与 messages 响应式更新，未识别语言回退 zh-CN。
 */
export function useLocale(): FitLocaleContext {
  const config = useConfig()
  const locale = computed(() => resolveFitLocale(config.locale?.value))
  const messages = computed(() => getFitLocaleMessages(locale.value))
  return { locale, messages }
}

export {
  enUSLocaleMessages,
  fitLocaleMessages,
  getFitLocaleMessages,
  resolveFitLocale,
  zhCNLocaleMessages,
} from './messages'
export type {
  FitAlertLocaleMessages,
  FitBreadcrumbLocaleMessages,
  FitCodeBlockLocaleMessages,
  FitDatePickerLocaleMessages,
  FitDateRangePickerLocaleMessages,
  FitDialogLocaleMessages,
  FitDrawerLocaleMessages,
  FitEmptyLocaleMessages,
  FitFormLocaleMessages,
  FitInputLocaleMessages,
  FitInputNumberLocaleMessages,
  FitLoadingLocaleMessages,
  FitLocale,
  FitLocaleMessages,
  FitMenuLocaleMessages,
  FitMessageLocaleMessages,
  FitNotificationLocaleMessages,
  FitPaginationLocaleMessages,
  FitProgressLocaleMessages,
  FitSelectLocaleMessages,
  FitTableLocaleMessages,
  FitTabsLocaleMessages,
  FitTagLocaleMessages,
  FitTimePickerLocaleMessages,
  FitUploadLocaleMessages,
} from './messages'
