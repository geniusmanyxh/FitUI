<script setup lang="ts" vapor>
import {
  computed,
  hasInjectionContext,
  inject,
  onUnmounted,
  provide,
  ref,
  toRaw,
  useSlots,
  watch,
} from 'vue'
import type { FitSize } from '@fit-internal/theme'
import {
  FORM_CONTEXT_KEY,
  FORM_ITEM_CONTEXT_KEY,
  nextFormItemErrorId,
  type FitFormField,
} from './context'
import type { FitFormItemProps, FitFormRule, FitFormRuleTrigger, FitFormStatus } from './types'
import { validateRule } from './validate'

// boolean prop 显式 default: undefined，绕过 Boolean casting（缺省铸 false 会吞掉上下文回退）
const {
  label = undefined,
  labelWidth: labelWidthProp = undefined,
  prop = undefined,
  required: requiredProp = undefined,
  rules: rulesProp = undefined,
  error = undefined,
  size: sizeProp = undefined,
  for: htmlFor = undefined,
  labelSuffix: labelSuffixProp = undefined,
  showMessage: showMessageProp = undefined,
} = defineProps<FitFormItemProps>()
const slots = useSlots()

const form = hasInjectionContext() ? inject(FORM_CONTEXT_KEY, null) : null

/** 项级规则在前，合并 Form rules[prop]。 */
const rules = computed<FitFormRule[]>(() => {
  const own = rulesProp ? (Array.isArray(rulesProp) ? rulesProp : [rulesProp]) : []
  const shared = prop ? form?.rules.value?.[prop] : undefined
  return [...own, ...(shared ? (Array.isArray(shared) ? shared : [shared]) : [])]
})
const required = computed(() => requiredProp ?? rules.value.some((rule) => rule.required === true))
const size = computed<FitSize | undefined>(() => sizeProp ?? form?.size.value)
const disabled = computed(() => form?.disabled.value ?? false)
const labelWidth = computed(() => labelWidthProp ?? form?.labelWidth.value)
const labelSuffix = computed(() => labelSuffixProp ?? form?.labelSuffix.value)
const showMessage = computed(() => showMessageProp ?? form?.showMessage.value ?? true)
const hideAsterisk = computed(() => form?.hideRequiredAsterisk.value ?? false)

// 外部 error 覆盖内部校验结果；内部校验直接写 internalMessage
const internalMessage = ref('')
// 错误来源规则（O-1）：null 表示外部 error prop 或无错误；
// trigger 过滤校验通过仅清除来自本次 active 规则集的错误，不误清其他 trigger 的错误
let errorRule: FitFormRule | null = null
watch(
  () => error,
  (value) => {
    internalMessage.value = value ?? ''
    errorRule = null
  },
  { immediate: true },
)
const hasError = computed(() => internalMessage.value !== '')
const errorId = nextFormItemErrorId()
const describedBy = computed(() => (hasError.value && showMessage.value ? errorId : undefined))
const status = computed<FitFormStatus | undefined>(() => (hasError.value ? 'error' : undefined))

const rootClass = computed(() => [
  'fit-form-item',
  size.value ? `fit-form-item--${size.value}` : '',
  {
    'is-required': required.value,
    'is-error': hasError.value,
  },
])

/** 深克隆快照（不可克隆值回退原引用）。 */
function cloneSnapshot(value: unknown): unknown {
  try {
    return structuredClone(value)
  } catch {
    return value
  }
}
// 注册时快照初始值：resetField 恢复快照而非删除键（破坏性变更，见 C04 报告）
const initialValue =
  prop && form?.model.value ? cloneSnapshot(toRaw(form.model.value[prop])) : undefined

function fieldValue(): unknown {
  return prop && form?.model.value ? form.model.value[prop] : undefined
}

// 校验序号：每次 validate 递增，await 后序号不符即丢弃过期结果，防止旧异步覆盖最新输入
let validateSeq = 0

async function validate(trigger?: FitFormRuleTrigger): Promise<boolean> {
  const seq = ++validateSeq
  if (!prop) return true
  const active = rules.value.filter((rule) => {
    if (trigger === undefined || rule.trigger === undefined) return true
    return Array.isArray(rule.trigger) ? rule.trigger.includes(trigger) : rule.trigger === trigger
  })
  const value = fieldValue()
  for (const rule of active) {
    const message = await validateRule(rule, value)
    if (seq !== validateSeq) return false
    if (message) {
      internalMessage.value = message
      errorRule = rule
      return false
    }
  }
  if (trigger === undefined || (errorRule !== null && active.includes(errorRule))) {
    internalMessage.value = ''
    errorRule = null
  }
  return true
}

function resetField() {
  if (prop && form?.model.value) {
    form.model.value[prop] = cloneSnapshot(initialValue)
  }
  validateSeq++
  internalMessage.value = ''
  errorRule = null
}

function clearValidate() {
  validateSeq++
  internalMessage.value = ''
  errorRule = null
}

const field: FitFormField = {
  prop: prop ?? '',
  validate,
  resetField,
  clearValidate,
  getMessage: () => internalMessage.value,
}
if (prop) form?.addField(field)
onUnmounted(() => {
  if (prop) form?.removeField(field)
})

provide(FORM_ITEM_CONTEXT_KEY, {
  errorId,
  describedBy,
  status,
  size,
  disabled,
  validate: (trigger?: FitFormRuleTrigger) => {
    void validate(trigger)
  },
})

defineExpose({ validate, resetField, clearValidate })
</script>

<template>
  <div :class="rootClass">
    <label
      v-if="label || slots.label"
      class="fit-form-item__label"
      :for="htmlFor"
      :style="labelWidth ? { width: labelWidth } : undefined"
    >
      <span v-if="required && !hideAsterisk" class="fit-form-item__asterisk" aria-hidden="true"
        >*</span
      >
      <slot name="label">{{ label }}</slot>
      <span v-if="labelSuffix" class="fit-form-item__suffix">{{ labelSuffix }}</span>
    </label>
    <div class="fit-form-item__content">
      <slot />
      <p v-if="hasError && showMessage" :id="errorId" class="fit-form-item__error" role="alert">
        <slot name="error" :message="internalMessage">{{ internalMessage }}</slot>
      </p>
    </div>
  </div>
</template>
