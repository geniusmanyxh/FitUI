<script setup lang="ts" vapor>
import { inject, onScopeDispose, useTemplateRef } from 'vue'
import { DROPDOWN_CONTEXT_KEY } from './context'
import type { FitDropdownItemProps } from './types'

const { disabled = false, divided = false, command } = defineProps<FitDropdownItemProps>()

const injected = inject(DROPDOWN_CONTEXT_KEY, null)
if (!injected) throw new Error('[FitDropdownItem] 必须置于 FitDropdownMenu 内使用')
const ctx = injected

const rootRef = useTemplateRef<HTMLButtonElement>('root')

// 显式注册进 Dropdown 导航表；卸载即注销
const entry = { getEl: () => rootRef.value, isDisabled: () => disabled }
ctx.registerItem(entry)
onScopeDispose(() => ctx.unregisterItem(entry))

function onClick(): void {
  if (disabled) return
  ctx.command(command)
}
</script>

<template>
  <button
    ref="root"
    type="button"
    class="fit-dropdown__item"
    :class="{ 'is-divided': divided }"
    role="menuitem"
    tabindex="-1"
    :disabled="disabled"
    @click="onClick"
  >
    <slot />
  </button>
</template>
