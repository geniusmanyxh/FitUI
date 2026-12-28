/**
 * FitGrid / FitGridItem — 响应式栅格布局。
 * 列数、跨列与偏移支持断点响应式对象；间距支持预设与数值。
 */
import './style/index.css'

export { default as FitGrid } from './grid.vue'
export { default as FitGridItem } from './grid-item.vue'
export type {
  FitGridBreakpoint,
  FitGridCols,
  FitGridGap,
  FitGridItemProps,
  FitGridOffset,
  FitGridProps,
  FitGridResponsive,
  FitGridResponsiveKey,
  FitGridSpan,
} from './types'
