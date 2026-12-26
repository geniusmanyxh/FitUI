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

// createThemeContext 无论 persist 与否都会先读持久化记录；须显式覆盖（persist=false 保证不回写）。
// 嵌入模式无 ?theme 时始终 light（与 index.html 防闪烁脚本一致），忽略宿主页面的持久化选择。
const initialTheme = urlTheme ?? (embedded ? 'light' : null)
if (initialTheme && themeContext.theme.value !== initialTheme) {
  themeContext.setTheme(initialTheme)
}
