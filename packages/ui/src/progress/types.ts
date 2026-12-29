/** FitProgress 形态：线形 / 环形 / 仪表盘（270° 弧）。 */
export type FitProgressType = 'line' | 'circle' | 'dashboard'

/** FitProgress 状态色（exception 映射 danger 语义色）。 */
export type FitProgressStatus = 'success' | 'warning' | 'exception'

/** FitProgress 属性。 */
export interface FitProgressProps {
  /** 百分比（越界自动钳制到 0-100），默认 0。 */
  percentage?: number
  /** 形态，默认 line。 */
  type?: FitProgressType
  /** 状态色：success/warning/exception。 */
  status?: FitProgressStatus
  /** 进度条宽度（线形为 px 高度；环形为 viewBox 单位），默认 6。 */
  strokeWidth?: number
  /** 文本置于进度条内部（仅线形）。 */
  textInside?: boolean
  /** 环形/仪表盘画布尺寸（px），默认 126。 */
  width?: number
  /** 显示文本，默认 true。 */
  showText?: boolean
  /** 自定义进度色：字符串或分段数组（按百分比取段）。 */
  color?: string | string[]
  /** 轨道背景色，默认 var(--fit-color-border)。 */
  backgroundColor?: string
  /** 自定义文本格式函数。 */
  format?: (percentage: number) => string
  /** 不确定态：循环动画，不输出 aria-valuenow。 */
  indeterminate?: boolean
  /** 不确定态动画周期（ms），默认 3000。 */
  duration?: number
  /** 条纹样式（仅线形）。 */
  striped?: boolean
  /** 条纹流动动画（隐含 striped）。 */
  stripedFlow?: boolean
  /** 无障碍名称，默认语言字典（zh-CN：「进度」/ en-US：Progress）；外部 aria-labelledby 经 attrs 透传时优先生效。 */
  ariaLabel?: string
}
