import { createThemeContext, type ThemeState } from '../../../packages/composables/src/index'

// 初始主题优先级：?theme=light|dark > localStorage(fit-theme) > light（ADR-003）。
// 嵌入模式（声明 parentOrigin）与 URL 主题均为会话级覆盖，不回写持久化存储。
const params = new URLSearchParams(window.location.search)
const themeParam = params.get('theme')

export const urlTheme = themeParam === 'light' || themeParam === 'dark' ? themeParam : null
export const embedded = params.has('parentOrigin')

export const themeContext: ThemeState = createThemeContext({
  defaultTheme: urlTheme ?? 'light',
  persist: !embedded && urlTheme === null,
})

// createThemeContext 先读持久化记录；URL 主题须显式覆盖（persist=false 保证不回写）
if (urlTheme && themeContext.theme.value !== urlTheme) {
  themeContext.setTheme(urlTheme)
}
