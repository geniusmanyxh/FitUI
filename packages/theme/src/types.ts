/** 主题模式：亮色 / 暗色 / 跟随系统。 */
export type FitThemeMode = 'light' | 'dark' | 'system'

/** 解析后的生效主题（system 解析为 light 或 dark）。 */
export type FitResolvedTheme = 'light' | 'dark'

/** 控件尺寸档位，md 为默认。 */
export type FitSize = 'sm' | 'md' | 'lg'

/** 组件语义色档位：主色 / 中性 / 成功 / 警告 / 危险 / 信息。 */
export type FitColor = 'primary' | 'neutral' | 'success' | 'warning' | 'danger' | 'info'

/** 组件外观变体：实心 / 描边 / 柔和底色 / 幽灵（透明带边框悬停） / 纯文本。 */
export type FitVariant = 'solid' | 'outline' | 'soft' | 'ghost' | 'text'
