<script setup lang="ts" vapor>
import {
  computed,
  hasInjectionContext,
  inject,
  nextTick,
  onMounted,
  ref,
  useTemplateRef,
  watch,
} from 'vue'
import { CONFIG_CONTEXT_KEY } from '@fit-internal/composables'
import type { FitSize } from '@fit-internal/theme'
import { FORM_ITEM_CONTEXT_KEY } from '../form/context'
import type { FitFormRuleTrigger } from '../form/types'
import type { FitTextareaProps } from './types'

// boolean prop 显式 default: undefined，绕过 Boolean casting（缺省铸 false 会吞掉上下文回退）
const {
  modelValue = '',
  placeholder = undefined,
  disabled: disabledProp = undefined,
  readonly: readonlyProp = undefined,
  maxlength = undefined,
  minlength = undefined,
  showWordLimit = false,
  resize = 'none',
  autosize = false,
  size: sizeProp = undefined,
  status: statusProp = undefined,
  rows = 2,
  name = undefined,
  label = undefined,
  id = undefined,
  autofocus = false,
  form = undefined,
  describedBy = undefined,
  validateEvent = true,
} = defineProps<FitTextareaProps>()
const emit = defineEmits<{
  'update:modelValue': [value: string]
  change: [value: string]
  focus: [event: FocusEvent]
  blur: [event: FocusEvent]
}>()

const formItem = hasInjectionContext() ? inject(FORM_ITEM_CONTEXT_KEY, null) : null
const config = hasInjectionContext() ? inject(CONFIG_CONTEXT_KEY, null) : null

// 生效值优先级：显式 props > FormItem > ConfigProvider（仅 size）> 组件默认
const size = computed<FitSize>(() => sizeProp ?? formItem?.size.value ?? config?.size.value ?? 'md')
const disabled = computed(() => disabledProp ?? formItem?.disabled.value ?? false)
const readonly = computed(() => readonlyProp ?? formItem?.readonly.value ?? false)
const status = computed(() => statusProp ?? formItem?.status.value)

// 模块级计数器生成稳定 id（禁实例 UID）；显式 id 响应式优先（与 Input O-2 一致）
const textareaFallbackId = `fit-textarea-${++textareaSeed}`
const inputId = computed(() => id ?? textareaFallbackId)
const countId = computed(() => `${inputId.value}-count`)

const textareaRef = useTemplateRef<HTMLTextAreaElement>('textarea')
const isComposing = ref(false)
const autosizeHeight = ref<string>()
const autosizeOverflow = ref<'hidden' | 'auto'>('hidden')

const innerLength = computed(() => modelValue.length)
const isInvalid = computed(
  () =>
    (minlength != null && innerLength.value < minlength) ||
    (maxlength != null && innerLength.value > maxlength),
)
const showCount = computed(() => showWordLimit && maxlength != null)

const rootClass = computed(() => [
  'fit-textarea',
  `fit-textarea--${size.value}`,
  {
    'is-disabled': disabled.value,
    'is-readonly': readonly.value,
    'is-invalid': isInvalid.value,
    'is-autosize': Boolean(autosize),
    'is-error': status.value === 'error',
    'is-success': status.value === 'success',
    'is-warning': status.value === 'warning',
  },
])

const describedByValue = computed(
  () =>
    [describedBy, showCount.value ? countId.value : undefined, formItem?.describedBy.value]
      .filter(Boolean)
      .join(' ') || undefined,
)

const textareaStyle = computed(() =>
  autosize ? { height: autosizeHeight.value, overflowY: autosizeOverflow.value } : { resize },
)

/** 按内容与 minRows/maxRows 重算高度；超出 maxRows 固定高度并出现纵向滚动。 */
function resizeTextarea() {
  if (!autosize) return
  const ta = textareaRef.value
  if (!ta) return
  ta.style.height = 'auto'
  // jsdom 等环境行高解析失败时回退 20
  const lineHeight = Number.parseFloat(getComputedStyle(ta).lineHeight) || 20
  const range = typeof autosize === 'object' ? autosize : {}
  const minHeight = (range.minRows ?? rows) * lineHeight
  const maxHeight = range.maxRows != null ? range.maxRows * lineHeight : undefined
  let height = Math.max(ta.scrollHeight, minHeight)
  let overflow: 'hidden' | 'auto' = 'hidden'
  if (maxHeight != null && height > maxHeight) {
    height = maxHeight
    overflow = 'auto'
  }
  autosizeHeight.value = `${height}px`
  autosizeOverflow.value = overflow
  // 同步落 DOM：高度未变化时响应式 style 不会重写，避免残留 'auto'
  ta.style.height = autosizeHeight.value
  ta.style.overflowY = overflow
}

watch(
  () => modelValue,
  () => {
    if (autosize) nextTick(resizeTextarea)
  },
)
onMounted(() => {
  if (autosize) nextTick(resizeTextarea)
})

function reportValidate(trigger: FitFormRuleTrigger) {
  if (validateEvent) formItem?.validate(trigger)
}

function handleInput(event: Event) {
  // IME 组合期间不更新 model / 不触发校验，compositionend 一次性提交
  if (isComposing.value) return
  emit('update:modelValue', (event.target as HTMLTextAreaElement).value)
  reportValidate('change')
}

function handleCompositionEnd(event: CompositionEvent) {
  isComposing.value = false
  handleInput(event)
}

function handleChange(event: Event) {
  emit('change', (event.target as HTMLTextAreaElement).value)
  reportValidate('change')
}

function handleFocus(event: FocusEvent) {
  emit('focus', event)
}

function handleBlur(event: FocusEvent) {
  emit('blur', event)
  reportValidate('blur')
}

defineExpose({
  /** 聚焦内部原生 textarea。 */
  focus: () => textareaRef.value?.focus(),
  /** 失焦内部原生 textarea。 */
  blur: () => textareaRef.value?.blur(),
  /** 全选输入内容。 */
  select: () => textareaRef.value?.select(),
  /** 手动触发 autosize 高度重算。 */
  resizeTextarea,
})
</script>

<script lang="ts">
// 模块级计数器：为每个文本域生成唯一稳定 id
let textareaSeed = 0
</script>

<template>
  <div :class="rootClass">
    <textarea
      ref="textarea"
      class="fit-textarea__inner"
      :id="inputId"
      :value="modelValue"
      :rows="rows"
      :disabled="disabled"
      :readonly="readonly"
      :name="name"
      :placeholder="placeholder"
      :maxlength="maxlength"
      :minlength="minlength"
      :form="form"
      :autofocus="autofocus"
      :style="textareaStyle"
      :aria-label="label"
      :aria-disabled="disabled ? 'true' : undefined"
      :aria-readonly="readonly ? 'true' : undefined"
      :aria-invalid="isInvalid || status === 'error' ? 'true' : undefined"
      :aria-describedby="describedByValue"
      @input="handleInput"
      @change="handleChange"
      @focus="handleFocus"
      @blur="handleBlur"
      @compositionstart="isComposing = true"
      @compositionend="handleCompositionEnd"
    />
    <span v-if="showCount" :id="countId" class="fit-textarea__count"
      >{{ innerLength }}/{{ maxlength }}</span
    >
  </div>
</template>
