import type { FitColor, FitSize, FitVariant } from '@fit-internal/theme'

/** FitButton 属性（未显式设置项依次继承 ButtonGroup 上下文 / ConfigProvider / 组件默认）。 */
export interface FitButtonProps {
  /** 语义色，默认 neutral。 */
  color?: FitColor
  /** 视觉变体，默认 outline。 */
  variant?: FitVariant
  /** 尺寸档位（sm 28 / md 36 / lg 44px），默认 md，可继承分组与全局配置。 */
  size?: FitSize
  /** 原生 button type，默认 button（避免表单内误提交）。 */
  type?: 'button' | 'submit' | 'reset'
  /** 禁用：原生 disabled，阻断点击。 */
  disabled?: boolean
  /** 加载中：aria-busy/aria-disabled，保持可聚焦，阻断点击并以 spinner 替换图标插槽。 */
  loading?: boolean
  /** 块级：占满父容器宽度。 */
  block?: boolean
  /** 虚线边框（配合 outline/ghost 变体）。 */
  dashed?: boolean
}

/** FitButtonGroup 属性：向子按钮提供默认 size/color/variant/disabled。 */
export interface FitButtonGroupProps {
  /** 子按钮默认尺寸。 */
  size?: FitSize
  /** 子按钮默认语义色。 */
  color?: FitColor
  /** 子按钮默认变体。 */
  variant?: FitVariant
  /** 整组禁用。 */
  disabled?: boolean
}
