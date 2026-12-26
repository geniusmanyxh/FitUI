import type { FitColor, FitSize, FitVariant } from '@fit-internal/theme'

/** FitTag 属性。 */
export interface FitTagProps {
  /** 标签文本（default 插槽优先覆盖）。 */
  label?: string
  /** 语义色，默认 neutral。 */
  color?: FitColor
  /** 视觉变体，默认 solid。 */
  variant?: FitVariant
  /** 尺寸档位（sm 28 / md 36 / lg 44px）；缺省回退 ConfigProvider size，再默认 md。 */
  size?: FitSize
  /** 可关闭：渲染带可访问名称的原生关闭按钮，点击发出 close。 */
  closable?: boolean
  /** 禁用：关闭按钮原生禁用且 close 不发出；根节点 click 仍发出（保持旧行为）。 */
  disabled?: boolean
  /** 全圆角胶囊形。 */
  round?: boolean
  /** 高亮边框：边框提亮为语义基色。 */
  hit?: boolean
  /** 自定义背景色（同时作为边框色），优先于变体背景。 */
  customColor?: string
}
