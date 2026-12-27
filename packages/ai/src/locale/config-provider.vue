<script setup lang="ts" vapor>
import { computed, hasInjectionContext, inject, provide } from 'vue'
import { CONFIG_CONTEXT_KEY, type FitConfigContext } from '@fit-internal/composables'
import type { FitAiConfigProviderProps } from './types'

const props = defineProps<FitAiConfigProviderProps>()

// 嵌套在 Core FitConfigProvider 或上层 FitAiConfigProvider 内时继承其余配置，仅覆盖 locale
const parent = hasInjectionContext() ? inject(CONFIG_CONTEXT_KEY, null) : null
const locale = computed(() => props.locale ?? parent?.locale?.value ?? 'zh-CN')
const size = computed(() => parent?.size?.value ?? 'md')
const primaryColor = computed(() => parent?.primaryColor?.value)
const resolvedTheme = computed(() => parent?.resolvedTheme?.value ?? 'light')
const teleportProps = computed(
  () => parent?.teleportProps?.value ?? { 'data-fit-theme': 'light' as const },
)
const configContext: FitConfigContext = { size, locale, primaryColor, resolvedTheme, teleportProps }
provide(CONFIG_CONTEXT_KEY, configContext)
</script>

<template>
  <div class="fit-ai-config-provider" style="display: contents">
    <slot />
  </div>
</template>
