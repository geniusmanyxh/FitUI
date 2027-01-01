<script setup lang="ts" vapor>
import { computed, hasInjectionContext, inject, nextTick, ref, useSlots, useTemplateRef } from 'vue'
import { CONFIG_CONTEXT_KEY } from '@fit-internal/composables'
import type { FitSize } from '@fit-internal/theme'
import { FORM_ITEM_CONTEXT_KEY } from '../form/context'
import type { FitFormRuleTrigger } from '../form/types'
import { FitIcon } from '../icon'
import { useLocale } from '../locale'
import type { FitInputProps } from './types'

// boolean prop 显式 default: undefined，绕过 Boolean casting（缺省铸 false 会吞掉上下文回退）
const {
  modelValue = '',
  type = 'text',
  size: sizeProp = undefined,
  status: statusProp = undefined,
  disabled: disabledProp = undefined,
  readonly: readonlyProp = undefined,
  clearable = false,
  showPassword = false,
  placeholder = undefined,
  maxlength = undefined,
  minlength = undefined,
  showWordLimit = false,
  required = false,
  describedBy = undefined,
  id = undefined,
  label = undefined,
  tabindex = undefined,
  autofocus = false,
  formatter = undefined,
  parser = undefined,
  prefixIcon = undefined,
  suffixIcon = undefined,
  name = undefined,
  validateEvent = true,
  inputStyle = undefined,
} = defineProps<FitInputProps>()
const emit = defineEmits<{
  'update:modelValue': [value: string]
  input: [value: string]
  change: [value: string]
  focus: [event: FocusEvent]
  blur: [event: FocusEvent]
  clear: []
  keydown: [event: KeyboardEvent]
}>()
const slots = useSlots()

const formItem = hasInjectionContext() ? inject(FORM_ITEM_CONTEXT_KEY, null) : null
const config = hasInjectionContext() ? inject(CONFIG_CONTEXT_KEY, null) : null
const { messages } = useLocale()

// 生效值优先级：显式 props > FormItem > ConfigProvider（仅 size）> 组件默认
const size = computed<FitSize>(() => sizeProp ?? formItem?.size.value ?? config?.size.value ?? 'md')
const disabled = computed(() => disabledProp ?? formItem?.disabled.value ?? false)
const readonly = computed(() => readonlyProp ?? formItem?.readonly.value ?? false)
const status = computed(() => statusProp ?? formItem?.status.value)

// 模块级计数器生成稳定 id（禁实例 UID）；显式 id 响应式优先（O-2）
const fallbackId = `fit-input-${++inputSeed}`
const inputId = computed(() => id ?? fallbackId)

const inputRef = useTemplateRef<HTMLInputElement>('input')
const hovering = ref(false)
const isFocused = ref(false)
const passwordVisible = ref(false)
const isComposing = ref(false)

const displayValue = computed(() => (formatter ? formatter(modelValue) : modelValue))
const nativeType = computed(() =>
  showPassword ? (passwordVisible.value ? 'text' : 'password') : type,
)
const showClear = computed(
  () =>
    clearable &&
    !disabled.value &&
    !readonly.value &&
    Boolean(modelValue) &&
    (hovering.value || isFocused.value),
)
const showPwdToggle = computed(
  () => showPassword && !disabled.value && !readonly.value && Boolean(modelValue),
)
const showCount = computed(
  () => showWordLimit && maxlength != null && !disabled.value && !readonly.value && type === 'text',
)
const hasPrefix = computed(() => Boolean(slots.prefix) || prefixIcon != null)
const hasSuffix = computed(
  () =>
    Boolean(slots.suffix) ||
    suffixIcon != null ||
    showClear.value ||
    showPwdToggle.value ||
    showCount.value,
)

const rootClass = computed(() => [
  'fit-input',
  `fit-input--${size.value}`,
  {
    'is-disabled': disabled.value,
    'is-readonly': readonly.value,
    'is-focus': isFocused.value,
    'is-error': status.value === 'error',
    'is-success': status.value === 'success',
    'is-warning': status.value === 'warning',
    'fit-input--prepend': Boolean(slots.prepend),
    'fit-input--append': Boolean(slots.append),
    'fit-input--prefix': hasPrefix.value,
    'fit-input--suffix': hasSuffix.value,
  },
])

const describedByValue = computed(
  () => [describedBy, formItem?.describedBy.value].filter(Boolean).join(' ') || undefined,
)

function reportValidate(trigger: FitFormRuleTrigger) {
  if (validateEvent) formItem?.validate(trigger)
}

function handleInput(event: Event) {
  // IME 组合期间不更新 model / 不触发校验，compositionend 一次性提交
  if (isComposing.value) return
  const target = event.target as HTMLInputElement
  const value = parser ? parser(target.value) : target.value
  emit('update:modelValue', value)
  emit('input', value)
  reportValidate('change')
  if (formatter) {
    // 受控回流后按 formatter 重写展示值
    nextTick(() => {
      const el = inputRef.value
      if (el) el.value = displayValue.value
    })
  }
}

function handleChange(event: Event) {
  const target = event.target as HTMLInputElement
  emit('change', parser ? parser(target.value) : target.value)
  reportValidate('change')
}

function handleFocus(event: FocusEvent) {
  isFocused.value = true
  emit('focus', event)
}

function handleBlur(event: FocusEvent) {
  isFocused.value = false
  emit('blur', event)
  reportValidate('blur')
}

function handleKeydown(event: KeyboardEvent) {
  emit('keydown', event)
}

function handleCompositionEnd(event: CompositionEvent) {
  isComposing.value = false
  handleInput(event)
}

function clear() {
  if (disabled.value || readonly.value) return
  emit('update:modelValue', '')
  emit('input', '')
  emit('change', '')
  emit('clear')
  reportValidate('change')
  nextTick(() => inputRef.value?.focus())
}

function togglePassword() {
  passwordVisible.value = !passwordVisible.value
  nextTick(() => inputRef.value?.focus())
}

function handleWrapperClick() {
  if (disabled.value || readonly.value) return
  inputRef.value?.focus()
}

defineExpose({
  /** 聚焦内部原生 input。 */
  focus: () => inputRef.value?.focus(),
  /** 失焦内部原生 input。 */
  blur: () => inputRef.value?.blur(),
  /** 全选输入内容。 */
  select: () => inputRef.value?.select(),
  /** 清空值并发出 input/change/clear 事件（禁用/只读时忽略）。 */
  clear,
})
</script>

<script lang="ts">
// 模块级计数器：为每个输入框生成唯一稳定 id
let inputSeed = 0
</script>

<template>
  <div :class="rootClass" @mouseenter="hovering = true" @mouseleave="hovering = false">
    <div v-if="slots.prepend" class="fit-input__prepend"><slot name="prepend" /></div>
    <div class="fit-input__wrapper" @click="handleWrapperClick">
      <span v-if="hasPrefix" class="fit-input__prefix">
        <slot name="prefix"><FitIcon v-if="prefixIcon" :icon="prefixIcon" /></slot>
      </span>
      <input
        ref="input"
        class="fit-input__inner"
        :id="inputId"
        :type="nativeType"
        :value="displayValue"
        :disabled="disabled"
        :readonly="readonly"
        :name="name"
        :placeholder="placeholder"
        :maxlength="maxlength"
        :minlength="minlength"
        :tabindex="tabindex"
        :autofocus="autofocus"
        :style="inputStyle"
        :aria-label="label"
        :aria-required="required ? 'true' : undefined"
        :aria-invalid="status === 'error' ? 'true' : undefined"
        :aria-describedby="describedByValue"
        @input="handleInput"
        @change="handleChange"
        @focus="handleFocus"
        @blur="handleBlur"
        @keydown="handleKeydown"
        @compositionstart="isComposing = true"
        @compositionend="handleCompositionEnd"
      />
      <span v-if="hasSuffix" class="fit-input__suffix">
        <button
          v-if="showClear"
          type="button"
          class="fit-input__clear"
          tabindex="-1"
          :aria-label="messages.input.clear"
          @mousedown.prevent
          @click.stop="clear"
        >
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M6 6l12 12M18 6L6 18"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
            />
          </svg>
        </button>
        <button
          v-if="showPwdToggle"
          type="button"
          class="fit-input__password"
          tabindex="-1"
          :aria-label="passwordVisible ? messages.input.hidePassword : messages.input.showPassword"
          @mousedown.prevent
          @click.stop="togglePassword"
        >
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6z"
              stroke="currentColor"
              stroke-width="2"
              stroke-linejoin="round"
            />
            <circle cx="12" cy="12" r="3" stroke="currentColor" stroke-width="2" />
            <path
              v-if="passwordVisible"
              d="M4 4l16 16"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
            />
          </svg>
        </button>
        <slot name="suffix"><FitIcon v-if="suffixIcon" :icon="suffixIcon" /></slot>
        <span v-if="showCount" class="fit-input__count"
          >{{ modelValue.length }} / {{ maxlength }}</span
        >
      </span>
    </div>
    <div v-if="slots.append" class="fit-input__append"><slot name="append" /></div>
  </div>
</template>
