<script setup lang="ts" vapor>
import {
  computed,
  hasInjectionContext,
  inject,
  onUnmounted,
  provide,
  ref,
  shallowRef,
  toRaw,
  useSlots,
  useTemplateRef,
  watch,
} from 'vue'
import type { FitSize } from '@fit-internal/theme'
import {
  FORM_CONTEXT_KEY,
  FORM_ITEM_CONTEXT_KEY,
  nextFormItemErrorId,
  type FitFormField,
} from './context'
import { useLocale } from '../locale'
import {
  canonicalFormPath,
  getFormPath,
  getFormPathSegments,
  parseFormPath,
  setFormPath,
} from './path'
import type {
  FitFormItemProps,
  FitFormRule,
  FitFormRuleContext,
  FitFormRuleSource,
  FitFormRuleTrigger,
  FitFormStatus,
} from './types'
import {
  resolveBuiltinRuleMessage,
  validateRuleDetailed,
  type FitRuleValidationSource,
} from './validate'

// boolean prop 显式 default: undefined，绕过 Boolean casting（缺省铸 false 会吞掉上下文回退）
const {
  label = undefined,
  labelWidth: labelWidthProp = undefined,
  prop = undefined,
  required: requiredProp = undefined,
  rules: rulesProp = undefined,
  error = undefined,
  size: sizeProp = undefined,
  readonly: readonlyProp = undefined,
  for: htmlFor = undefined,
  labelSuffix: labelSuffixProp = undefined,
  showMessage: showMessageProp = undefined,
} = defineProps<FitFormItemProps>()
const slots = useSlots()
const { messages } = useLocale()

const form = hasInjectionContext() ? inject(FORM_CONTEXT_KEY, null) : null
const rootRef = useTemplateRef<HTMLElement>('root')

const EMPTY_RULES: FitFormRule[] = []

function resolveRuleSource(
  source: FitFormRuleSource | undefined,
  model: Record<string, unknown>,
): FitFormRule[] {
  if (!source) return EMPTY_RULES
  let resolved: FitFormRule | FitFormRule[]
  if (typeof source === 'function') {
    try {
      resolved = source(model)
    } catch (error) {
      if (import.meta.env.DEV) {
        console.warn('[FitForm] rules 函数求值失败，已按空规则处理。', error)
      }
      return EMPTY_RULES
    }
  } else {
    resolved = source
  }
  if (!resolved) return EMPTY_RULES
  return Array.isArray(resolved) ? resolved : [resolved]
}

/** 查找 Form rules[prop]：精确键优先，其次按归一化路径匹配（items[0].name ↔ items.0.name）。 */
function sharedRulesFor(propName: string): FitFormRuleSource | undefined {
  const table = form?.rules.value
  if (!table || !propName) return undefined
  if (Object.prototype.hasOwnProperty.call(table, propName)) return table[propName]
  const target = canonicalFormPath(propName)
  if (!target) return undefined
  for (const key of Object.keys(table)) {
    if (canonicalFormPath(key) === target) return table[key]
  }
  return undefined
}

/** 项级规则在前，合并 Form rules[prop]；函数规则按当前 model 求值。 */
function evaluateRules(): FitFormRule[] {
  const model = form?.model.value ?? {}
  const own = resolveRuleSource(rulesProp, model)
  const shared = prop ? resolveRuleSource(sharedRulesFor(prop), model) : EMPTY_RULES
  if (own.length === 0) return shared
  if (shared.length === 0) return own
  return [...own, ...shared]
}

const rules = computed<FitFormRule[]>(() => evaluateRules())
const required = computed(() => requiredProp ?? rules.value.some((rule) => rule.required === true))
const size = computed<FitSize | undefined>(() => sizeProp ?? form?.size.value)
const disabled = computed(() => form?.disabled.value ?? false)
const readonly = computed(() => readonlyProp ?? form?.readonly.value ?? false)
const labelWidth = computed(() => labelWidthProp ?? form?.labelWidth.value)
const labelSuffix = computed(() => labelSuffixProp ?? form?.labelSuffix.value)
const showMessage = computed(() => showMessageProp ?? form?.showMessage.value ?? true)
const hideAsterisk = computed(() => form?.hideRequiredAsterisk.value ?? false)

interface InternalErrorState {
  rule: FitFormRule
  ruleIndex: number
  value: unknown
  source: FitRuleValidationSource
  message: string
}

// 外部 error 覆盖内部校验结果；内部校验状态含来源，语言切换时默认文案响应式重算
const externalMessage = ref('')
const errorState = shallowRef<InternalErrorState | null>(null)
// 错误来源规则（O-1）：null 表示外部 error prop 或无错误；
// trigger 过滤校验通过仅清除来自本次 active 规则集的错误，不误清其他 trigger 的错误
watch(
  () => error,
  (value) => {
    externalMessage.value = value ?? ''
    errorState.value = null
  },
  { immediate: true },
)
const internalMessage = computed(() => {
  const state = errorState.value
  if (!state) return externalMessage.value
  if (state.source === 'rule-message' || state.source === 'validator-custom') {
    return state.message
  }
  if (state.source === 'validator-default') return messages.value.form.validateFailed
  const builtin = resolveBuiltinRuleMessage(state.rule, state.value, messages.value.form)
  return typeof builtin === 'string' ? builtin : state.message
})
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
    'is-readonly': readonly.value,
  },
])

/** 深克隆快照（不可克隆值回退原引用）。 */
function cloneSnapshot(value: unknown): unknown {
  try {
    return structuredClone(toRaw(value))
  } catch {
    return value
  }
}

const parsedPath = computed<string[] | null>(() => (prop ? parseFormPath(prop) : null))

// 注册时快照初始值：resetField 恢复快照而非删除键（破坏性变更，见 C04 报告）
let initialValue: unknown
let hasInitialValue = false
function captureInitialValue(): void {
  if (hasInitialValue || !prop || !form?.model.value) return
  if (parsedPath.value === null) return
  initialValue = cloneSnapshot(getFormPathSegments(form.model.value, parsedPath.value))
  hasInitialValue = true
}

function fieldValue(): unknown {
  return prop && form?.model.value
    ? getFormPathSegments(form.model.value, parsedPath.value)
    : undefined
}

// 校验序号：每次 validate 递增，await 后序号不符即丢弃过期结果，防止旧异步覆盖最新输入
let validateSeq = 0
let latestValidatePromise: Promise<boolean> | null = null

async function validate(trigger?: FitFormRuleTrigger): Promise<boolean> {
  const seq = ++validateSeq
  if (!prop) return true
  if (parsedPath.value === null) return true
  const run = (async () => {
    const allRules = evaluateRules()
    const value = fieldValue()
    const formMessages = messages.value.form
    const model = form?.model.value ?? {}
    let context: FitFormRuleContext | undefined
    let activeIndexes: number[] | null = null
    for (let index = 0; index < allRules.length; index++) {
      const rule = allRules[index]!
      if (trigger !== undefined) {
        if (rule.trigger !== undefined) {
          const matched = Array.isArray(rule.trigger)
            ? rule.trigger.includes(trigger)
            : rule.trigger === trigger
          if (!matched) continue
        }
        ;(activeIndexes ??= []).push(index)
      }
      if (!rule.validator) {
        const builtin = resolveBuiltinRuleMessage(rule, value, formMessages)
        if (builtin === undefined || builtin === null) continue
        errorState.value = {
          rule,
          ruleIndex: index,
          value,
          source: rule.message !== undefined ? 'rule-message' : 'builtin',
          message: builtin,
        }
        return false
      }
      if (!context) context = { model, prop }
      const result = await validateRuleDetailed(rule, value, formMessages, context)
      if (seq !== validateSeq) return false
      if (result.message) {
        errorState.value = {
          rule,
          ruleIndex: index,
          value,
          source: result.source,
          message: result.message,
        }
        return false
      }
    }
    const current = errorState.value
    if (
      trigger === undefined ||
      (current !== null && activeIndexes !== null && activeIndexes.includes(current.ruleIndex))
    ) {
      errorState.value = null
      externalMessage.value = ''
    }
    return true
  })()
  latestValidatePromise = run
  const result = await run
  if (seq !== validateSeq && latestValidatePromise) return latestValidatePromise
  return result
}

function resetField() {
  if (prop && form?.model.value && parsedPath.value !== null) {
    setFormPath(form.model.value, prop, cloneSnapshot(initialValue))
  }
  validateSeq++
  latestValidatePromise = Promise.resolve(true)
  errorState.value = null
  externalMessage.value = ''
}

function clearValidate() {
  validateSeq++
  latestValidatePromise = Promise.resolve(true)
  errorState.value = null
  externalMessage.value = ''
}

const FOCUSABLE_SELECTOR = [
  'input:not([disabled]):not([type="hidden"])',
  'textarea:not([disabled])',
  'select:not([disabled])',
  'button:not([disabled])',
  'a[href]',
  '[tabindex]:not([tabindex="-1"])',
].join(', ')

function isFocusableControl(el: HTMLElement): boolean {
  if (el.getAttribute('aria-hidden') === 'true') return false
  if (el.hasAttribute('disabled')) return false
  if (el.tabIndex < 0) return false
  if (el.closest('[hidden]')) return false
  return true
}

function findFocusableControl(root: HTMLElement): HTMLElement | null {
  const first = root.querySelector<HTMLElement>(FOCUSABLE_SELECTOR)
  if (!first) return null
  if (isFocusableControl(first)) return first
  for (const el of root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)) {
    if (el === first) continue
    if (isFocusableControl(el)) return el
  }
  return null
}

function scrollToField(): void {
  const root = rootRef.value
  if (!root) return
  if (typeof root.scrollIntoView === 'function') {
    root.scrollIntoView({ block: 'center', inline: 'nearest' })
  }
  const control = findFocusableControl(root)
  if (!control) return
  try {
    control.focus({ preventScroll: true })
  } catch {
    control.focus()
  }
}

const field: FitFormField = {
  get prop() {
    return prop ?? ''
  },
  validate,
  resetField,
  clearValidate,
  getMessage: () => internalMessage.value,
  scrollToField,
  getElement: () => rootRef.value,
}

let registered = false
function syncRegistration(): void {
  const valid = typeof prop === 'string' && prop.length > 0 && parsedPath.value !== null
  if (valid) captureInitialValue()
  if (valid && !registered) {
    form?.addField(field)
    registered = true
  } else if (!valid && registered) {
    form?.removeField(field)
    registered = false
  }
}
syncRegistration()
watch(
  () => prop,
  () => {
    syncRegistration()
  },
)
onUnmounted(() => {
  if (registered) form?.removeField(field)
  registered = false
})

const dependencies = computed<string[]>(() => {
  const set = new Set<string>()
  for (const rule of rules.value) {
    if (!rule.dependencies) continue
    for (const dep of rule.dependencies) {
      if (typeof dep === 'string' && dep) set.add(dep)
    }
  }
  return [...set]
})

function isSameValue(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true
  if (typeof a !== 'object' || a === null || typeof b !== 'object' || b === null) return false
  try {
    return JSON.stringify(a) === JSON.stringify(b)
  } catch {
    return false
  }
}

let previousDependencies: string[] = dependencies.value
let previousDependencyValues: unknown[] = previousDependencies.map((dep) =>
  cloneSnapshot(getFormPath(form?.model.value, dep)),
)
watch(
  () => {
    const deps = dependencies.value
    return {
      deps,
      values: deps.map((dep) => getFormPath(form?.model.value, dep)),
    }
  },
  (next) => {
    const depsChanged =
      next.deps.length !== previousDependencies.length ||
      next.deps.some((dep, index) => dep !== previousDependencies[index])
    const valuesChanged =
      next.values.length !== previousDependencyValues.length ||
      next.values.some((value, index) => !isSameValue(value, previousDependencyValues[index]))
    previousDependencies = next.deps
    previousDependencyValues = next.values.map((value) => cloneSnapshot(value))
    if (!depsChanged && valuesChanged && prop && parsedPath.value !== null) {
      void validate()
    }
  },
  { deep: true },
)

provide(FORM_ITEM_CONTEXT_KEY, {
  errorId,
  describedBy,
  status,
  size,
  disabled,
  readonly,
  validate: (trigger?: FitFormRuleTrigger) => {
    void validate(trigger)
  },
})

defineExpose({ validate, resetField, clearValidate })
</script>

<template>
  <div ref="root" :class="rootClass">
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
