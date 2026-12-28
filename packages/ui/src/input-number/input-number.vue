<script setup lang="ts" vapor>
import { computed, hasInjectionContext, inject, ref, useTemplateRef, watch } from 'vue'
import { CONFIG_CONTEXT_KEY } from '@fit-internal/composables'
import type { FitSize } from '@fit-internal/theme'
import { FORM_ITEM_CONTEXT_KEY } from '../form/context'
import type { FitFormRuleTrigger } from '../form/types'
import { useLocale } from '../locale'
import type { FitInputNumberProps } from './types'

// boolean prop 显式 default: undefined，绕过 Boolean casting（缺省铸 false 会吞掉上下文回退）
const {
  modelValue = undefined,
  min = -Infinity,
  max = Infinity,
  step = 1,
  stepStrictly = false,
  precision = undefined,
  size: sizeProp = undefined,
  status: statusProp = undefined,
  disabled: disabledProp = undefined,
  readonly: readonlyProp = undefined,
  controls = true,
  controlsPosition = undefined,
  name = undefined,
  label = undefined,
  placeholder = undefined,
  id = undefined,
  validateEvent = true,
  valueOnClear = null,
} = defineProps<FitInputNumberProps>()
const emit = defineEmits<{
  'update:modelValue': [value: number | null]
  change: [value: number | null, oldValue: number | null]
  focus: [event: FocusEvent]
  blur: [event: FocusEvent]
}>()

const formItem = hasInjectionContext() ? inject(FORM_ITEM_CONTEXT_KEY, null) : null
const config = hasInjectionContext() ? inject(CONFIG_CONTEXT_KEY, null) : null
const { messages } = useLocale()

// 生效值优先级：显式 props > FormItem > ConfigProvider（仅 size）> 组件默认
const size = computed<FitSize>(() => sizeProp ?? formItem?.size.value ?? config?.size.value ?? 'md')
const disabled = computed(() => disabledProp ?? formItem?.disabled.value ?? false)
const readonly = computed(() => readonlyProp ?? formItem?.readonly.value ?? false)
const status = computed(() => statusProp ?? formItem?.status.value)

// 模块级计数器生成稳定 id（禁实例 UID）
const inputId = id ?? `fit-input-number-${++inputNumberSeed}`

const inputRef = useTemplateRef<HTMLInputElement>('input')
const currentValue = ref<number | null>(modelValue ?? null)
const displayValue = ref(formatNumber(modelValue ?? null))
// 显式输入状态：输入中不 clamp 不 emit，blur 一次性提交；外部 model 变化不打断输入
const userInput = ref(false)

function formatNumber(value: number | null): string {
  if (value === null) return ''
  return precision != null ? value.toFixed(precision) : String(value)
}

/** 数值的小数位数。 */
function getPrecision(value: number): number {
  const text = String(value)
  const dot = text.indexOf('.')
  return dot < 0 ? 0 : text.length - dot - 1
}

watch(
  () => modelValue,
  (value) => {
    if (userInput.value) return
    const next = value ?? null
    if (next !== currentValue.value) {
      currentValue.value = next
      displayValue.value = formatNumber(next)
    }
  },
)

// 旧语义保留：到达边界（<=/>=）即禁用对应按钮
const minDisabled = computed(
  () => disabled.value || (currentValue.value !== null && currentValue.value <= min),
)
const maxDisabled = computed(
  () => disabled.value || (currentValue.value !== null && currentValue.value >= max),
)

const rootClass = computed(() => [
  'fit-input-number',
  `fit-input-number--${size.value}`,
  {
    'is-disabled': disabled.value,
    'is-readonly': readonly.value,
    'is-without-controls': !controls,
    'is-controls-right': controlsPosition === 'right',
    'is-error': status.value === 'error',
    'is-success': status.value === 'success',
    'is-warning': status.value === 'warning',
  },
])

const describedByValue = computed(() => formItem?.describedBy.value || undefined)

function reportValidate(trigger: FitFormRuleTrigger) {
  if (validateEvent) formItem?.validate(trigger)
}

/** 提交值：clamp → stepStrictly 取整 → precision 取整 → emit（仅实际变化时发 change）。 */
function setCurrentValue(value: number) {
  if (Number.isNaN(value)) return
  const oldValue = currentValue.value
  let next = value
  if (next < min) next = min
  if (next > max) next = max
  if (stepStrictly) {
    // 取整到 step 倍数；按 step 小数位缩放消除浮点误差
    const factor = 10 ** getPrecision(step)
    next = (Math.round(next / step) * factor * step) / factor
  }
  if (precision != null) next = Number(next.toFixed(precision))
  currentValue.value = next
  if (!userInput.value) displayValue.value = formatNumber(next)
  emit('update:modelValue', next)
  if (next !== oldValue) {
    emit('change', next, oldValue)
    reportValidate('change')
  }
}

function increase() {
  if (disabled.value || readonly.value || maxDisabled.value) return
  userInput.value = false
  setCurrentValue((currentValue.value ?? 0) + step)
}

function decrease() {
  if (disabled.value || readonly.value || minDisabled.value) return
  userInput.value = false
  setCurrentValue((currentValue.value ?? 0) - step)
}

function handleInput(event: Event) {
  if (disabled.value || readonly.value) return
  userInput.value = true
  const target = event.target as HTMLInputElement
  let value = target.value
  // precision 超位小数即时截断（保留旧行为）
  if (precision != null) {
    const dot = value.indexOf('.')
    if (dot >= 0) {
      value = precision === 0 ? value.slice(0, dot) : value.slice(0, dot + 1 + precision)
      target.value = value
    }
  }
  displayValue.value = value
}

function handleBlur(event: FocusEvent) {
  userInput.value = false
  if (!disabled.value && !readonly.value) {
    const raw = displayValue.value.trim()
    if (raw === '') {
      const oldValue = currentValue.value
      const clearValue =
        valueOnClear === 'min'
          ? Number.isFinite(min)
            ? min
            : null
          : valueOnClear === 'max'
            ? Number.isFinite(max)
              ? max
              : null
            : valueOnClear
      if (clearValue === null) {
        currentValue.value = null
        displayValue.value = ''
        emit('update:modelValue', null)
        if (oldValue !== null) {
          emit('change', null, oldValue)
          reportValidate('change')
        }
      } else {
        setCurrentValue(clearValue)
      }
    } else {
      const parsed = Number(raw)
      setCurrentValue(Number.isNaN(parsed) ? (Number.isFinite(min) ? min : 0) : parsed)
    }
  }
  emit('blur', event)
  reportValidate('blur')
}

function handleFocus(event: FocusEvent) {
  emit('focus', event)
}

function handleKeydown(event: KeyboardEvent) {
  if (event.key === 'ArrowUp') {
    event.preventDefault()
    increase()
  } else if (event.key === 'ArrowDown') {
    event.preventDefault()
    decrease()
  }
}

defineExpose({
  /** 聚焦内部原生 input。 */
  focus: () => inputRef.value?.focus(),
  /** 失焦内部原生 input。 */
  blur: () => inputRef.value?.blur(),
})
</script>

<script lang="ts">
// 模块级计数器：为每个计数器生成唯一稳定 id
let inputNumberSeed = 0
</script>

<template>
  <div :class="rootClass">
    <button
      v-if="controls"
      type="button"
      class="fit-input-number__decrease"
      :class="{ 'is-disabled': minDisabled }"
      :disabled="minDisabled"
      tabindex="-1"
      :aria-label="messages.inputNumber.decrease"
      @click="decrease"
    >
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M5 12h14" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
      </svg>
    </button>
    <!-- 空值降级 textbox：spinbutton 必需 aria-valuenow，且 textbox 不允许 value 系列 aria 属性 -->
    <input
      ref="input"
      class="fit-input-number__inner"
      :id="inputId"
      type="text"
      inputmode="decimal"
      :role="currentValue !== null ? 'spinbutton' : 'textbox'"
      :value="displayValue"
      :disabled="disabled"
      :readonly="readonly"
      :name="name"
      :placeholder="placeholder"
      :aria-label="label"
      :aria-valuemin="currentValue !== null && Number.isFinite(min) ? String(min) : undefined"
      :aria-valuemax="currentValue !== null && Number.isFinite(max) ? String(max) : undefined"
      :aria-valuenow="currentValue !== null ? String(currentValue) : undefined"
      :aria-invalid="status === 'error' ? 'true' : undefined"
      :aria-describedby="describedByValue"
      @input="handleInput"
      @focus="handleFocus"
      @blur="handleBlur"
      @keydown="handleKeydown"
    />
    <button
      v-if="controls"
      type="button"
      class="fit-input-number__increase"
      :class="{ 'is-disabled': maxDisabled }"
      :disabled="maxDisabled"
      tabindex="-1"
      :aria-label="messages.inputNumber.increase"
      @click="increase"
    >
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
      </svg>
    </button>
  </div>
</template>
