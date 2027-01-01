<script setup lang="ts" vapor>
import {
  computed,
  hasInjectionContext,
  inject,
  nextTick,
  ref,
  shallowRef,
  useSlots,
  useTemplateRef,
  watch,
} from 'vue'
import { useConfig } from '@fit-internal/composables'
import type { FitSize } from '@fit-internal/theme'
import { nextOverlayId, useEscapeStack } from '../dialog/use-overlay'
import { FORM_ITEM_CONTEXT_KEY } from '../form/context'
import type { FitFormRuleTrigger } from '../form/types'
import { useLocale } from '../locale'
import { useOutsideClose } from '../popover/use-outside-close'
import { useFloating } from '../tooltip/use-floating'
import type { FitSelectOption, FitSelectProps } from './types'

const DEFAULT_OPTION_HEIGHT = 32
const VIRTUAL_OVERSCAN = 3
const VIRTUAL_MAX_HEIGHT = 264

// boolean prop 显式 default: undefined，绕过 Boolean casting（缺省铸 false 会吞掉上下文回退）
const {
  modelValue = '',
  options = [],
  multiple = false,
  multipleLimit = 0,
  placeholder = undefined,
  disabled: disabledProp = undefined,
  readonly: readonlyProp = undefined,
  size: sizeProp = undefined,
  status: statusProp = undefined,
  clearable = false,
  filterable = false,
  remote = false,
  filterMethod = undefined,
  loading = false,
  error = false,
  errorText = undefined,
  noDataText = undefined,
  noMatchText = undefined,
  virtual = false,
  optionHeight = DEFAULT_OPTION_HEIGHT,
  maxTagCount = 0,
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
  search: [query: string]
  retry: []
}>()
defineSlots<{
  option?: (props: { option: FitSelectOption; selected: boolean; active: boolean }) => unknown
  selected?: (props: { option: FitSelectOption; value: string | number; label: string }) => unknown
  empty?: (props: { query: string }) => unknown
  error?: (props: { errorText: string; retry: () => void }) => unknown
}>()
const slots = useSlots()

const formItem = hasInjectionContext() ? inject(FORM_ITEM_CONTEXT_KEY, null) : null
const config = useConfig()
const { locale, messages } = useLocale()
const resolvedPlaceholder = computed(() => placeholder ?? messages.value.select.placeholder)
const resolvedNoDataText = computed(() => noDataText ?? messages.value.select.noData)
const resolvedNoMatchText = computed(() => noMatchText ?? messages.value.select.noMatch)
const resolvedErrorText = computed(() => errorText ?? messages.value.select.error)

// 生效值优先级：显式 props > FormItem > ConfigProvider（仅 size）> 组件默认
const size = computed<FitSize>(() => sizeProp ?? formItem?.size.value ?? config.size.value ?? 'md')
const disabled = computed(() => disabledProp ?? formItem?.disabled.value ?? false)
const readonly = computed(() => readonlyProp ?? formItem?.readonly.value ?? false)
const status = computed(() => statusProp ?? formItem?.status.value)
const searchable = computed(() => filterable || remote)
const localFilter = computed(() => filterable && !remote)

// 模块级计数器生成稳定 id（禁实例 UID）；显式 id 响应式优先（与 Input O-2 一致）
const listboxId = nextOverlayId('fit-select-listbox')
const comboboxFallbackId = nextOverlayId('fit-select')
const comboboxId = computed(() => id ?? comboboxFallbackId)

const wrapperRef = useTemplateRef<HTMLElement>('wrapper')
const controlRef = useTemplateRef<HTMLElement>('control')
const inputRef = useTemplateRef<HTMLInputElement>('input')
const dropdownRef = useTemplateRef<HTMLElement>('dropdown')
const listboxRef = useTemplateRef<HTMLElement>('listbox')

const open = ref(false)
const query = ref('')
const activeIndex = ref(-1)
const hovering = ref(false)
const focused = ref(false)
const isComposing = ref(false)
const dropdownWidth = ref<number>()
const scrollTop = ref(0)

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
const optionMap = computed(() => {
  const map = new Map<string | number, FitSelectOption>()
  for (const option of allOptions.value) map.set(option.value, option)
  return map
})

// 已选值标签缓存：options 被远程结果替换后仍保留已选标签，新结果含同值选项时更新
const labelCache = shallowRef(new Map<string | number, string>())
watch(
  allOptions,
  (list) => {
    const next = new Map(labelCache.value)
    for (const option of list) next.set(option.value, option.label)
    labelCache.value = next
  },
  { immediate: true },
)

const selectedValues = computed<(string | number)[]>(() =>
  multiple ? (Array.isArray(modelValue) ? modelValue : []) : [],
)
const hasValue = computed(() =>
  multiple ? selectedValues.value.length > 0 : modelValue !== '' && modelValue != null,
)
const singleValue = computed<string | number>(() => (Array.isArray(modelValue) ? '' : modelValue))
const selectedOptions = computed<FitSelectOption[]>(() =>
  selectedValues.value.map(
    (value) =>
      optionMap.value.get(value) ?? {
        value,
        label: labelCache.value.get(value) ?? String(value),
      },
  ),
)
const displayText = computed(() => {
  if (!hasValue.value || multiple) return ''
  const value = singleValue.value
  const found = optionMap.value.get(value)
  if (found) return found.label
  return labelCache.value.get(value) ?? String(value)
})
const selectedOption = computed<FitSelectOption>(() => {
  if (multiple || !hasValue.value) return { value: '', label: '' }
  const value = singleValue.value
  return optionMap.value.get(value) ?? { value, label: displayText.value }
})
const hasSelectedSlot = computed(() => Boolean(slots.selected))
const hasOptionSlot = computed(() => Boolean(slots.option))
const showSelectedSlotInTrigger = computed(
  () => searchable.value && hasSelectedSlot.value && !multiple && hasValue.value && !open.value,
)

const filteredTree = computed<FitSelectOption[]>(() => {
  if (!localFilter.value || !query.value) return options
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
  setSize?: number
  posInSet?: number
}
interface GroupEntry {
  kind: 'group'
  id: string
  label: string
  children: OptionEntry[]
}
interface SpacerEntry {
  kind: 'spacer'
  id: string
  height: number
}
type VisibleEntry = OptionEntry | GroupEntry | SpacerEntry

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
const flatOptions = computed<OptionEntry[]>(() => {
  const out: OptionEntry[] = []
  const walk = (entries: (OptionEntry | GroupEntry)[]): void => {
    for (const entry of entries) {
      if (entry.kind === 'group') walk(entry.children)
      else out.push(entry)
    }
  }
  walk(renderEntries.value)
  return out
})

// ---------- 虚拟滚动 ----------

const hasGroups = computed(() => options.some((node) => Boolean(node.children)))
const virtualActive = computed(() => virtual && !hasGroups.value)
const optionHeightValid = computed(
  () => typeof optionHeight === 'number' && Number.isFinite(optionHeight) && optionHeight > 0,
)
const resolvedOptionHeight = computed(() =>
  optionHeightValid.value ? optionHeight : DEFAULT_OPTION_HEIGHT,
)
let warnedVirtualGroup = false
watch(
  () => virtual && hasGroups.value,
  (fallback) => {
    if (!fallback || warnedVirtualGroup || !import.meta.env.DEV) return
    warnedVirtualGroup = true
    console.warn('[FitSelect] 虚拟滚动暂不支持分组选项，已回退普通渲染。')
  },
  { immediate: true },
)
let warnedOptionHeight = false
watch(
  () => virtual && !optionHeightValid.value,
  (invalid) => {
    if (!invalid || warnedOptionHeight || !import.meta.env.DEV) return
    warnedOptionHeight = true
    console.warn('[FitSelect] optionHeight 必须为正数，已回退默认 32px。')
  },
  { immediate: true },
)
const virtualViewportHeight = computed(() =>
  Math.min(flatOptions.value.length * resolvedOptionHeight.value, VIRTUAL_MAX_HEIGHT),
)
const virtualRange = computed(() => {
  const total = flatOptions.value.length
  if (!virtualActive.value || total === 0) return { start: 0, end: total }
  const rowHeight = resolvedOptionHeight.value
  const viewport = virtualViewportHeight.value
  const top = Math.max(0, scrollTop.value)
  const rawStart = Math.floor(top / rowHeight) - VIRTUAL_OVERSCAN
  const rawEnd = Math.ceil((top + viewport) / rowHeight) + VIRTUAL_OVERSCAN
  const start = Math.min(Math.max(0, rawStart), Math.max(0, total - 1))
  const end = Math.min(total, Math.max(start, rawEnd))
  return { start, end }
})
const visibleEntries = computed<VisibleEntry[]>(() => {
  if (!virtualActive.value) return renderEntries.value
  const total = flatOptions.value.length
  const { start, end } = virtualRange.value
  const rowHeight = resolvedOptionHeight.value
  const entries: VisibleEntry[] = []
  const topHeight = start * rowHeight
  if (topHeight > 0) {
    entries.push({ kind: 'spacer', id: `${listboxId}-spacer-top`, height: topHeight })
  }
  for (let index = start; index < end; index++) {
    const entry = flatOptions.value[index]
    if (entry) entries.push({ ...entry, setSize: total, posInSet: entry.index + 1 })
  }
  const bottomHeight = (total - end) * rowHeight
  if (bottomHeight > 0) {
    entries.push({ kind: 'spacer', id: `${listboxId}-spacer-bottom`, height: bottomHeight })
  }
  return entries
})
const listboxStyle = computed(() =>
  virtualActive.value ? { height: `${virtualViewportHeight.value}px` } : {},
)
const rootStyle = computed(() =>
  virtualActive.value ? { '--_fit-select-option-height': `${resolvedOptionHeight.value}px` } : {},
)

function ensureActiveVisible(): void {
  if (!virtualActive.value) return
  const index = activeIndex.value
  const total = flatOptions.value.length
  if (index < 0 || index >= total) return
  const rowHeight = resolvedOptionHeight.value
  const viewport = virtualViewportHeight.value
  const top = Math.max(0, scrollTop.value)
  const itemTop = index * rowHeight
  const itemBottom = itemTop + rowHeight
  let next = top
  if (itemTop < top) next = itemTop
  else if (itemBottom > top + viewport) next = itemBottom - viewport
  if (next !== top) {
    scrollTop.value = next
    if (listboxRef.value) listboxRef.value.scrollTop = next
  }
}

function onListboxScroll(event: Event): void {
  scrollTop.value = Math.max(0, (event.target as HTMLElement).scrollTop)
}

watch(flatOptions, () => {
  scrollTop.value = 0
  if (listboxRef.value) listboxRef.value.scrollTop = 0
  ensureActiveVisible()
})
watch(
  activeIndex,
  () => {
    if (open.value) ensureActiveVisible()
  },
  { flush: 'post' },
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
function isActive(entry: OptionEntry): boolean {
  return entry.index === activeIndex.value
}

const activeId = computed(() => {
  const entry = flatOptions.value[activeIndex.value]
  if (!entry) return undefined
  if (virtualActive.value) {
    const { start, end } = virtualRange.value
    if (activeIndex.value < start || activeIndex.value >= end) return undefined
  }
  return entry.id
})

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
  ensureActiveVisible()
}
function edgeActive(edge: 'first' | 'last'): void {
  const enabled = enabledFlat()
  const entry = edge === 'first' ? enabled[0] : enabled[enabled.length - 1]
  if (entry) {
    activeIndex.value = entry.index
    ensureActiveVisible()
  }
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
    ensureActiveVisible()
    nextTick(() => {
      dropdownWidth.value = wrapperRef.value?.offsetWidth
      if (virtualActive.value && listboxRef.value) listboxRef.value.scrollTop = scrollTop.value
    })
  } else {
    activeIndex.value = -1
    scrollTop.value = 0
    if (listboxRef.value) listboxRef.value.scrollTop = 0
  }
  emit('visible-change', value)
}

function reportValidate(trigger: FitFormRuleTrigger): void {
  if (validateEvent) formItem?.validate(trigger)
}

function focusCombobox(): void {
  if (searchable.value) inputRef.value?.focus()
  else controlRef.value?.focus()
}

function selectOption(option: FitSelectOption): void {
  if (readonly.value || isOptionDisabled(option)) return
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
  if (disabled.value || readonly.value) return
  const next = selectedValues.value.filter((item) => item !== value)
  emit('update:modelValue', next)
  emit('change', next)
  emit('remove-tag', value)
  reportValidate('change')
  focusCombobox()
}

const showClear = computed(
  () =>
    clearable &&
    !disabled.value &&
    !readonly.value &&
    hasValue.value &&
    (hovering.value || focused.value),
)

function clear(): void {
  if (disabled.value || readonly.value) return
  const empty = multiple ? [] : ''
  emit('update:modelValue', empty)
  emit('change', empty)
  emit('clear')
  reportValidate('change')
  focusCombobox()
}

function onWrapperClick(): void {
  if (disabled.value || readonly.value) return
  if (searchable.value) {
    focusCombobox()
    if (!open.value) setOpen(true)
  } else {
    setOpen(!open.value)
  }
}

function onKeydown(event: KeyboardEvent): void {
  if (disabled.value || readonly.value) return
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
        const entry = flatOptions.value[activeIndex.value]
        if (entry) selectOption(entry.option)
      } else {
        setOpen(true)
      }
      break
    case ' ':
      if (!searchable.value) {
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

// ---------- 搜索输入（IME 保护 / 远程搜索） ----------

function handleQueryInput(event: Event): void {
  if (readonly.value) return
  // IME 组合期间不过滤，compositionend 一次性提交
  if (isComposing.value) return
  if (!open.value) setOpen(true)
  query.value = (event.target as HTMLInputElement).value
  activeIndex.value = enabledFlat()[0]?.index ?? -1
  ensureActiveVisible()
}
function handleCompositionEnd(event: CompositionEvent): void {
  isComposing.value = false
  handleQueryInput(event)
}

watch(
  query,
  (next, prev) => {
    if (!remote || next === prev) return
    emit('search', next)
  },
  { flush: 'sync' },
)

const inputValue = computed(() => {
  if (open.value) return query.value
  if (multiple) return ''
  if (showSelectedSlotInTrigger.value) return ''
  return displayText.value
})
const inputPlaceholder = computed(() => {
  if (multiple) return hasValue.value ? '' : resolvedPlaceholder.value
  if (hasValue.value) return open.value || !hasSelectedSlot.value ? displayText.value : ''
  return resolvedPlaceholder.value
})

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
watch(
  () => readonly.value,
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
    'is-readonly': readonly.value,
    'is-focus': focused.value,
    'is-open': open.value,
    'is-loading': loading,
    'is-virtual': virtualActive.value,
    'is-error': status.value === 'error',
    'is-success': status.value === 'success',
    'is-warning': status.value === 'warning',
  },
])

const describedByValue = computed(
  () => [describedBy, formItem?.describedBy.value].filter(Boolean).join(' ') || undefined,
)

const comboboxAttrs = computed(() => ({
  id: comboboxId.value,
  role: 'combobox' as const,
  'aria-haspopup': 'listbox' as const,
  'aria-expanded': open.value ? ('true' as const) : ('false' as const),
  'aria-controls': listboxId,
  'aria-activedescendant': open.value ? activeId.value : undefined,
  'aria-disabled': disabled.value ? ('true' as const) : undefined,
  'aria-readonly': readonly.value ? ('true' as const) : undefined,
  'aria-invalid': status.value === 'error' ? ('true' as const) : undefined,
  'aria-describedby': describedByValue.value,
  'aria-required': required ? ('true' as const) : undefined,
  'aria-label': label,
}))
// filterable/remote 时 combobox 语义由内嵌 input 承载，外层 wrapper 仅作容器
const wrapperAttrs = computed(() => (searchable.value ? {} : comboboxAttrs.value))

// Teleport 模式浮层根绑 teleportProps 继承局部主题；定位样式与主题 CSS 变量合并
const dropdownAttrs = computed(() => {
  const themed = teleport ? config.teleportProps.value : undefined
  return {
    ...themed,
    'aria-busy': loading ? ('true' as const) : undefined,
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

const visibleSelectedOptions = computed(() =>
  maxTagCount > 0 ? selectedOptions.value.slice(0, maxTagCount) : selectedOptions.value,
)
const hiddenSelectedOptions = computed(() =>
  maxTagCount > 0 ? selectedOptions.value.slice(maxTagCount) : [],
)
const hiddenTagsTitle = computed(() => {
  const hidden = hiddenSelectedOptions.value
  if (hidden.length === 0) return ''
  const separator = locale.value === 'zh-CN' ? '、' : ', '
  return messages.value.select.hiddenTags(
    hidden.length,
    hidden.map((option) => option.label).join(separator),
  )
})

function onRetry(): void {
  emit('retry')
}

defineExpose({
  /** 聚焦组合框（filterable/remote 时为内嵌输入框）。 */
  focus: focusCombobox,
  /** 失焦组合框。 */
  blur: () => (searchable.value ? inputRef.value?.blur() : controlRef.value?.blur()),
  /** 清空值并发出 change/clear 事件（禁用/只读时不生效）。 */
  clear,
})
</script>

<template>
  <div
    ref="wrapper"
    :class="rootClass"
    :style="rootStyle"
    @mouseenter="hovering = true"
    @mouseleave="hovering = false"
  >
    <div
      ref="control"
      class="fit-select__wrapper"
      v-bind="wrapperAttrs"
      :tabindex="searchable ? undefined : disabled ? -1 : 0"
      @click="onWrapperClick"
      @keydown="onKeydown"
      @focus="handleFocus"
      @blur="handleBlur"
    >
      <span v-if="multiple" class="fit-select__tags">
        <span v-for="opt in visibleSelectedOptions" :key="opt.value" class="fit-select__tag">
          <slot name="selected" :option="opt" :value="opt.value" :label="opt.label">{{
            opt.label
          }}</slot>
          <button
            v-if="!disabled && !readonly"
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
        <span
          v-if="hiddenSelectedOptions.length > 0"
          class="fit-select__tag fit-select__tag--more"
          :title="hiddenTagsTitle"
        >
          <span aria-hidden="true">+{{ hiddenSelectedOptions.length }}</span>
          <span class="fit-select__sr-only">{{ hiddenTagsTitle }}</span>
        </span>
      </span>
      <span v-if="showSelectedSlotInTrigger" class="fit-select__label fit-select__selected">
        <slot
          name="selected"
          :option="selectedOption"
          :value="selectedOption.value"
          :label="selectedOption.label"
        />
      </span>
      <input
        v-if="searchable"
        ref="input"
        class="fit-select__input"
        :class="{ 'is-selected-slot': showSelectedSlotInTrigger }"
        v-bind="comboboxAttrs"
        aria-autocomplete="list"
        :value="inputValue"
        :placeholder="inputPlaceholder"
        :disabled="disabled"
        :readonly="readonly"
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
      >
        <template v-if="hasValue && hasSelectedSlot">
          <slot
            name="selected"
            :option="selectedOption"
            :value="selectedOption.value"
            :label="selectedOption.label"
          />
        </template>
        <template v-else>{{ hasValue ? displayText : resolvedPlaceholder }}</template>
      </span>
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
        <div v-if="loading" class="fit-select__loading" role="status" aria-live="polite">
          <span class="fit-select__spinner" aria-hidden="true" />
          <span class="fit-select__loading-text">{{ messages.select.loading }}</span>
        </div>
        <div v-else-if="error" class="fit-select__error">
          <slot name="error" :errorText="resolvedErrorText" :retry="onRetry">
            <span class="fit-select__error-text" role="alert">{{ resolvedErrorText }}</span>
            <button type="button" class="fit-select__retry" @click="onRetry">
              {{ messages.select.retry }}
            </button>
          </slot>
        </div>
        <div
          v-show="!loading && !error"
          :id="listboxId"
          ref="listbox"
          class="fit-select__listbox"
          role="listbox"
          :aria-multiselectable="multiple ? 'true' : undefined"
          :aria-label="label"
          :style="listboxStyle"
          @scroll="onListboxScroll"
        >
          <template v-if="hasOptionSlot">
            <template v-for="entry in visibleEntries" :key="entry.id">
              <div
                v-if="entry.kind === 'spacer'"
                class="fit-select__spacer"
                role="presentation"
                aria-hidden="true"
                :style="{ height: `${entry.height}px` }"
              />
              <div
                v-else-if="entry.kind === 'group'"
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
                  <slot
                    name="option"
                    :option="child.option"
                    :selected="isSelected(child.option)"
                    :active="isActive(child)"
                    >{{ child.option.label }}</slot
                  >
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
                :aria-setsize="entry.setSize"
                :aria-posinset="entry.posInSet"
                @click="selectOption(entry.option)"
                @mouseenter="activeIndex = entry.index"
              >
                <slot
                  name="option"
                  :option="entry.option"
                  :selected="isSelected(entry.option)"
                  :active="isActive(entry)"
                  >{{ entry.option.label }}</slot
                >
              </div>
            </template>
          </template>
          <template v-else>
            <template v-for="entry in visibleEntries" :key="entry.id">
              <div
                v-if="entry.kind === 'spacer'"
                class="fit-select__spacer"
                role="presentation"
                aria-hidden="true"
                :style="{ height: `${entry.height}px` }"
              />
              <div
                v-else-if="entry.kind === 'group'"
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
                :aria-setsize="entry.setSize"
                :aria-posinset="entry.posInSet"
                @click="selectOption(entry.option)"
                @mouseenter="activeIndex = entry.index"
              >
                {{ entry.option.label }}
              </div>
            </template>
          </template>
        </div>
        <div v-if="!loading && !error && flatOptions.length === 0" class="fit-select__empty">
          <slot name="empty" :query="query">{{ emptyText }}</slot>
        </div>
      </div>
    </Teleport>
  </div>
</template>
