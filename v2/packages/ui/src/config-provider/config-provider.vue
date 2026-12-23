<script setup lang="ts" vapor>
import { computed, hasInjectionContext, inject, onScopeDispose, provide } from 'vue'
import {
  CONFIG_CONTEXT_KEY,
  THEME_CONTEXT_KEY,
  THEME_STATE_KEY,
  createThemeContext,
  type FitConfigContext,
  type FitTeleportProps,
  type ThemeState,
} from '../../../composables/src/index'
import { derivePrimaryPalette, type FitResolvedTheme, type FitSize } from '../../../theme/src/index'
import type { FitConfigProviderProps } from './types'

const props = defineProps<FitConfigProviderProps>()

// 根 Provider 创建全局主题状态；嵌套 Provider 复用，保证单 matchMedia 监听与单份持久化
const injectedState = hasInjectionContext() ? inject(THEME_STATE_KEY, null) : null
const parentTheme = hasInjectionContext() ? inject(THEME_CONTEXT_KEY, null) : null
const parentConfig = hasInjectionContext() ? inject(CONFIG_CONTEXT_KEY, null) : null
const ownState = injectedState ? null : createThemeContext({ storageKey: props.storageKey })
if (ownState) {
  onScopeDispose(() => ownState.dispose())
}
const state: ThemeState = injectedState ?? ownState!

// 生效主题优先级：局部显式 > 上层 Provider > 全局用户设置 > OS 偏好
const resolvedTheme = computed<FitResolvedTheme>(() => {
  if (props.theme === 'light' || props.theme === 'dark') return props.theme
  if (props.theme === 'system') return state.systemTheme.value
  return parentTheme?.resolvedTheme.value ?? state.resolvedTheme.value
})
const theme = computed(() => props.theme ?? parentTheme?.theme.value ?? state.theme.value)
const isDark = computed(() => resolvedTheme.value === 'dark')
const size = computed<FitSize>(() => props.size ?? parentConfig?.size.value ?? 'md')
const locale = computed(() => props.locale ?? parentConfig?.locale.value ?? 'zh-CN')
const primaryColor = computed(() => props.primaryColor ?? parentConfig?.primaryColor.value)

// 品牌色按生效主题派生交互态，主题切换时自动重算
const brandStyle = computed<Record<string, string> | undefined>(() => {
  const color = primaryColor.value
  if (!color) return undefined
  const palette = derivePrimaryPalette(color, resolvedTheme.value)
  return {
    '--fit-color-primary': palette.primary,
    '--fit-color-primary-hover': palette.hover,
    '--fit-color-primary-active': palette.active,
    '--fit-color-on-primary': palette.onPrimary,
  }
})

// Teleport 浮层脱离 Provider DOM 子树，根节点须显式绑定这些属性以继承主题
const teleportProps = computed<FitTeleportProps>(() =>
  brandStyle.value
    ? { 'data-fit-theme': resolvedTheme.value, style: brandStyle.value }
    : { 'data-fit-theme': resolvedTheme.value },
)

const themeContext: ThemeState = {
  theme,
  resolvedTheme,
  isDark,
  systemTheme: state.systemTheme,
  setTheme: state.setTheme,
  toggleTheme: state.toggleTheme,
  // 根状态由 Provider 生命周期管理，注入上下文的 dispose 为无操作，避免消费者停掉全应用监听
  dispose: () => undefined,
}
const configContext: FitConfigContext = { size, locale, primaryColor, resolvedTheme, teleportProps }

provide(THEME_STATE_KEY, state)
provide(THEME_CONTEXT_KEY, themeContext)
provide(CONFIG_CONTEXT_KEY, configContext)

defineExpose({ teleportProps })
</script>

<template>
  <div class="fit-config-provider" :data-fit-theme="resolvedTheme" :style="brandStyle">
    <slot />
  </div>
</template>
