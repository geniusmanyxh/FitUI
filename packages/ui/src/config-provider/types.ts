import type { FitSize, FitThemeMode } from '@fit-internal/theme'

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
} from '../locale/messages'

/** FitConfigProvider 属性（均可选，未设置项继承上层 Provider 或全局默认）。 */
export interface FitConfigProviderProps {
  /** 局部主题覆盖：light/dark 强制生效；system 跟随 OS；未设置继承上层/全局用户设置。 */
  theme?: FitThemeMode
  /** 控件尺寸档位（sm 28 / md 36 / lg 44px），默认 md，可继承上层。 */
  size?: FitSize
  /** 自定义品牌主色（hex），派生 hover/active/on-primary 并以 CSS 变量注入子树。 */
  primaryColor?: string
  /** 语言标记，默认 zh-CN，可继承上层；内置 zh-CN / en-US，未识别值回退 zh-CN。 */
  locale?: string
  /** 根 Provider 主题持久化的 localStorage 键，默认 fit-theme；嵌套 Provider 忽略此项。 */
  storageKey?: string
}
