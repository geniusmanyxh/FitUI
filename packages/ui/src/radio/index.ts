/**
 * FitRadio / FitRadioGroup — 单选框与单选框组。
 * 原生 radio 语义；组内自动唯一 name 实现方向键互斥与 roving tabindex。
 */
import './style/index.css'

export { default as FitRadio } from './radio.vue'
export { default as FitRadioGroup } from './radio-group.vue'
export type { FitRadioProps, FitRadioGroupProps, FitRadioValue } from './types'
