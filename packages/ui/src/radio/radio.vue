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
import { RADIO_GROUP_CONTEXT_KEY } from './context'
import type { FitRadioProps, FitRadioValue } from './types'

// boolean prop 显式 default: undefined，绕过 Boolean casting（缺省铸 false 会吞掉上下文回退）
const {
  modelValue = undefined,
  value,
  label = undefined,
  disabled: disabledProp = undefined,
  readonly: readonlyProp = undefined,
  size: sizeProp = undefined,
  status: statusProp = undefined,
  name: nameProp = undefined,
} = defineProps<FitRadioProps>()
const emit = defineEmits<{
  'update:modelValue': [value: FitRadioValue]
  change: [value: FitRadioValue]
}>()
const slots = useSlots()

const group = hasInjectionContext() ? inject(RADIO_GROUP_CONTEXT_KEY, null) : null
const formItem = hasInjectionContext() ? inject(FORM_ITEM_CONTEXT_KEY, null) : null
const config = hasInjectionContext() ? inject(CONFIG_CONTEXT_KEY, null) : null

// 生效值优先级：显式 props > RadioGroup > FormItem > ConfigProvider（仅 size）> 组件默认
const size = computed<FitSize>(
  () => sizeProp ?? group?.size.value ?? formItem?.size.value ?? config?.size.value ?? 'md',
)
const disabled = computed(
  () => disabledProp ?? group?.disabled.value ?? formItem?.disabled.value ?? false,
)
const readonly = computed(() => readonlyProp ?? formItem?.readonly.value ?? false)
const status = computed(() => statusProp ?? formItem?.status.value)
const name = computed(() => group?.name.value ?? nameProp)
const checked = computed(() => (group ? group.model.value === value : modelValue === value))

const rootClass = computed(() => [
  'fit-radio',
  `fit-radio--${size.value}`,
  {
    'is-checked': checked.value,
    'is-disabled': disabled.value,
    'is-readonly': readonly.value,
    'is-error': status.value === 'error',
    'is-success': status.value === 'success',
    'is-warning': status.value === 'warning',
  },
])

/**
 * 统一选择入口：label 根 @click.prevent 拦截默认转发；
 * 方向键由原生同名组产生 click 冒泡进入此处，Enter 由 keydown 补齐。
 * 已选中项再触发为 no-op（互斥语义）。
 */
function onSelect() {
  if (disabled.value || readonly.value || checked.value) return
  if (group) {
    group.select(value)
  } else {
    emit('update:modelValue', value)
    emit('change', value)
  }
  formItem?.validate('change')
}

const inputRef = useTemplateRef<HTMLInputElement>('input')
// 真实浏览器中 preventDefault 拦截原生激活（Space/方向键）后的 checked 回滚晚于模型回流
// （微任务），会把同名组内各原生 input.checked 拨回旧值。受控值变化后于下一任务重新对齐，
// 保证键盘激活后组内互斥的原生语义与模型一致；视觉圆点由 is-checked 类驱动不受影响。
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
    @click.prevent="onSelect"
    @keydown.enter.prevent="onSelect"
  >
    <input
      ref="input"
      class="fit-radio__input"
      type="radio"
      :checked="checked"
      :disabled="disabled"
      :name="name"
      :aria-disabled="readonly ? 'true' : undefined"
      :aria-invalid="status === 'error' ? 'true' : undefined"
      :aria-describedby="formItem?.describedBy.value"
    />
    <span class="fit-radio__dot" aria-hidden="true" />
    <span v-if="slots.default || label" class="fit-radio__label">
      <slot>{{ label }}</slot>
    </span>
  </label>
</template>
