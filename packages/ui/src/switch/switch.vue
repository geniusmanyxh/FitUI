<script setup lang="ts" vapor>
import { computed, hasInjectionContext, inject, onUnmounted, ref, useTemplateRef } from 'vue'
import { CONFIG_CONTEXT_KEY } from '@fit-internal/composables'
import type { FitSize } from '@fit-internal/theme'
import { FORM_ITEM_CONTEXT_KEY } from '../form/context'
import type { FitSwitchProps, FitSwitchValue } from './types'

// boolean prop 显式 default: undefined，绕过 Boolean casting（缺省铸 false 会吞掉上下文回退）
const {
  modelValue = undefined,
  disabled: disabledProp = undefined,
  readonly: readonlyProp = undefined,
  size: sizeProp = undefined,
  status: statusProp = undefined,
  loading = false,
  activeText = undefined,
  inactiveText = undefined,
  activeValue = undefined,
  inactiveValue = undefined,
  beforeChange = undefined,
} = defineProps<FitSwitchProps>()
const emit = defineEmits<{
  'update:modelValue': [value: FitSwitchValue]
  change: [value: FitSwitchValue]
}>()

const formItem = hasInjectionContext() ? inject(FORM_ITEM_CONTEXT_KEY, null) : null
const config = hasInjectionContext() ? inject(CONFIG_CONTEXT_KEY, null) : null

// 生效值优先级：显式 props > FormItem > ConfigProvider（仅 size）> 组件默认
const size = computed<FitSize>(() => sizeProp ?? formItem?.size.value ?? config?.size.value ?? 'md')
const disabled = computed(() => disabledProp ?? formItem?.disabled.value ?? false)
const readonly = computed(() => readonlyProp ?? formItem?.readonly.value ?? false)
const status = computed(() => statusProp ?? formItem?.status.value)
const checked = computed(() => modelValue === (activeValue ?? true))

/** beforeChange 异步等待期（与 loading 同样阻断并显示 spinner）。 */
const pending = ref(false)
const busy = computed(() => loading || pending.value)
const blocked = computed(() => disabled.value || readonly.value || busy.value)

// 卸载后丢弃未决的 beforeChange 结果（异步任务清理）
let active = true
onUnmounted(() => {
  active = false
})

function commit(next: FitSwitchValue) {
  emit('update:modelValue', next)
  emit('change', next)
  formItem?.validate('change')
}

async function onClick() {
  if (blocked.value) return
  const next = checked.value ? (inactiveValue ?? false) : (activeValue ?? true)
  if (!beforeChange) {
    commit(next)
    return
  }
  const result = beforeChange()
  // 同步布尔结果立即生效，不引入微任务延迟
  if (typeof result === 'boolean') {
    if (result !== false) commit(next)
    return
  }
  pending.value = true
  try {
    const allowed = await result
    if (!active || allowed === false) return
    commit(next)
  } catch {
    // reject 视为取消切换
  } finally {
    if (active) pending.value = false
  }
}

const rootClass = computed(() => [
  'fit-switch',
  `fit-switch--${size.value}`,
  {
    'is-checked': checked.value,
    'is-disabled': disabled.value,
    'is-readonly': readonly.value,
    'is-loading': busy.value,
    'is-error': status.value === 'error',
    'is-success': status.value === 'success',
    'is-warning': status.value === 'warning',
  },
])

const rootRef = useTemplateRef<HTMLButtonElement>('root')
defineExpose({
  /** 聚焦开关按钮。 */
  focus: () => rootRef.value?.focus(),
  /** 失焦开关按钮。 */
  blur: () => rootRef.value?.blur(),
})
</script>

<template>
  <button
    ref="root"
    type="button"
    role="switch"
    :class="rootClass"
    :aria-checked="checked ? 'true' : 'false'"
    :disabled="disabled"
    :aria-disabled="disabled || busy ? 'true' : undefined"
    :aria-busy="busy ? 'true' : undefined"
    :aria-readonly="readonly ? 'true' : undefined"
    :aria-invalid="status === 'error' ? 'true' : undefined"
    :aria-describedby="formItem?.describedBy.value"
    @click="onClick"
  >
    <span class="fit-switch__thumb" aria-hidden="true">
      <svg v-if="busy" class="fit-switch__spinner" viewBox="0 0 24 24">
        <circle
          cx="12"
          cy="12"
          r="9"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-dasharray="42 15"
        />
      </svg>
    </span>
    <span v-if="activeText || inactiveText" class="fit-switch__text">
      {{ checked ? activeText : inactiveText }}
    </span>
  </button>
</template>
