import { computed, hasInjectionContext, inject, type ComputedRef } from 'vue'
import type { FitResolvedTheme, FitSize } from '@fit-internal/theme'
import { CONFIG_CONTEXT_KEY } from './keys'

/** Teleport 浮层根节点需要显式绑定的主题属性（浮层脱离 Provider DOM 子树）。 */
export interface FitTeleportProps {
  /** 生效主题属性，绑定到浮层根元素。 */
  'data-fit-theme': FitResolvedTheme
  /** 自定义品牌色派生的 CSS 变量（未设置品牌色时无此键）。 */
  style?: Record<string, string>
}

/** FitConfigProvider 注入的全局配置上下文。 */
export interface FitConfigContext {
  /** 生效控件尺寸。 */
  size: ComputedRef<FitSize>
  /** 生效语言标记。 */
  locale: ComputedRef<string>
  /** 自定义品牌主色（未设置为 undefined）。 */
  primaryColor: ComputedRef<string | undefined>
  /** 生效主题（含局部覆盖解析）。 */
  resolvedTheme: ComputedRef<FitResolvedTheme>
  /** Teleport 浮层继承主题：在浮层根元素上 v-bind 展开或逐项绑定。 */
  teleportProps: ComputedRef<FitTeleportProps>
}

/**
 * 获取当前全局配置上下文。
 * 无 Provider 时返回默认配置（md / zh-CN / light / 默认品牌色）；
 * 此时 resolvedTheme 恒为 'light'，不跟随 OS 偏好或全局主题设置，
 * 需要主题能力请用 FitConfigProvider 包裹。
 */
export function useConfig(): FitConfigContext {
  if (hasInjectionContext()) {
    const injected = inject(CONFIG_CONTEXT_KEY, null)
    if (injected) return injected
  }
  return {
    size: computed<FitSize>(() => 'md'),
    locale: computed(() => 'zh-CN'),
    primaryColor: computed(() => undefined),
    resolvedTheme: computed<FitResolvedTheme>(() => 'light'),
    teleportProps: computed(() => ({ 'data-fit-theme': 'light' as FitResolvedTheme })),
  }
}
