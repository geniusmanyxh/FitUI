/**
 * FitTimePicker — 时间选择器。
 * 受控 v-model（HH:mm:ss 本地时间值）、时分秒三列、步长、min/max 与 disabledTime 限制、清空；
 * 完整键盘操作与表单集成，浮层经 nextZIndex + teleportProps + position.ts。
 */
import './style/index.css'

export { default as FitTimePicker } from './time-picker.vue'
export type { FitTimePickerProps, FitTimeValue } from './types'
