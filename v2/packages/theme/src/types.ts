/** 主题模式：亮色 / 暗色 / 跟随系统。 */
export type FitThemeMode = 'light' | 'dark' | 'system'

/** 解析后的生效主题（system 解析为 light 或 dark）。 */
export type FitResolvedTheme = 'light' | 'dark'

/** 控件尺寸档位，md 为默认。 */
export type FitSize = 'sm' | 'md' | 'lg'
