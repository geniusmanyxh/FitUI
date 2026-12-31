<script setup lang="ts" vapor>
import { computed, hasInjectionContext, inject, nextTick, ref, useTemplateRef, watch } from 'vue'
import { useConfig } from '@fit-internal/composables'
import type { FitSize } from '@fit-internal/theme'
import { nextOverlayId, useEscapeStack, useFocusTrap } from '../dialog/use-overlay'
import { FORM_ITEM_CONTEXT_KEY } from '../form/context'
import type { FitFormRuleTrigger } from '../form/types'
import { useLocale } from '../locale'
import { useOutsideClose } from '../popover/use-outside-close'
import {
  alignTimeToStep,
  compareTime,
  formatLocalTime,
  formatTime,
  getTimeOptions,
  isValidTime,
  normalizeTimeStep,
  normalizeTimeValue,
  parseTime,
  secondsToTime,
  timeToSeconds,
  type FitTimeParts,
} from '../time'
import { useFloating } from '../tooltip/use-floating'
import type { FitTimePickerProps, FitTimeValue } from './types'

type TimeUnit = 'hour' | 'minute' | 'second'

const TIME_UNITS: TimeUnit[] = ['hour', 'minute', 'second']

interface TimeOptionView {
  value: number
  label: string
  selected: boolean
  disabled: boolean
  active: boolean
}

interface TimeCandidate {
  time: string
  disabled: boolean
}

// boolean prop 显式 default: undefined，绕过 Boolean casting（缺省铸 false 会吞掉上下文回退）
const {
  placeholder = undefined,
  disabled: disabledProp = undefined,
  readonly: readonlyProp = undefined,
  clearable = false,
  size: sizeProp = undefined,
  status: statusProp = undefined,
  step = 1,
  min = undefined,
  max = undefined,
  disabledTime = undefined,
  placement = 'bottom-start',
  teleport = true,
  name = undefined,
  id = undefined,
  label = undefined,
  required = false,
  describedBy = undefined,
  validateEvent = true,
} = defineProps<FitTimePickerProps>()
const value = defineModel<FitTimeValue>('modelValue', { default: null })
const open = defineModel<boolean>('open', { default: false })
const emit = defineEmits<{
  change: [value: FitTimeValue]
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
const fallbackTriggerId = nextOverlayId('fit-time-picker')
const triggerId = computed(() => id ?? fallbackTriggerId)
const panelId = nextOverlayId('fit-time-picker-panel')

const rootRef = useTemplateRef<HTMLElement>('root')
const triggerRef = useTemplateRef<HTMLButtonElement>('trigger')
const panelRef = useTemplateRef<HTMLElement>('panel')

const hovering = ref(false)
const focused = ref(false)
const nowTime = ref(formatLocalTime(new Date()))

// 本地当前值：Vapor defineModel 赋值后同步读回旧 prop，用本地变量承载下一值保证连续选择一致
const currentValue = ref<FitTimeValue>(value.value)
watch(
  value,
  (next) => {
    currentValue.value = next
  },
  { flush: 'sync' },
)

const { floatingStyle, actualPlacement } = useFloating({
  open,
  getAnchor: () => rootRef.value,
  getFloating: () => panelRef.value,
  placement: () => placement,
  offset: () => 4,
  teleport: () => teleport,
})

const timeMessages = computed(() => messages.value.timePicker)
const resolvedPlaceholder = computed(() => placeholder ?? timeMessages.value.placeholder)
const resolvedDialogLabel = computed(() => timeMessages.value.dialogLabel)

// ---------- 步长、边界与归一化 ----------

const normalizedStep = computed(() => normalizeTimeStep(step))
const timeOptions = computed(() => getTimeOptions(normalizedStep.value))

const lowerBound = computed<string | null>(() => {
  if (!min || !isValidTime(min)) return '00:00:00'
  return alignTimeToStep(min, normalizedStep.value, 'ceil')
})
const upperBound = computed<string | null>(() => {
  if (!max || !isValidTime(max)) return alignTimeToStep('23:59:59', normalizedStep.value, 'floor')
  return alignTimeToStep(max, normalizedStep.value, 'floor')
})
const rangeEmpty = computed(() => {
  const lower = lowerBound.value
  const upper = upperBound.value
  if (!lower || !upper) return true
  return compareTime(lower, upper) > 0
})

const selectedTime = computed<string | null>(() =>
  normalizeTimeValue(currentValue.value, {
    step: normalizedStep.value,
    min,
    max,
  }),
)
const hasValue = computed(() => selectedTime.value !== null)
const displayText = computed(() => selectedTime.value ?? resolvedPlaceholder.value)
const triggerAriaLabel = computed(() => (label ? `${label} ${displayText.value}` : undefined))

function findEnabledTime(start: string): string {
  const lower = lowerBound.value
  const upper = upperBound.value
  if (!lower || !upper || rangeEmpty.value) return '00:00:00'
  const lowerSec = timeToSeconds(lower)
  const upperSec = timeToSeconds(upper)
  const startSec = timeToSeconds(start)
  if (lowerSec === null || upperSec === null || startSec === null) return lower
  const clamped = Math.min(Math.max(startSec, lowerSec), upperSec)
  const stepSec = normalizedStep.value
  for (let seconds = clamped; seconds <= upperSec; seconds += stepSec) {
    const time = secondsToTime(seconds)
    if (time && (!disabledTime || !disabledTime(time))) return time
  }
  for (let seconds = clamped - stepSec; seconds >= lowerSec; seconds -= stepSec) {
    const time = secondsToTime(seconds)
    if (time && (!disabledTime || !disabledTime(time))) return time
  }
  return secondsToTime(clamped) ?? lower
}

const baseTime = computed<string>(() => {
  if (rangeEmpty.value) return '00:00:00'
  const lower = lowerBound.value
  const upper = upperBound.value
  if (!lower || !upper) return '00:00:00'
  const aligned = alignTimeToStep(nowTime.value, normalizedStep.value, 'floor') ?? lower
  return findEnabledTime(aligned)
})

const workingTime = computed(() => selectedTime.value ?? baseTime.value)

const activeHour = ref(0)
const activeMinute = ref(0)
const activeSecond = ref(0)

function syncActiveToWorking(): void {
  const parts = parseTime(workingTime.value) ?? { hour: 0, minute: 0, second: 0 }
  activeHour.value = parts.hour
  activeMinute.value = parts.minute
  activeSecond.value = parts.second
}

watch(workingTime, () => {
  if (!open.value) return
  syncActiveToWorking()
  nextTick(scrollActiveIntoView)
})

function optionsFor(unit: TimeUnit): number[] {
  if (unit === 'hour') return timeOptions.value.hours
  if (unit === 'minute') return timeOptions.value.minutes
  return timeOptions.value.seconds
}

function activeValue(unit: TimeUnit): number {
  if (unit === 'hour') return activeHour.value
  if (unit === 'minute') return activeMinute.value
  return activeSecond.value
}

function setActive(unit: TimeUnit, part: number): void {
  if (unit === 'hour') activeHour.value = part
  else if (unit === 'minute') activeMinute.value = part
  else activeSecond.value = part
}

/**
 * 计算某列选项的候选时间：替换当前工作时间的对应分量，再钳制到有效步长区间。
 * 若钳制改变了所选分量（如 08 时整体早于 min），或候选时间被 disabledTime 禁用，则禁用该项。
 */
function candidateFor(unit: TimeUnit, part: number): TimeCandidate {
  const base = parseTime(workingTime.value) ?? { hour: 0, minute: 0, second: 0 }
  const rawParts: FitTimeParts = {
    hour: unit === 'hour' ? part : base.hour,
    minute: unit === 'minute' ? part : base.minute,
    second: unit === 'second' ? part : base.second,
  }
  const raw = formatTime(rawParts)
  if (rangeEmpty.value) return { time: raw, disabled: true }
  const lower = lowerBound.value
  const upper = upperBound.value
  if (!lower || !upper) return { time: raw, disabled: true }
  let clamped = raw
  if (compareTime(clamped, lower) < 0) clamped = lower
  if (compareTime(clamped, upper) > 0) clamped = upper
  const clampedParts = parseTime(clamped)
  if (!clampedParts) return { time: raw, disabled: true }
  const matches =
    unit === 'hour'
      ? clampedParts.hour === rawParts.hour
      : unit === 'minute'
        ? clampedParts.minute === rawParts.minute
        : clampedParts.second === rawParts.second
  const disabled = !matches || (disabledTime ? disabledTime(clamped) : false)
  return { time: clamped, disabled }
}

function pad2(part: number): string {
  return String(part).padStart(2, '0')
}

function buildOptionViews(unit: TimeUnit, values: number[], active: number): TimeOptionView[] {
  const selectedParts = selectedTime.value ? parseTime(selectedTime.value) : null
  return values.map((part) => ({
    value: part,
    label: pad2(part),
    selected: selectedParts
      ? unit === 'hour'
        ? selectedParts.hour === part
        : unit === 'minute'
          ? selectedParts.minute === part
          : selectedParts.second === part
      : false,
    disabled: candidateFor(unit, part).disabled,
    active: active === part,
  }))
}

const hourOptions = computed(() =>
  buildOptionViews('hour', timeOptions.value.hours, activeHour.value),
)
const minuteOptions = computed(() =>
  buildOptionViews('minute', timeOptions.value.minutes, activeMinute.value),
)
const secondOptions = computed(() =>
  buildOptionViews('second', timeOptions.value.seconds, activeSecond.value),
)

const showClear = computed(
  () =>
    clearable &&
    !disabled.value &&
    !readonly.value &&
    hasValue.value &&
    (hovering.value || focused.value || open.value),
)

const rootClass = computed(() => [
  'fit-time-picker',
  `fit-time-picker--${size.value}`,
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
function refreshNow(): void {
  nowTime.value = formatLocalTime(new Date())
}

// ---------- 选项焦点、滚动与选择 ----------

function ensureOptionVisible(el: HTMLElement): void {
  const column = el.parentElement
  if (!column) return
  const top = el.offsetTop
  const bottom = top + el.offsetHeight
  if (top < column.scrollTop) column.scrollTop = top
  else if (bottom > column.scrollTop + column.clientHeight) {
    column.scrollTop = bottom - column.clientHeight
  }
}

function focusOption(unit: TimeUnit, part: number): void {
  const panel = panelRef.value
  if (!panel) return
  const el = panel.querySelector<HTMLElement>(
    `.fit-time-picker__option[data-unit="${unit}"][data-value="${part}"]`,
  )
  if (!el) return
  el.focus()
  ensureOptionVisible(el)
}

function scrollActiveIntoView(): void {
  const panel = panelRef.value
  if (!panel) return
  for (const unit of TIME_UNITS) {
    const part = activeValue(unit)
    const el = panel.querySelector<HTMLElement>(
      `.fit-time-picker__option[data-unit="${unit}"][data-value="${part}"]`,
    )
    if (el) ensureOptionVisible(el)
  }
}

function onOptionFocus(unit: TimeUnit, part: number): void {
  setActive(unit, part)
}

function commitTime(next: string): void {
  currentValue.value = next
  value.value = next
  emit('change', next)
  reportValidate('change')
}

function selectOption(unit: TimeUnit, part: number): void {
  if (locked.value) return
  const candidate = candidateFor(unit, part)
  if (candidate.disabled) return
  setActive(unit, part)
  if (selectedTime.value !== candidate.time) commitTime(candidate.time)
}

function onOptionClick(unit: TimeUnit, part: number): void {
  if (locked.value) return
  selectOption(unit, part)
  nextTick(() => {
    if (open.value) focusOption(unit, part)
  })
}

function clear(): void {
  if (locked.value) return
  if (currentValue.value === null) return
  currentValue.value = null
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

function moveActive(unit: TimeUnit, delta: number): void {
  const options = optionsFor(unit)
  const count = options.length
  if (count === 0) return
  const currentIndex = options.indexOf(activeValue(unit))
  for (let i = 1; i <= count; i += 1) {
    const index = (((currentIndex + delta * i) % count) + count) % count
    const part = options[index]!
    if (!candidateFor(unit, part).disabled) {
      setActive(unit, part)
      focusOption(unit, part)
      return
    }
  }
}

function edgeActive(unit: TimeUnit, edge: 'first' | 'last'): void {
  const enabled = optionsFor(unit).filter((part) => !candidateFor(unit, part).disabled)
  if (enabled.length === 0) return
  const target = edge === 'first' ? enabled[0]! : enabled[enabled.length - 1]!
  setActive(unit, target)
  focusOption(unit, target)
}

function moveColumn(unit: TimeUnit, delta: number): void {
  const index = TIME_UNITS.indexOf(unit)
  const nextIndex = index + delta
  if (nextIndex < 0 || nextIndex >= TIME_UNITS.length) return
  const nextUnit = TIME_UNITS[nextIndex]!
  focusOption(nextUnit, activeValue(nextUnit))
}

function onColumnKeydown(event: KeyboardEvent, unit: TimeUnit): void {
  if (locked.value) return
  switch (event.key) {
    case 'ArrowUp':
      event.preventDefault()
      moveActive(unit, -1)
      break
    case 'ArrowDown':
      event.preventDefault()
      moveActive(unit, 1)
      break
    case 'Home':
      event.preventDefault()
      edgeActive(unit, 'first')
      break
    case 'End':
      event.preventDefault()
      edgeActive(unit, 'last')
      break
    case 'ArrowLeft':
      event.preventDefault()
      moveColumn(unit, -1)
      break
    case 'ArrowRight':
      event.preventDefault()
      moveColumn(unit, 1)
      break
    case 'Enter':
    case ' ':
      event.preventDefault()
      selectOption(unit, activeValue(unit))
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
  // 选项采用 roving tabindex（每列仅活动项为 0，其余 -1），共享 trap 的 button 选择器会
  // 把 -1 选项误当末元素；此处按真实 Tab 顺序补齐首尾循环，其余按键仍交给共享 trap。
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
      refreshNow()
      syncActiveToWorking()
      rememberFocus()
      escape.push()
      outside.push()
      nextTick(() => {
        if (!open.value) return
        focusOption('hour', activeHour.value)
        scrollActiveIntoView()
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
    <div class="fit-time-picker__control">
      <button
        ref="trigger"
        type="button"
        class="fit-time-picker__trigger"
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
        <span class="fit-time-picker__value" :class="{ 'is-placeholder': !hasValue }">
          {{ displayText }}
        </span>
        <svg class="fit-time-picker__icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="2" />
          <path
            d="M12 7v5l3 2"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </button>
      <button
        v-if="showClear"
        type="button"
        class="fit-time-picker__clear"
        tabindex="-1"
        :aria-label="timeMessages.clear"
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
    <input v-if="name" type="hidden" :name="name" :value="selectedTime ?? ''" />
    <Teleport to="body" :disabled="!teleport">
      <div
        ref="panel"
        v-show="open"
        :id="panelId"
        class="fit-time-picker__panel"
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
        <!-- 列容器可滚动：Firefox 默认纳入 Tab 序列，tabindex="-1" 保留可编程聚焦但移出顺序导航 -->
        <div class="fit-time-picker__columns">
          <div class="fit-time-picker__column">
            <span class="fit-time-picker__column-label" aria-hidden="true">
              {{ timeMessages.hourLabel }}
            </span>
            <div
              class="fit-time-picker__list"
              data-unit="hour"
              role="listbox"
              tabindex="-1"
              :aria-label="timeMessages.hourLabel"
              @keydown="onColumnKeydown($event, 'hour')"
            >
              <button
                v-for="option in hourOptions"
                :key="option.value"
                type="button"
                class="fit-time-picker__option"
                :class="{ 'is-selected': option.selected, 'is-disabled': option.disabled }"
                role="option"
                data-unit="hour"
                :data-value="option.value"
                :aria-selected="option.selected ? 'true' : 'false'"
                :aria-disabled="option.disabled ? 'true' : undefined"
                :tabindex="option.active ? 0 : -1"
                @click="onOptionClick('hour', option.value)"
                @focus="onOptionFocus('hour', option.value)"
              >
                {{ option.label }}
              </button>
            </div>
          </div>
          <div class="fit-time-picker__column">
            <span class="fit-time-picker__column-label" aria-hidden="true">
              {{ timeMessages.minuteLabel }}
            </span>
            <div
              class="fit-time-picker__list"
              data-unit="minute"
              role="listbox"
              tabindex="-1"
              :aria-label="timeMessages.minuteLabel"
              @keydown="onColumnKeydown($event, 'minute')"
            >
              <button
                v-for="option in minuteOptions"
                :key="option.value"
                type="button"
                class="fit-time-picker__option"
                :class="{ 'is-selected': option.selected, 'is-disabled': option.disabled }"
                role="option"
                data-unit="minute"
                :data-value="option.value"
                :aria-selected="option.selected ? 'true' : 'false'"
                :aria-disabled="option.disabled ? 'true' : undefined"
                :tabindex="option.active ? 0 : -1"
                @click="onOptionClick('minute', option.value)"
                @focus="onOptionFocus('minute', option.value)"
              >
                {{ option.label }}
              </button>
            </div>
          </div>
          <div class="fit-time-picker__column">
            <span class="fit-time-picker__column-label" aria-hidden="true">
              {{ timeMessages.secondLabel }}
            </span>
            <div
              class="fit-time-picker__list"
              data-unit="second"
              role="listbox"
              tabindex="-1"
              :aria-label="timeMessages.secondLabel"
              @keydown="onColumnKeydown($event, 'second')"
            >
              <button
                v-for="option in secondOptions"
                :key="option.value"
                type="button"
                class="fit-time-picker__option"
                :class="{ 'is-selected': option.selected, 'is-disabled': option.disabled }"
                role="option"
                data-unit="second"
                :data-value="option.value"
                :aria-selected="option.selected ? 'true' : 'false'"
                :aria-disabled="option.disabled ? 'true' : undefined"
                :tabindex="option.active ? 0 : -1"
                @click="onOptionClick('second', option.value)"
                @focus="onOptionFocus('second', option.value)"
              >
                {{ option.label }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>
