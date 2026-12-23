/** FitDivider props。 */
export interface FitDividerProps {
  /** 方向，默认 horizontal。 */
  direction?: 'horizontal' | 'vertical'
  /** 线型，默认 solid。 */
  lineStyle?: 'solid' | 'dashed' | 'dotted'
  /** 文字位置（仅水平带文字时生效），默认 center。 */
  contentPosition?: 'left' | 'center' | 'right'
}
