import type { FitSize } from '@fit-internal/theme'

/** FitGrid 响应式断点：sm 640px / md 768px / lg 1024px / xl 1280px（移动优先）。 */
export type FitGridBreakpoint = 'sm' | 'md' | 'lg' | 'xl'

/** FitGrid 响应式对象键：base 为默认值，其余为断点覆盖。 */
export type FitGridResponsiveKey = 'base' | FitGridBreakpoint

/** FitGrid 响应式属性：直接传值或按断点提供覆盖值。 */
export type FitGridResponsive<T> = T | Partial<Record<FitGridResponsiveKey, T>>

/** FitGrid 间距：预设 sm/md/lg（8/12/16px）或自定义像素数。 */
export type FitGridGap = FitSize | number

/** FitGrid 列数：1–24 的整数或响应式映射。 */
export type FitGridCols = FitGridResponsive<number>

/** FitGridItem 跨列数：1–24 的整数或响应式映射。 */
export type FitGridSpan = FitGridResponsive<number>

/** FitGridItem 偏移列数：0–23 的整数或响应式映射。 */
export type FitGridOffset = FitGridResponsive<number>

/** FitGrid 属性。 */
export interface FitGridProps {
  /** 列数（1–24，默认 12；四舍五入取整，非有限值或非法值回退 12）；支持响应式断点对象 `{ base, sm, md, lg, xl }`。 */
  cols?: FitGridCols
  /** 行列间距：预设 sm/md/lg（8/12/16px）或像素数（负数按 0 处理，非法值回退 'md'），默认 'md'。 */
  gap?: FitGridGap
  /** 行间距；缺省或非法时继承 gap（预设或像素数，负数按 0 处理）。 */
  rowGap?: FitGridGap
  /** 列间距；缺省或非法时继承 gap（预设或像素数，负数按 0 处理）。 */
  columnGap?: FitGridGap
}

/** FitGridItem 属性。 */
export interface FitGridItemProps {
  /** 跨列数（1–24，默认 1；四舍五入取整，非有限值或非法值回退 1）；支持响应式断点对象 `{ base, sm, md, lg, xl }`。 */
  span?: FitGridSpan
  /** 左侧偏移列数（0–23，默认 0；四舍五入取整，非有限值或非法值回退 0）；支持响应式断点对象 `{ base, sm, md, lg, xl }`。 */
  offset?: FitGridOffset
}
