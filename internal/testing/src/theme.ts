/** 测试主题模式（与 P02 的 data-fit-theme 属性约定对齐，集成时由 Lead 校准）。 */
export type FitTestThemeMode = 'light' | 'dark' | 'system'

/**
 * 在元素上设置 FitUI 主题约定属性 `data-fit-theme`。
 * system 表示跟随系统：移除属性，交由运行时媒体查询决定。
 */
export function setTheme(el: HTMLElement, mode: FitTestThemeMode): void {
  if (mode === 'system') el.removeAttribute('data-fit-theme')
  else el.setAttribute('data-fit-theme', mode)
}
