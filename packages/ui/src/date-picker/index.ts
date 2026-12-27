/**
 * FitDatePicker — 日期选择器。
 * 受控 v-model（YYYY-MM-DD 本地日期值）、禁用日期与 min/max 边界、快捷选择、清空；
 * 完整日历键盘模式与表单集成，浮层经 nextZIndex + teleportProps + position.ts。
 */
import './style/index.css'

export { default as FitDatePicker } from './date-picker.vue'
export type { FitDatePreset, FitDatePickerProps, FitDateValue } from './types'
