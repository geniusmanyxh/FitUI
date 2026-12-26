/** FitCard 属性。 */
export interface FitCardProps {
  /** 卡片标题（可被 header 插槽覆盖）。 */
  header?: string
  /** 阴影显示时机，默认 always。 */
  shadow?: 'always' | 'hover' | 'never'
  /** body 区域内联样式。 */
  bodyStyle?: Record<string, string>
  /** body 区域附加类名。 */
  bodyClass?: string
  /** 悬浮抬升交互态（translateY + 阴影加深），默认关闭。 */
  hoverable?: boolean
}
