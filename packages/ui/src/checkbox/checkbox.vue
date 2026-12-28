<script setup lang="ts" vapor>
import {
  computed,
  hasInjectionContext,
  inject,
  onUnmounted,
  useSlots,
  useTemplateRef,
  watch,
} from 'vue'
import { CONFIG_CONTEXT_KEY } from '@fit-internal/composables'
import type { FitSize } from '@fit-internal/theme'
import { FORM_ITEM_CONTEXT_KEY } from '../form/context'
import { CHECKBOX_GROUP_CONTEXT_KEY } from './context'
import type { FitCheckboxProps, FitCheckboxValue } from './types'

// boolean prop 显式 default: undefined，绕过 Boolean casting（缺省铸 false 会吞掉上下文回退）
const {
  modelValue = undefined,
  value = undefined,
  label = undefined,
  indeterminate = false,
  disabled: disabledProp = undefined,
  readonly: readonlyProp = undefined,
  size: sizeProp = undefined,
  status: statusProp = undefined,
  border = false,
  trueValue = undefined,
  falseValue = undefined,
  name = undefined,
} = defineProps<FitCheckboxProps>()
const emit = defineEmits<{
  'update:modelValue': [value: FitCheckboxValue | FitCheckboxValue[]]
  change: [value: FitCheckboxValue | FitCheckboxValue[]]
}>()
const slots = useSlots()

const group = hasInjectionContext() ? inject(CHECKBOX_GROUP_CONTEXT_KEY, null) : null
const formItem = hasInjectionContext() ? inject(FORM_ITEM_CONTEXT_KEY, null) : null
const config = hasInjectionContext() ? inject(CONFIG_CONTEXT_KEY, null) : null

// 生效值优先级：显式 props > CheckboxGroup > FormItem > ConfigProvider（仅 size）> 组件默认
const size = computed<FitSize>(
  () => sizeProp ?? group?.size.value ?? formItem?.size.value ?? config?.size.value ?? 'md',
)
const disabled = computed(
  () => disabledProp ?? group?.disabled.value ?? formItem?.disabled.value ?? false,
)
const readonly = computed(() => readonlyProp ?? formItem?.readonly.value ?? false)
const status = computed(() => statusProp ?? formItem?.status.value)
/** 组内标识：value 缺省回退 label。 */
const identifier = computed<FitCheckboxValue>(() => value ?? label ?? '')
const checked = computed(() =>
  group
    ? group.model.value.includes(identifier.value)
    : trueValue !== undefined
      ? modelValue === trueValue
      : Boolean(modelValue),
)

const rootClass = computed(() => [
  'fit-checkbox',
  `fit-checkbox--${size.value}`,
  {
    'is-checked': checked.value,
    'is-indeterminate': indeterminate,
    'is-disabled': disabled.value,
    'is-readonly': readonly.value,
    'is-bordered': border,
    'is-error': status.value === 'error',
    'is-success': status.value === 'success',
    'is-warning': status.value === 'warning',
  },
])

/**
 * 统一切换入口：label 根 @click.prevent 拦截默认转发，
 * Space 走原生 input click 冒泡，Enter 由 keydown 补齐。
 */
function onToggle() {
  if (disabled.value || readonly.value) return
  if (group) {
    group.toggle(identifier.value)
  } else {
    const next = checked.value ? (falseValue ?? false) : (trueValue ?? true)
    emit('update:modelValue', next)
    emit('change', next)
  }
  formItem?.validate('change')
}

const inputRef = useTemplateRef<HTMLInputElement>('input')
// 真实浏览器中 preventDefault 拦截原生激活（Space/方向键）后的 checked 回滚晚于模型回流
// （微任务），会把原生 input.checked 拨回旧值。受控值变化后于下一任务重新对齐，保证键盘
// 激活后原生语义与模型一致；视觉勾选框由 is-checked 类驱动，不受此回滚影响。
let alignTimer: ReturnType<typeof setTimeout> | undefined
watch(checked, () => {
  clearTimeout(alignTimer)
  alignTimer = setTimeout(() => {
    const input = inputRef.value
    if (input) input.checked = checked.value
  }, 0)
})
onUnmounted(() => clearTimeout(alignTimer))
defineExpose({
  /** 聚焦内部原生 input。 */
  focus: () => inputRef.value?.focus(),
  /** 失焦内部原生 input。 */
  blur: () => inputRef.value?.blur(),
})
</script>

<template>
  <label
    :class="rootClass"
    :aria-disabled="disabled ? 'true' : undefined"
    @click.prevent="onToggle"
    @keydown.enter.prevent="onToggle"
  >
    <input
      ref="input"
      class="fit-checkbox__input"
      type="checkbox"
      :checked="checked"
      :indeterminate="indeterminate"
      :disabled="disabled"
      :name="name"
      :aria-checked="indeterminate ? 'mixed' : undefined"
      :aria-readonly="readonly ? 'true' : undefined"
      :aria-invalid="status === 'error' ? 'true' : undefined"
      :aria-describedby="formItem?.describedBy.value"
    />
    <span class="fit-checkbox__box" aria-hidden="true">
      <svg v-if="indeterminate" viewBox="0 0 16 16" fill="none">
        <path d="M3.5 8h9" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
      </svg>
      <svg v-else-if="checked" viewBox="0 0 16 16" fill="none">
        <path
          d="M3.5 8.5l3 3 6-7"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    </span>
    <span v-if="slots.default || label" class="fit-checkbox__label">
      <slot>{{ label }}</slot>
    </span>
  </label>
</template>
