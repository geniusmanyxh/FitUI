<script setup lang="ts" vapor>
import { computed, hasInjectionContext, inject, nextTick, ref, useTemplateRef, watch } from 'vue'
import { useConfig } from '@fit-internal/composables'
import type { FitSize } from '@fit-internal/theme'
import {
  addDays,
  addMonths,
  compareDate,
  daysInMonth,
  formatDate,
  getMonthGrid,
  getWeekday,
  isValidDate,
  normalizeDateRange,
  parseDate,
  todayString,
  type FitCalendarCell,
} from '../date'
import { nextOverlayId, useEscapeStack, useFocusTrap } from '../dialog/use-overlay'
import { FORM_ITEM_CONTEXT_KEY } from '../form/context'
import type { FitFormRuleTrigger } from '../form/types'
import { useLocale } from '../locale'
import { useOutsideClose } from '../popover/use-outside-close'
import { useFloating } from '../tooltip/use-floating'
import type { FitDateRangePickerProps, FitDateRangePreset, FitDateRangeValue } from './types'

// boolean prop 显式 default: undefined，绕过 Boolean casting（缺省铸 false 会吞掉上下文回退）
const {
  placeholder = undefined,
  disabled: disabledProp = undefined,
  readonly: readonlyProp = undefined,
  clearable = false,
  size: sizeProp = undefined,
  status: statusProp = undefined,
  disabledDate = undefined,
  min = undefined,
  max = undefined,
  presets = [],
  placement = 'bottom-start',
  teleport = true,
  name = undefined,
  id = undefined,
  label = undefined,
  required = false,
  describedBy = undefined,
  validateEvent = true,
} = defineProps<FitDateRangePickerProps>()
const value = defineModel<FitDateRangeValue>('modelValue', { default: null })
const open = defineModel<boolean>('open', { default: false })
const emit = defineEmits<{
  change: [value: FitDateRangeValue]
  clear: []
  focus: [event: FocusEvent]
  blur: [event: FocusEvent]
}>()

const formItem = hasInjectionContext() ? inject(FORM_ITEM_CONTEXT_KEY, null) : null
const config = useConfig()
const { messages } = useLocale()

// 生效值优先级：显式 props > FormItem > ConfigProvider（仅 size）> 组件默认
const size = computed<FitSize>(() => sizeProp ?? formItem?.size.value ?? config.size.value ?? 'md')
const disabled = computed(() => disabledProp ?? formItem?.disabled.value ?? false)
const readonly = computed(() => readonlyProp ?? formItem?.readonly.value ?? false)
const status = computed(() => statusProp ?? formItem?.status.value)
const locked = computed(() => disabled.value || readonly.value)

// 模块级计数器生成稳定 id（禁实例 UID）
const fallbackTriggerId = nextOverlayId('fit-date-range-picker')
const triggerId = computed(() => id ?? fallbackTriggerId)
const panelId = nextOverlayId('fit-date-range-picker-panel')

const rootRef = useTemplateRef<HTMLElement>('root')
const triggerRef = useTemplateRef<HTMLButtonElement>('trigger')
const panelRef = useTemplateRef<HTMLElement>('panel')

const hovering = ref(false)
const focused = ref(false)
const today = ref(todayString())
const initialParts = parseDate(today.value) ?? { year: 2024, month: 1, day: 1 }
const viewYear = ref(initialParts.year)
const viewMonth = ref(initialParts.month)
const activeDate = ref(today.value)
const draftStart = ref<string | null>(null)
const hoverDate = ref<string | null>(null)

const { floatingStyle, actualPlacement } = useFloating({
  open,
  getAnchor: () => rootRef.value,
  getFloating: () => panelRef.value,
  placement: () => placement,
  offset: () => 4,
  teleport: () => teleport,
})

const rangeMessages = computed(() => messages.value.dateRangePicker)
const resolvedPlaceholder = computed(() => placeholder ?? rangeMessages.value.placeholder)
const resolvedDialogLabel = computed(() => rangeMessages.value.dialogLabel)
const weekdays = computed(() => rangeMessages.value.weekdays)
const separator = computed(() => rangeMessages.value.separator)
const leftMonthLabel = computed(() =>
  rangeMessages.value.monthLabel(viewYear.value, viewMonth.value),
)
const rightMonthStart = computed(() =>
  addMonths(formatDate({ year: viewYear.value, month: viewMonth.value, day: 1 }), 1),
)
const rightParts = computed(() => (rightMonthStart.value ? parseDate(rightMonthStart.value) : null))
const rightMonthLabel = computed(() =>
  rightParts.value
    ? rangeMessages.value.monthLabel(rightParts.value.year, rightParts.value.month)
    : '',
)

const selectedRange = computed<[string, string] | null>(() => normalizeDateRange(value.value))
const hasValue = computed(() => selectedRange.value !== null)
const displayText = computed(() => {
  const range = selectedRange.value
  return range ? `${range[0]} ${separator.value} ${range[1]}` : resolvedPlaceholder.value
})
const triggerAriaLabel = computed(() => (label ? `${label} ${displayText.value}` : undefined))
const hiddenValue = computed(() => {
  const range = selectedRange.value
  return range ? `${range[0]},${range[1]}` : ''
})

/** 判断日期是否禁用：非法日期、min/max 边界外或 disabledDate 返回 true。 */
function isDateDisabled(date: string): boolean {
  if (!isValidDate(date)) return true
  if (min && isValidDate(min) && compareDate(date, min) < 0) return true
  if (max && isValidDate(max) && compareDate(date, max) > 0) return true
  return disabledDate ? disabledDate(date) : false
}

interface RangeCellView extends FitCalendarCell {
  disabled: boolean
  label: string
  selected: boolean
  isStart: boolean
  isEnd: boolean
  inRange: boolean
  preview: boolean
}

const effectiveRange = computed<[string, string] | null>(() => {
  const start = draftStart.value
  if (start !== null) {
    const hover = hoverDate.value
    if (hover && compareDate(hover, start) >= 0) return [start, hover]
    return [start, start]
  }
  return selectedRange.value
})
const isPreviewing = computed(() => {
  const start = draftStart.value
  const hover = hoverDate.value
  return start !== null && hover !== null && compareDate(hover, start) >= 0
})

function buildCells(year: number, month: number): RangeCellView[] {
  const range = effectiveRange.value
  const previewing = isPreviewing.value
  return getMonthGrid(year, month).map((cell) => {
    const parts = cell.date ? parseDate(cell.date) : null
    const selected = Boolean(
      range &&
      cell.date &&
      compareDate(cell.date, range[0]) >= 0 &&
      compareDate(cell.date, range[1]) <= 0,
    )
    const isStart = Boolean(range && cell.date === range[0])
    const isEnd = Boolean(range && cell.date === range[1])
    return {
      ...cell,
      disabled: cell.date === '' ? true : isDateDisabled(cell.date),
      label: parts ? rangeMessages.value.dayLabel(parts.year, parts.month, parts.day) : '',
      selected,
      isStart,
      isEnd,
      inRange: selected && !isStart && !isEnd,
      preview: previewing && selected,
    }
  })
}

const leftCells = computed(() => buildCells(viewYear.value, viewMonth.value))
const rightCells = computed(() =>
  rightParts.value ? buildCells(rightParts.value.year, rightParts.value.month) : [],
)
function monthIndex(year: number, month: number): number {
  return year * 12 + (month - 1)
}
const activeInVisibleMonth = computed(() => {
  const parts = parseDate(activeDate.value)
  if (!parts) return false
  const activeIndex = monthIndex(parts.year, parts.month)
  const leftIndex = monthIndex(viewYear.value, viewMonth.value)
  return activeIndex === leftIndex || activeIndex === leftIndex + 1
})

function toWeeks(cells: RangeCellView[]): RangeCellView[][] {
  const rows: RangeCellView[][] = []
  for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7))
  return rows
}
const leftWeeks = computed(() => toWeeks(leftCells.value))
const rightWeeks = computed(() => toWeeks(rightCells.value))

interface PresetView {
  label: string
  range: [string, string] | null
  disabled: boolean
  active: boolean
}

const presetItems = computed<PresetView[]>(() =>
  presets.map((preset: FitDateRangePreset) => {
    const range = normalizeDateRange(preset.value)
    const presetDisabled = !range || isDateDisabled(range[0]) || isDateDisabled(range[1])
    const current = selectedRange.value
    return {
      label: preset.label,
      range,
      disabled: presetDisabled,
      active: Boolean(range && current && range[0] === current[0] && range[1] === current[1]),
    }
  }),
)

function dayClass(cell: RangeCellView): Record<string, boolean> {
  return {
    'is-outside': !cell.inMonth,
    'is-today': cell.date === today.value,
    'is-selected': cell.isStart || cell.isEnd,
    'is-range-start': cell.isStart,
    'is-range-end': cell.isEnd,
    'is-in-range': cell.inRange,
    'is-preview': cell.preview,
    'is-disabled': cell.disabled,
  }
}

const showClear = computed(
  () =>
    clearable &&
    !disabled.value &&
    !readonly.value &&
    hasValue.value &&
    (hovering.value || focused.value || open.value),
)

const rootClass = computed(() => [
  'fit-date-range-picker',
  `fit-date-range-picker--${size.value}`,
  {
    'is-disabled': disabled.value,
    'is-readonly': readonly.value,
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

// Teleport 模式浮层根绑 teleportProps 继承局部主题；定位样式与主题 CSS 变量合并
const panelAttrs = computed(() => {
  const themed = teleport ? config.teleportProps.value : undefined
  return {
    ...themed,
    style: { ...themed?.style, ...floatingStyle.value },
  }
})

function reportValidate(trigger: FitFormRuleTrigger): void {
  if (validateEvent) formItem?.validate(trigger)
}

// ---------- 焦点与校验 ----------

function isInsidePanel(node: EventTarget | null): boolean {
  return node instanceof Node && Boolean(panelRef.value?.contains(node))
}
function isInsideRoot(node: EventTarget | null): boolean {
  return node instanceof Node && Boolean(rootRef.value?.contains(node))
}
function handleTriggerFocus(event: FocusEvent): void {
  if (focused.value) return
  focused.value = true
  emit('focus', event)
}
function handleTriggerBlur(event: FocusEvent): void {
  if (isInsidePanel(event.relatedTarget) || isInsidePanel(document.activeElement)) return
  focused.value = false
  emit('blur', event)
  reportValidate('blur')
}
function handlePanelFocusout(event: FocusEvent): void {
  const next = event.relatedTarget
  if (isInsidePanel(next) || isInsideRoot(next)) return
  const active = document.activeElement
  if (isInsidePanel(active) || isInsideRoot(active)) return
  focused.value = false
  emit('blur', event)
  reportValidate('blur')
}

// ---------- 开合与焦点还原 ----------

let restoreTarget: HTMLElement | null = null
function rememberFocus(): void {
  const active = document.activeElement
  restoreTarget =
    active instanceof HTMLElement && active !== document.body ? active : triggerRef.value
}
function tryRestoreFocus(): void {
  const active = document.activeElement
  const panel = panelRef.value
  if (active === document.body || (panel && active instanceof Node && panel.contains(active))) {
    ;(restoreTarget ?? triggerRef.value)?.focus()
  }
  restoreTarget = null
}
function setOpen(next: boolean): void {
  if (open.value === next) return
  if (next && locked.value) return
  open.value = next
}
function refreshToday(): void {
  today.value = todayString()
}

// ---------- 双面板视图与活动日期 ----------

function setView(year: number, month: number): void {
  // 左面板最晚 9999-11，保证右面板始终有合法月份（9999-12）
  if (year === 9999 && month === 12) {
    viewYear.value = 9999
    viewMonth.value = 11
    return
  }
  viewYear.value = year
  viewMonth.value = month
}
function clampToBounds(date: string): string {
  if (min && isValidDate(min) && compareDate(date, min) < 0) return min
  if (max && isValidDate(max) && compareDate(date, max) > 0) return max
  return date
}
function initialViewDate(): string {
  const range = selectedRange.value
  if (range) return range[0]
  return clampToBounds(today.value)
}
function syncViewToValue(): void {
  const base = initialViewDate()
  const parts = parseDate(base)
  if (parts) setView(parts.year, parts.month)
  draftStart.value = null
  hoverDate.value = null
  const range = selectedRange.value
  if (range) {
    activeDate.value = range[0]
    return
  }
  if (isValidDate(today.value) && !isDateDisabled(today.value)) {
    activeDate.value = today.value
    return
  }
  const firstEnabled = [...leftCells.value, ...rightCells.value].find(
    (cell) => cell.inMonth && !cell.disabled,
  )
  activeDate.value = firstEnabled?.date ?? today.value
}
function ensureDateVisible(date: string): void {
  const parts = parseDate(date)
  if (!parts) return
  const activeIndex = monthIndex(parts.year, parts.month)
  const leftIndex = monthIndex(viewYear.value, viewMonth.value)
  if (activeIndex < leftIndex) {
    setView(parts.year, parts.month)
    return
  }
  if (activeIndex > leftIndex + 1) {
    const prev = addMonths(formatDate({ year: parts.year, month: parts.month, day: 1 }), -1)
    const prevParts = prev ? parseDate(prev) : null
    if (prevParts) setView(prevParts.year, prevParts.month)
  }
}
function focusDay(date: string): void {
  const panel = panelRef.value
  if (!panel) return
  const candidates = Array.from(panel.querySelectorAll<HTMLElement>(`[data-date="${date}"]`))
  const target = candidates.find((el) => !el.classList.contains('is-outside')) ?? candidates[0]
  target?.focus()
}
function setActiveDate(date: string): void {
  activeDate.value = date
  ensureDateVisible(date)
  nextTick(() => focusDay(date))
}
function moveActiveByDays(delta: number): void {
  const next = addDays(activeDate.value, delta)
  if (next) setActiveDate(next)
}
function shiftActiveMonths(delta: number): void {
  const next = addMonths(activeDate.value, delta)
  if (next) setActiveDate(next)
}
function shiftViewMonth(delta: number): void {
  if (locked.value) return
  const base = formatDate({ year: viewYear.value, month: viewMonth.value, day: 1 })
  const next = addMonths(base, delta)
  const parts = next ? parseDate(next) : null
  if (!parts) return
  setView(parts.year, parts.month)
  const activeParts = parseDate(activeDate.value)
  const activeIndex = activeParts ? monthIndex(activeParts.year, activeParts.month) : -1
  const leftIndex = monthIndex(viewYear.value, viewMonth.value)
  if (activeIndex < leftIndex || activeIndex > leftIndex + 1) {
    const day = Math.min(activeParts?.day ?? 1, daysInMonth(viewYear.value, viewMonth.value))
    activeDate.value = formatDate({ year: viewYear.value, month: viewMonth.value, day })
  }
}
function onPrevMonth(): void {
  shiftViewMonth(-1)
}
function onNextMonth(): void {
  shiftViewMonth(1)
}
function onDayFocus(date: string): void {
  if (activeDate.value !== date) activeDate.value = date
}

// ---------- 选择与清空 ----------

function commitRange(range: [string, string]): void {
  const prev = selectedRange.value
  const same = Boolean(prev && prev[0] === range[0] && prev[1] === range[1])
  if (!same) {
    const next: [string, string] = [range[0], range[1]]
    value.value = next
    emit('change', next)
    reportValidate('change')
  }
  draftStart.value = null
  hoverDate.value = null
  setOpen(false)
}
function selectDate(date: string): void {
  if (locked.value) return
  if (!isValidDate(date) || isDateDisabled(date)) return
  const start = draftStart.value
  if (start === null) {
    draftStart.value = date
    hoverDate.value = null
    activeDate.value = date
    return
  }
  if (compareDate(date, start) < 0) {
    draftStart.value = date
    hoverDate.value = null
    activeDate.value = date
    return
  }
  activeDate.value = date
  commitRange([start, date])
}
function selectPreset(preset: PresetView): void {
  if (locked.value) return
  if (preset.disabled || !preset.range) return
  commitRange(preset.range)
}
function clear(): void {
  if (locked.value) return
  if (value.value === null) {
    draftStart.value = null
    hoverDate.value = null
    return
  }
  value.value = null
  draftStart.value = null
  hoverDate.value = null
  emit('change', null)
  emit('clear')
  reportValidate('change')
  nextTick(() => triggerRef.value?.focus())
}

// ---------- 键盘 ----------

function onTriggerClick(): void {
  if (locked.value) return
  setOpen(!open.value)
}
function onTriggerKeydown(event: KeyboardEvent): void {
  if (locked.value) return
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault()
    if (!open.value) setOpen(true)
    return
  }
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    if (open.value) setOpen(false)
    else setOpen(true)
  }
}
function onGridKeydown(event: KeyboardEvent): void {
  if (locked.value) return
  switch (event.key) {
    case 'ArrowLeft':
      event.preventDefault()
      moveActiveByDays(-1)
      break
    case 'ArrowRight':
      event.preventDefault()
      moveActiveByDays(1)
      break
    case 'ArrowUp':
      event.preventDefault()
      moveActiveByDays(-7)
      break
    case 'ArrowDown':
      event.preventDefault()
      moveActiveByDays(7)
      break
    case 'Home': {
      event.preventDefault()
      const weekday = getWeekday(activeDate.value) ?? 0
      const offset = (weekday - 1 + 7) % 7
      const next = addDays(activeDate.value, -offset)
      if (next) setActiveDate(next)
      break
    }
    case 'End': {
      event.preventDefault()
      const weekday = getWeekday(activeDate.value) ?? 0
      const offset = (weekday - 1 + 7) % 7
      const next = addDays(activeDate.value, 6 - offset)
      if (next) setActiveDate(next)
      break
    }
    case 'PageUp':
      event.preventDefault()
      shiftActiveMonths(event.shiftKey ? -12 : -1)
      break
    case 'PageDown':
      event.preventDefault()
      shiftActiveMonths(event.shiftKey ? 12 : 1)
      break
    case 'Enter':
    case ' ':
      event.preventDefault()
      selectDate(activeDate.value)
      break
  }
}

// ---------- 浮层行为（ESC / 外部点击 / 焦点圈定） ----------

const trap = useFocusTrap(() => panelRef.value)
function getTabbables(): HTMLElement[] {
  const panel = panelRef.value
  if (!panel) return []
  return Array.from(
    panel.querySelectorAll<HTMLElement>(
      'button:not([tabindex="-1"]), [href], input:not([tabindex="-1"]), select:not([tabindex="-1"]), textarea:not([tabindex="-1"]), [tabindex]:not([tabindex="-1"])',
    ),
  ).filter((el) => !el.hasAttribute('disabled') && el.getAttribute('aria-hidden') !== 'true')
}
function onPanelKeydown(event: KeyboardEvent): void {
  // 日期格采用 roving tabindex（仅活动日为 0，其余 -1），共享 trap 的 button 选择器会
  // 把 -1 日期格误当末元素；此处按真实 Tab 顺序补齐首尾循环，其余按键仍交给共享 trap。
  if (event.key === 'Tab') {
    const panel = panelRef.value
    if (panel) {
      const focusable = getTabbables()
      if (focusable.length === 0) {
        event.preventDefault()
        panel.focus()
        return
      }
      const first = focusable[0]!
      const last = focusable[focusable.length - 1]!
      const active = document.activeElement
      if (!event.shiftKey && active === last) {
        event.preventDefault()
        first.focus()
        return
      }
      if (event.shiftKey && (active === first || active === panel)) {
        event.preventDefault()
        last.focus()
        return
      }
    }
  }
  trap.onKeydown(event)
}

const escape = useEscapeStack(() => {
  if (open.value) setOpen(false)
})
const outside = useOutsideClose({
  contains: (target) =>
    Boolean(rootRef.value?.contains(target)) || Boolean(panelRef.value?.contains(target)),
  onOutside: () => {
    if (open.value) setOpen(false)
  },
})

// flush: 'sync' 保证触发器点击打开时立即入栈，同一次 click 冒泡到 document 前完成接线
watch(
  open,
  (isOpen) => {
    if (isOpen) {
      refreshToday()
      syncViewToValue()
      rememberFocus()
      escape.push()
      outside.push()
      nextTick(() => {
        if (open.value) focusDay(activeDate.value)
      })
    } else {
      draftStart.value = null
      hoverDate.value = null
      escape.pop()
      outside.pop()
      tryRestoreFocus()
    }
  },
  { immediate: true, flush: 'sync' },
)

watch(
  locked,
  (isLocked) => {
    if (isLocked && open.value) setOpen(false)
  },
  { immediate: true },
)

defineExpose({
  /** 聚焦触发器。 */
  focus: () => triggerRef.value?.focus(),
  /** 失焦触发器。 */
  blur: () => triggerRef.value?.blur(),
  /** 清空值并发出 change/clear 事件（禁用/只读/已为空时忽略）。 */
  clear,
  /** 打开浮层（禁用/只读时忽略）。 */
  open: () => setOpen(true),
  /** 关闭浮层。 */
  close: () => setOpen(false),
})
</script>

<template>
  <div ref="root" :class="rootClass" @mouseenter="hovering = true" @mouseleave="hovering = false">
    <div class="fit-date-range-picker__control">
      <button
        ref="trigger"
        type="button"
        class="fit-date-range-picker__trigger"
        :id="triggerId"
        :disabled="disabled"
        :aria-disabled="disabled ? 'true' : undefined"
        aria-haspopup="dialog"
        :aria-expanded="open ? 'true' : 'false'"
        :aria-controls="panelId"
        :aria-label="triggerAriaLabel"
        :aria-required="required ? 'true' : undefined"
        :aria-invalid="status === 'error' ? 'true' : undefined"
        :aria-describedby="describedByValue"
        @click="onTriggerClick"
        @keydown="onTriggerKeydown"
        @focus="handleTriggerFocus"
        @blur="handleTriggerBlur"
      >
        <span class="fit-date-range-picker__value" :class="{ 'is-placeholder': !hasValue }">
          {{ displayText }}
        </span>
        <svg class="fit-date-range-picker__icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect x="3" y="5" width="18" height="16" rx="2" stroke="currentColor" stroke-width="2" />
          <path
            d="M3 10h18M8 3v4M16 3v4"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
          />
        </svg>
      </button>
      <button
        v-if="showClear"
        type="button"
        class="fit-date-range-picker__clear"
        tabindex="-1"
        :aria-label="rangeMessages.clear"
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
    </div>
    <input v-if="name" type="hidden" :name="name" :value="hiddenValue" />
    <Teleport to="body" :disabled="!teleport">
      <div
        ref="panel"
        v-show="open"
        :id="panelId"
        class="fit-date-range-picker__panel"
        :class="{ 'is-inline': !teleport }"
        :data-placement="actualPlacement"
        role="dialog"
        :aria-label="resolvedDialogLabel"
        tabindex="-1"
        v-bind="panelAttrs"
        @keydown="onPanelKeydown"
        @focusout="handlePanelFocusout"
        @mousedown.prevent
        @mouseleave="hoverDate = null"
      >
        <div class="fit-date-range-picker__body">
          <div class="fit-date-range-picker__panels">
            <div class="fit-date-range-picker__calendar" data-panel="left">
              <div class="fit-date-range-picker__header">
                <button
                  type="button"
                  class="fit-date-range-picker__nav"
                  :aria-label="rangeMessages.prevMonth"
                  @click="onPrevMonth"
                >
                  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path
                      d="M15 6l-6 6 6 6"
                      stroke="currentColor"
                      stroke-width="2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    />
                  </svg>
                </button>
                <span class="fit-date-range-picker__month" aria-live="polite">
                  {{ leftMonthLabel }}
                </span>
                <span class="fit-date-range-picker__nav-spacer" aria-hidden="true"></span>
              </div>
              <table
                class="fit-date-range-picker__grid"
                role="grid"
                :aria-label="leftMonthLabel"
                @keydown="onGridKeydown"
                @mouseleave="hoverDate = null"
              >
                <thead>
                  <tr>
                    <th
                      v-for="(weekday, wi) in weekdays"
                      :key="wi"
                      scope="col"
                      class="fit-date-range-picker__weekday"
                    >
                      {{ weekday }}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="(week, rowIndex) in leftWeeks" :key="rowIndex">
                    <td
                      v-for="(cell, cellIndex) in week"
                      :key="`${rowIndex}-${cellIndex}`"
                      class="fit-date-range-picker__cell"
                      :aria-selected="cell.selected ? 'true' : 'false'"
                    >
                      <button
                        v-if="cell.date"
                        type="button"
                        class="fit-date-range-picker__day"
                        :class="dayClass(cell)"
                        :data-date="cell.date"
                        :tabindex="
                          cell.date === activeDate && (cell.inMonth || !activeInVisibleMonth)
                            ? 0
                            : -1
                        "
                        :aria-label="cell.label"
                        :aria-disabled="cell.disabled ? 'true' : undefined"
                        :aria-current="cell.date === today ? 'date' : undefined"
                        @click="selectDate(cell.date)"
                        @focus="onDayFocus(cell.date)"
                        @mouseenter="hoverDate = cell.date"
                      >
                        {{ cell.day }}
                      </button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div class="fit-date-range-picker__calendar" data-panel="right">
              <div class="fit-date-range-picker__header">
                <span class="fit-date-range-picker__nav-spacer" aria-hidden="true"></span>
                <span class="fit-date-range-picker__month" aria-live="polite">
                  {{ rightMonthLabel }}
                </span>
                <button
                  type="button"
                  class="fit-date-range-picker__nav"
                  :aria-label="rangeMessages.nextMonth"
                  @click="onNextMonth"
                >
                  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path
                      d="M9 6l6 6-6 6"
                      stroke="currentColor"
                      stroke-width="2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    />
                  </svg>
                </button>
              </div>
              <table
                class="fit-date-range-picker__grid"
                role="grid"
                :aria-label="rightMonthLabel"
                @keydown="onGridKeydown"
                @mouseleave="hoverDate = null"
              >
                <thead>
                  <tr>
                    <th
                      v-for="(weekday, wi) in weekdays"
                      :key="wi"
                      scope="col"
                      class="fit-date-range-picker__weekday"
                    >
                      {{ weekday }}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="(week, rowIndex) in rightWeeks" :key="rowIndex">
                    <td
                      v-for="(cell, cellIndex) in week"
                      :key="`${rowIndex}-${cellIndex}`"
                      class="fit-date-range-picker__cell"
                      :aria-selected="cell.selected ? 'true' : 'false'"
                    >
                      <button
                        v-if="cell.date"
                        type="button"
                        class="fit-date-range-picker__day"
                        :class="dayClass(cell)"
                        :data-date="cell.date"
                        :tabindex="
                          cell.date === activeDate && (cell.inMonth || !activeInVisibleMonth)
                            ? 0
                            : -1
                        "
                        :aria-label="cell.label"
                        :aria-disabled="cell.disabled ? 'true' : undefined"
                        :aria-current="cell.date === today ? 'date' : undefined"
                        @click="selectDate(cell.date)"
                        @focus="onDayFocus(cell.date)"
                        @mouseenter="hoverDate = cell.date"
                      >
                        {{ cell.day }}
                      </button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
          <div v-if="presetItems.length > 0" class="fit-date-range-picker__presets">
            <button
              v-for="(preset, presetIndex) in presetItems"
              :key="`${presetIndex}-${preset.label}`"
              type="button"
              class="fit-date-range-picker__preset"
              :class="{
                'is-disabled': preset.disabled,
                'is-active': preset.active,
              }"
              :aria-disabled="preset.disabled ? 'true' : undefined"
              @click="selectPreset(preset)"
            >
              {{ preset.label }}
            </button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>
