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
import type { FitDatePickerProps, FitDatePreset, FitDateValue } from './types'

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
} = defineProps<FitDatePickerProps>()
const value = defineModel<FitDateValue>('modelValue', { default: null })
const open = defineModel<boolean>('open', { default: false })
const emit = defineEmits<{
  change: [value: FitDateValue]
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
const fallbackTriggerId = nextOverlayId('fit-date-picker')
const triggerId = computed(() => id ?? fallbackTriggerId)
const panelId = nextOverlayId('fit-date-picker-panel')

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

const { floatingStyle, actualPlacement } = useFloating({
  open,
  getAnchor: () => rootRef.value,
  getFloating: () => panelRef.value,
  placement: () => placement,
  offset: () => 4,
  teleport: () => teleport,
})

const resolvedPlaceholder = computed(() => placeholder ?? messages.value.datePicker.placeholder)
const resolvedDialogLabel = computed(() => messages.value.datePicker.dialogLabel)
const weekdays = computed(() => messages.value.datePicker.weekdays)
const monthLabel = computed(() =>
  messages.value.datePicker.monthLabel(viewYear.value, viewMonth.value),
)

const selectedDate = computed<string | null>(() => {
  const current = value.value
  return typeof current === 'string' && isValidDate(current) ? current : null
})
const hasValue = computed(() => selectedDate.value !== null)
const displayText = computed(() => selectedDate.value ?? resolvedPlaceholder.value)
const triggerAriaLabel = computed(() => (label ? `${label} ${displayText.value}` : undefined))

/** 判断日期是否禁用：非法日期、min/max 边界外或 disabledDate 返回 true。 */
function isDateDisabled(date: string): boolean {
  if (!isValidDate(date)) return true
  if (min && isValidDate(min) && compareDate(date, min) < 0) return true
  if (max && isValidDate(max) && compareDate(date, max) > 0) return true
  return disabledDate ? disabledDate(date) : false
}

interface CalendarCellView extends FitCalendarCell {
  disabled: boolean
  label: string
}

const gridCells = computed<CalendarCellView[]>(() =>
  getMonthGrid(viewYear.value, viewMonth.value).map((cell) => {
    const parts = cell.date ? parseDate(cell.date) : null
    return {
      ...cell,
      disabled: cell.date === '' ? true : isDateDisabled(cell.date),
      label: parts ? messages.value.datePicker.dayLabel(parts.year, parts.month, parts.day) : '',
    }
  }),
)
const weeks = computed<CalendarCellView[][]>(() => {
  const rows: CalendarCellView[][] = []
  const cells = gridCells.value
  for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7))
  return rows
})
const presetItems = computed(() =>
  presets.map((preset) => ({
    ...preset,
    disabled: !isValidDate(preset.value) || isDateDisabled(preset.value),
  })),
)

function dayClass(cell: CalendarCellView): Record<string, boolean> {
  return {
    'is-outside': !cell.inMonth,
    'is-today': cell.date === today.value,
    'is-selected': cell.date === selectedDate.value,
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
  'fit-date-picker',
  `fit-date-picker--${size.value}`,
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

// ---------- 视图与活动日期 ----------

function initialViewDate(): string {
  const selected = selectedDate.value
  if (selected) return selected
  const todayValue = today.value
  if (min && isValidDate(min) && compareDate(todayValue, min) < 0) return min
  if (max && isValidDate(max) && compareDate(todayValue, max) > 0) return max
  return todayValue
}
function syncViewToValue(): void {
  const base = initialViewDate()
  const parts = parseDate(base)
  if (parts) {
    viewYear.value = parts.year
    viewMonth.value = parts.month
  }
  const selected = selectedDate.value
  if (selected) {
    activeDate.value = selected
    return
  }
  if (isValidDate(today.value) && !isDateDisabled(today.value)) {
    activeDate.value = today.value
    return
  }
  const firstEnabled = gridCells.value.find((cell) => cell.inMonth && !cell.disabled)
  activeDate.value = firstEnabled?.date ?? today.value
}
function focusDay(date: string): void {
  const panel = panelRef.value
  if (!panel) return
  panel.querySelector<HTMLElement>(`[data-date="${date}"]`)?.focus()
}
function setActiveDate(date: string): void {
  activeDate.value = date
  const parts = parseDate(date)
  if (parts && (parts.year !== viewYear.value || parts.month !== viewMonth.value)) {
    viewYear.value = parts.year
    viewMonth.value = parts.month
  }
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
  viewYear.value = parts.year
  viewMonth.value = parts.month
  const activeParts = parseDate(activeDate.value)
  const day = Math.min(activeParts?.day ?? 1, daysInMonth(parts.year, parts.month))
  activeDate.value = formatDate({ year: parts.year, month: parts.month, day })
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

function selectDate(date: string): void {
  if (locked.value) return
  if (!isValidDate(date) || isDateDisabled(date)) return
  if (value.value !== date) {
    value.value = date
    emit('change', date)
    reportValidate('change')
  }
  setOpen(false)
}
function selectPreset(preset: FitDatePreset): void {
  if (locked.value) return
  if (!isValidDate(preset.value) || isDateDisabled(preset.value)) return
  selectDate(preset.value)
}
function clear(): void {
  if (locked.value) return
  if (value.value === null) return
  value.value = null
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
    <div class="fit-date-picker__control">
      <button
        ref="trigger"
        type="button"
        class="fit-date-picker__trigger"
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
        <span class="fit-date-picker__value" :class="{ 'is-placeholder': !hasValue }">
          {{ displayText }}
        </span>
        <svg class="fit-date-picker__icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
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
        class="fit-date-picker__clear"
        tabindex="-1"
        :aria-label="messages.datePicker.clear"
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
    <input v-if="name" type="hidden" :name="name" :value="value ?? ''" />
    <Teleport to="body" :disabled="!teleport">
      <div
        ref="panel"
        v-show="open"
        :id="panelId"
        class="fit-date-picker__panel"
        :class="{ 'is-inline': !teleport }"
        :data-placement="actualPlacement"
        role="dialog"
        :aria-label="resolvedDialogLabel"
        tabindex="-1"
        v-bind="panelAttrs"
        @keydown="onPanelKeydown"
        @focusout="handlePanelFocusout"
        @mousedown.prevent
      >
        <div class="fit-date-picker__body">
          <div class="fit-date-picker__calendar">
            <div class="fit-date-picker__header">
              <button
                type="button"
                class="fit-date-picker__nav"
                :aria-label="messages.datePicker.prevMonth"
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
              <span class="fit-date-picker__month" aria-live="polite">{{ monthLabel }}</span>
              <button
                type="button"
                class="fit-date-picker__nav"
                :aria-label="messages.datePicker.nextMonth"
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
              class="fit-date-picker__grid"
              role="grid"
              :aria-label="monthLabel"
              @keydown="onGridKeydown"
            >
              <thead>
                <tr>
                  <th
                    v-for="(weekday, wi) in weekdays"
                    :key="wi"
                    scope="col"
                    class="fit-date-picker__weekday"
                  >
                    {{ weekday }}
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(week, rowIndex) in weeks" :key="rowIndex">
                  <td
                    v-for="(cell, cellIndex) in week"
                    :key="`${rowIndex}-${cellIndex}`"
                    class="fit-date-picker__cell"
                    :aria-selected="cell.date === selectedDate ? 'true' : 'false'"
                  >
                    <button
                      v-if="cell.date"
                      type="button"
                      class="fit-date-picker__day"
                      :class="dayClass(cell)"
                      :data-date="cell.date"
                      :tabindex="cell.date === activeDate ? 0 : -1"
                      :aria-label="cell.label"
                      :aria-disabled="cell.disabled ? 'true' : undefined"
                      :aria-current="cell.date === today ? 'date' : undefined"
                      @click="selectDate(cell.date)"
                      @focus="onDayFocus(cell.date)"
                    >
                      {{ cell.day }}
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <div v-if="presetItems.length > 0" class="fit-date-picker__presets">
            <button
              v-for="(preset, presetIndex) in presetItems"
              :key="`${presetIndex}-${preset.label}`"
              type="button"
              class="fit-date-picker__preset"
              :class="{
                'is-disabled': preset.disabled,
                'is-active': preset.value === selectedDate,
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
