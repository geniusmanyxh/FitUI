/**
 * FitDateRangePicker — 日期区间选择器。
 * 受控 v-model（[start, end] 本地日期值）、双面板联动、快捷范围、禁用日期与 min/max 边界、清空；
 * 完整日历键盘模式与表单集成，浮层经 nextZIndex + teleportProps + position.ts。
 */
import './style/index.css'

export { default as FitDateRangePicker } from './date-range-picker.vue'
export type { FitDateRangePreset, FitDateRangePickerProps, FitDateRangeValue } from './types'
