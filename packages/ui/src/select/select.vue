<script setup lang="ts" vapor>
import { computed, hasInjectionContext, inject, nextTick, ref, useTemplateRef, watch } from 'vue'
import { useConfig } from '@fit-internal/composables'
import type { FitSize } from '@fit-internal/theme'
import { nextOverlayId, useEscapeStack } from '../dialog/use-overlay'
import { FORM_ITEM_CONTEXT_KEY } from '../form/context'
import type { FitFormRuleTrigger } from '../form/types'
import { useLocale } from '../locale'
import { useOutsideClose } from '../popover/use-outside-close'
import { useFloating } from '../tooltip/use-floating'
import type { FitSelectOption, FitSelectProps } from './types'

// boolean prop 显式 default: undefined，绕过 Boolean casting（缺省铸 false 会吞掉上下文回退）
const {
  modelValue = '',
  options = [],
  multiple = false,
  multipleLimit = 0,
  placeholder = undefined,
  disabled: disabledProp = undefined,
  size: sizeProp = undefined,
  status: statusProp = undefined,
  clearable = false,
  filterable = false,
  filterMethod = undefined,
  noDataText = undefined,
  noMatchText = undefined,
  placement = 'bottom-start',
  teleport = true,
  name = undefined,
  id = undefined,
  label = undefined,
  required = false,
  describedBy = undefined,
  validateEvent = true,
} = defineProps<FitSelectProps>()
const emit = defineEmits<{
  'update:modelValue': [value: string | number | (string | number)[]]
  change: [value: string | number | (string | number)[]]
  'visible-change': [visible: boolean]
  'remove-tag': [value: string | number]
  clear: []
  focus: [event: FocusEvent]
  blur: [event: FocusEvent]
}>()

const formItem = hasInjectionContext() ? inject(FORM_ITEM_CONTEXT_KEY, null) : null
const config = useConfig()
const { messages } = useLocale()
const resolvedPlaceholder = computed(() => placeholder ?? messages.value.select.placeholder)
const resolvedNoDataText = computed(() => noDataText ?? messages.value.select.noData)
const resolvedNoMatchText = computed(() => noMatchText ?? messages.value.select.noMatch)

// 生效值优先级：显式 props > FormItem > ConfigProvider（仅 size）> 组件默认
const size = computed<FitSize>(() => sizeProp ?? formItem?.size.value ?? config.size.value ?? 'md')
const disabled = computed(() => disabledProp ?? formItem?.disabled.value ?? false)
const status = computed(() => statusProp ?? formItem?.status.value)

// 模块级计数器生成稳定 id（禁实例 UID）
const listboxId = nextOverlayId('fit-select-listbox')
const comboboxId = id ?? nextOverlayId('fit-select')

const wrapperRef = useTemplateRef<HTMLElement>('wrapper')
const controlRef = useTemplateRef<HTMLElement>('control')
const inputRef = useTemplateRef<HTMLInputElement>('input')
const dropdownRef = useTemplateRef<HTMLElement>('dropdown')

const open = ref(false)
const query = ref('')
const activeIndex = ref(-1)
const hovering = ref(false)
const focused = ref(false)
const isComposing = ref(false)
const dropdownWidth = ref<number>()

const { floatingStyle, actualPlacement } = useFloating({
  open,
  getAnchor: () => wrapperRef.value,
  getFloating: () => dropdownRef.value,
  placement: () => placement,
  offset: () => 4,
  teleport: () => teleport,
})

// ---------- 选项数据 ----------

function flatten(list: FitSelectOption[]): FitSelectOption[] {
  return list.flatMap((node) => (node.children ? flatten(node.children) : [node]))
}
const allOptions = computed(() => flatten(options))

const selectedValues = computed<(string | number)[]>(() =>
  multiple ? (Array.isArray(modelValue) ? modelValue : []) : [],
)
const hasValue = computed(() =>
  multiple ? selectedValues.value.length > 0 : modelValue !== '' && modelValue != null,
)
const selectedOptions = computed<FitSelectOption[]>(() =>
  selectedValues.value.map(
    (value) =>
      allOptions.value.find((opt) => opt.value === value) ?? { value, label: String(value) },
  ),
)
const displayText = computed(
  () => allOptions.value.find((opt) => opt.value === modelValue)?.label ?? '',
)

const filteredTree = computed<FitSelectOption[]>(() => {
  if (!filterable || !query.value) return options
  const keyword = query.value.toLowerCase()
  const match = (opt: FitSelectOption) =>
    filterMethod ? filterMethod(query.value, opt) : opt.label.toLowerCase().includes(keyword)
  const walk = (list: FitSelectOption[]): FitSelectOption[] =>
    list.flatMap((node) => {
      if (!node.children) return match(node) ? [node] : []
      const children = walk(node.children)
      return children.length > 0 ? [{ ...node, children }] : []
    })
  return walk(options)
})

interface OptionEntry {
  kind: 'option'
  id: string
  index: number
  option: FitSelectOption
}
interface GroupEntry {
  kind: 'group'
  id: string
  label: string
  children: OptionEntry[]
}

// 渲染条目：分组标题 + 扁平编号的叶子选项（aria-activedescendant 按扁平索引寻址）
const renderEntries = computed<(OptionEntry | GroupEntry)[]>(() => {
  let index = 0
  const toEntry = (option: FitSelectOption): OptionEntry => ({
    kind: 'option',
    id: `${listboxId}-option-${index}`,
    index: index++,
    option,
  })
  return filteredTree.value.map((node, i) =>
    node.children
      ? {
          kind: 'group' as const,
          id: `${listboxId}-group-${i}`,
          label: node.label,
          children: node.children.map(toEntry),
        }
      : toEntry(node),
  )
})
const flatOptions = computed<OptionEntry[]>(() =>
  renderEntries.value.flatMap((entry) => (entry.kind === 'group' ? entry.children : [entry])),
)
const emptyText = computed(() =>
  query.value ? resolvedNoMatchText.value : resolvedNoDataText.value,
)

function isSelected(option: FitSelectOption): boolean {
  return multiple ? selectedValues.value.includes(option.value) : modelValue === option.value
}
function isOptionDisabled(option: FitSelectOption): boolean {
  return (
    Boolean(option.disabled) ||
    (multiple &&
      multipleLimit > 0 &&
      selectedValues.value.length >= multipleLimit &&
      !isSelected(option))
  )
}
function optionClass(entry: OptionEntry): Record<string, boolean> {
  return {
    'is-selected': isSelected(entry.option),
    'is-active': entry.index === activeIndex.value,
    'is-disabled': isOptionDisabled(entry.option),
  }
}

const activeId = computed(
  () => flatOptions.value.find((entry) => entry.index === activeIndex.value)?.id,
)

function enabledFlat(): OptionEntry[] {
  return flatOptions.value.filter((entry) => !isOptionDisabled(entry.option))
}
function moveActive(delta: number): void {
  const enabled = enabledFlat()
  if (enabled.length === 0) return
  const pos = enabled.findIndex((entry) => entry.index === activeIndex.value)
  const next =
    pos < 0 ? (delta > 0 ? 0 : enabled.length - 1) : (pos + delta + enabled.length) % enabled.length
  activeIndex.value = enabled[next]!.index
}
function edgeActive(edge: 'first' | 'last'): void {
  const enabled = enabledFlat()
  const entry = edge === 'first' ? enabled[0] : enabled[enabled.length - 1]
  if (entry) activeIndex.value = entry.index
}

// ---------- 开合 / 选择 ----------

function setOpen(value: boolean): void {
  if (open.value === value) return
  open.value = value
  query.value = ''
  if (value) {
    const enabled = enabledFlat()
    const selected = enabled.find((entry) => isSelected(entry.option))
    activeIndex.value = (selected ?? enabled[0])?.index ?? -1
    nextTick(() => {
      dropdownWidth.value = wrapperRef.value?.offsetWidth
    })
  } else {
    activeIndex.value = -1
  }
  emit('visible-change', value)
}

function reportValidate(trigger: FitFormRuleTrigger): void {
  if (validateEvent) formItem?.validate(trigger)
}

function focusCombobox(): void {
  if (filterable) inputRef.value?.focus()
  else controlRef.value?.focus()
}

function selectOption(option: FitSelectOption): void {
  if (isOptionDisabled(option)) return
  if (multiple) {
    const next = [...selectedValues.value]
    const index = next.indexOf(option.value)
    if (index >= 0) next.splice(index, 1)
    else next.push(option.value)
    emit('update:modelValue', next)
    emit('change', next)
    reportValidate('change')
    query.value = ''
    focusCombobox()
  } else {
    if (modelValue !== option.value) {
      emit('update:modelValue', option.value)
      emit('change', option.value)
      reportValidate('change')
    }
    setOpen(false)
  }
}

function removeTag(value: string | number): void {
  if (disabled.value) return
  const next = selectedValues.value.filter((item) => item !== value)
  emit('update:modelValue', next)
  emit('change', next)
  emit('remove-tag', value)
  reportValidate('change')
  focusCombobox()
}

const showClear = computed(
  () => clearable && !disabled.value && hasValue.value && (hovering.value || focused.value),
)

function clear(): void {
  const empty = multiple ? [] : ''
  emit('update:modelValue', empty)
  emit('change', empty)
  emit('clear')
  reportValidate('change')
  focusCombobox()
}

function onWrapperClick(): void {
  if (disabled.value) return
  if (filterable) {
    focusCombobox()
    if (!open.value) setOpen(true)
  } else {
    setOpen(!open.value)
  }
}

function onKeydown(event: KeyboardEvent): void {
  if (disabled.value) return
  // IME 组合期不响应键盘（确认回车/取消 Esc 归 IME 处理），见 ADR-005§5
  if (isComposing.value || event.isComposing) return
  switch (event.key) {
    case 'ArrowDown':
      event.preventDefault()
      if (open.value) moveActive(1)
      else setOpen(true)
      break
    case 'ArrowUp':
      event.preventDefault()
      if (open.value) moveActive(-1)
      else setOpen(true)
      break
    case 'Enter':
      event.preventDefault()
      if (open.value) {
        const entry = flatOptions.value.find((item) => item.index === activeIndex.value)
        if (entry) selectOption(entry.option)
      } else {
        setOpen(true)
      }
      break
    case ' ':
      if (!filterable) {
        event.preventDefault()
        setOpen(!open.value)
      }
      break
    case 'Home':
      if (open.value) {
        event.preventDefault()
        edgeActive('first')
      }
      break
    case 'End':
      if (open.value) {
        event.preventDefault()
        edgeActive('last')
      }
      break
    case 'Tab':
      if (open.value) {
        skipRestore = true
        setOpen(false)
      }
      break
  }
}

// ---------- 搜索输入（IME 保护） ----------

function handleQueryInput(event: Event): void {
  // IME 组合期间不过滤，compositionend 一次性提交
  if (isComposing.value) return
  if (!open.value) setOpen(true)
  query.value = (event.target as HTMLInputElement).value
  activeIndex.value = enabledFlat()[0]?.index ?? -1
}
function handleCompositionEnd(event: CompositionEvent): void {
  isComposing.value = false
  handleQueryInput(event)
}

const inputValue = computed(() => (open.value ? query.value : multiple ? '' : displayText.value))
const inputPlaceholder = computed(() =>
  multiple
    ? hasValue.value
      ? ''
      : resolvedPlaceholder.value
    : hasValue.value
      ? displayText.value
      : resolvedPlaceholder.value,
)

function handleFocus(event: FocusEvent): void {
  focused.value = true
  emit('focus', event)
}
function handleBlur(event: FocusEvent): void {
  focused.value = false
  emit('blur', event)
  reportValidate('blur')
}

// ---------- 浮层行为（ESC / 外部点击 / 焦点还原） ----------

let skipRestore = false
let restoreTarget: HTMLElement | null = null
function rememberFocus(): void {
  restoreTarget = document.activeElement instanceof HTMLElement ? document.activeElement : null
}
function tryRestoreFocus(): void {
  const active = document.activeElement
  const panel = dropdownRef.value
  if (
    !skipRestore &&
    restoreTarget &&
    (active === document.body || (panel && active instanceof Node && panel.contains(active)))
  ) {
    restoreTarget.focus()
  }
  restoreTarget = null
  skipRestore = false
}

const escape = useEscapeStack(() => {
  // Esc 经文档级全局栈派发，绕过 onKeydown：组合期 Esc 用于取消 IME 候选，不关浮层
  if (isComposing.value) return
  if (open.value) setOpen(false)
})
const outside = useOutsideClose({
  contains: (target) =>
    Boolean(wrapperRef.value?.contains(target)) || Boolean(dropdownRef.value?.contains(target)),
  onOutside: () => {
    if (open.value) setOpen(false)
  },
})

// flush: 'sync' 保证触发器点击打开时立即入栈，同一次 click 冒泡到 document 前完成接线
watch(
  open,
  (isOpen) => {
    if (isOpen) {
      rememberFocus()
      escape.push()
      outside.push()
    } else {
      escape.pop()
      outside.pop()
      tryRestoreFocus()
    }
  },
  { immediate: true, flush: 'sync' },
)

watch(
  () => disabled.value,
  (value) => {
    if (value) setOpen(false)
  },
)

// ---------- 展示属性 ----------

const rootClass = computed(() => [
  'fit-select',
  `fit-select--${size.value}`,
  {
    'is-disabled': disabled.value,
    'is-focus': focused.value,
    'is-open': open.value,
    'is-error': status.value === 'error',
    'is-success': status.value === 'success',
    'is-warning': status.value === 'warning',
  },
])

const describedByValue = computed(
  () => [describedBy, formItem?.describedBy.value].filter(Boolean).join(' ') || undefined,
)

const comboboxAttrs = computed(() => ({
  id: comboboxId,
  role: 'combobox' as const,
  'aria-haspopup': 'listbox' as const,
  'aria-expanded': open.value ? ('true' as const) : ('false' as const),
  'aria-controls': listboxId,
  'aria-activedescendant': open.value ? activeId.value : undefined,
  'aria-disabled': disabled.value ? ('true' as const) : undefined,
  'aria-invalid': status.value === 'error' ? ('true' as const) : undefined,
  'aria-describedby': describedByValue.value,
  'aria-required': required ? ('true' as const) : undefined,
  'aria-label': label,
}))
// filterable 时 combobox 语义由内嵌 input 承载，外层 wrapper 仅作容器
const wrapperAttrs = computed(() => (filterable ? {} : comboboxAttrs.value))

// Teleport 模式浮层根绑 teleportProps 继承局部主题；定位样式与主题 CSS 变量合并
const dropdownAttrs = computed(() => {
  const themed = teleport ? config.teleportProps.value : undefined
  return {
    ...themed,
    style: {
      ...themed?.style,
      ...floatingStyle.value,
      minWidth: dropdownWidth.value != null ? `${dropdownWidth.value}px` : undefined,
    },
  }
})

const hiddenValue = computed(() =>
  Array.isArray(modelValue) ? modelValue.join(',') : String(modelValue ?? ''),
)

defineExpose({
  /** 聚焦组合框（filterable 时为内嵌输入框）。 */
  focus: focusCombobox,
  /** 失焦组合框。 */
  blur: () => (filterable ? inputRef.value?.blur() : controlRef.value?.blur()),
  /** 清空值并发出 change/clear 事件。 */
  clear,
})
</script>

<template>
  <div
    ref="wrapper"
    :class="rootClass"
    @mouseenter="hovering = true"
    @mouseleave="hovering = false"
  >
    <div
      ref="control"
      class="fit-select__wrapper"
      v-bind="wrapperAttrs"
      :tabindex="filterable ? undefined : disabled ? -1 : 0"
      @click="onWrapperClick"
      @keydown="onKeydown"
      @focus="handleFocus"
      @blur="handleBlur"
    >
      <span v-if="multiple" class="fit-select__tags">
        <span v-for="opt in selectedOptions" :key="opt.value" class="fit-select__tag">
          {{ opt.label }}
          <button
            v-if="!disabled"
            type="button"
            class="fit-select__tag-close"
            tabindex="-1"
            :aria-label="messages.select.removeTag(opt.label)"
            @mousedown.prevent
            @click.stop="removeTag(opt.value)"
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
        </span>
      </span>
      <input
        v-if="filterable"
        ref="input"
        class="fit-select__input"
        v-bind="comboboxAttrs"
        aria-autocomplete="list"
        :value="inputValue"
        :placeholder="inputPlaceholder"
        :disabled="disabled"
        @input="handleQueryInput"
        @focus="handleFocus"
        @blur="handleBlur"
        @compositionstart="isComposing = true"
        @compositionend="handleCompositionEnd"
      />
      <span
        v-else-if="!multiple || !hasValue"
        class="fit-select__label"
        :class="{ 'is-placeholder': !hasValue }"
        >{{ hasValue ? displayText : resolvedPlaceholder }}</span
      >
      <span class="fit-select__suffix">
        <button
          v-if="showClear"
          type="button"
          class="fit-select__clear"
          tabindex="-1"
          :aria-label="messages.select.clear"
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
        <svg
          class="fit-select__arrow"
          :class="{ 'is-open': open }"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M6 9l6 6 6-6"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </span>
    </div>
    <input v-if="name" type="hidden" :name="name" :value="hiddenValue" />
    <Teleport to="body" :disabled="!teleport">
      <div
        ref="dropdown"
        v-show="open"
        class="fit-select__dropdown"
        :class="{ 'is-inline': !teleport }"
        :data-placement="actualPlacement"
        v-bind="dropdownAttrs"
        @mousedown.prevent
      >
        <div
          :id="listboxId"
          class="fit-select__listbox"
          role="listbox"
          :aria-multiselectable="multiple ? 'true' : undefined"
          :aria-label="label"
        >
          <template v-for="entry in renderEntries" :key="entry.id">
            <div
              v-if="entry.kind === 'group'"
              class="fit-select__group"
              role="group"
              :aria-labelledby="entry.id"
            >
              <div :id="entry.id" class="fit-select__group-title">{{ entry.label }}</div>
              <div
                v-for="child in entry.children"
                :id="child.id"
                :key="child.id"
                class="fit-select__option"
                :class="optionClass(child)"
                role="option"
                :aria-selected="isSelected(child.option) ? 'true' : 'false'"
                :aria-disabled="isOptionDisabled(child.option) ? 'true' : undefined"
                @click="selectOption(child.option)"
                @mouseenter="activeIndex = child.index"
              >
                {{ child.option.label }}
              </div>
            </div>
            <div
              v-else
              :id="entry.id"
              class="fit-select__option"
              :class="optionClass(entry)"
              role="option"
              :aria-selected="isSelected(entry.option) ? 'true' : 'false'"
              :aria-disabled="isOptionDisabled(entry.option) ? 'true' : undefined"
              @click="selectOption(entry.option)"
              @mouseenter="activeIndex = entry.index"
            >
              {{ entry.option.label }}
            </div>
          </template>
        </div>
        <div v-if="flatOptions.length === 0" class="fit-select__empty">{{ emptyText }}</div>
      </div>
    </Teleport>
  </div>
</template>
