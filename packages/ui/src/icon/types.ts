/** 单个图标数据：与 @fit-internal/icons 的 FitIconData 结构一致（组件包零依赖，本地定义）。 */
export interface FitIconData {
  /** SVG viewBox，约定 '0 0 24 24'。 */
  viewBox: string
  /** SVG 内部标记（不含 <svg> 外壳），经白名单清洗后渲染。 */
  body: string
}

/** FitIcon 尺寸档位（映射 --fit-icon-size-* tokens）。 */
export type FitIconSize = 14 | 16 | 20 | 24

/** FitIcon props。icon 对象优先；name 须先经 registerIcons 显式注册。 */
export interface FitIconProps {
  /** 图标数据对象（推荐：按需导入单个图标模块）。 */
  icon?: FitIconData
  /** 已注册图标名（须显式 registerIcons，未注册则告警并渲染空图标）。 */
  name?: string
  /** 尺寸档位，默认 16。 */
  size?: FitIconSize
  /** 可访问名称：提供时 role=img + aria-label；缺省视为装饰性 aria-hidden。 */
  label?: string
}
