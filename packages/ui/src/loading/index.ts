/**
 * FitLoading — 加载指示（FLoading 迁移，双形态：组件 + vLoading Vapor 函数指令）。
 * fullscreen 经冻结 overlay 模块分配层级与滚动锁。
 */
import './style/index.css'

export { default as FitLoading } from './loading.vue'
export { vLoading } from './directive'
export type { FitLoadingProps, FitLoadingType, FitLoadingSize } from './types'
