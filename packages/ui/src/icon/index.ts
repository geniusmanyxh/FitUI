/**
 * FitIcon — 图标：单个图标对象或显式注册名，currentColor 继承，白名单清洗。
 * 图标数据请按需导入 @fit-internal/icons 单图标模块（禁全量默认导入）。
 */
import './style/index.css'

export { default as FitIcon } from './icon.vue'
export { registerIcons, getRegisteredIcon } from './registry'
export type { FitIconData, FitIconProps, FitIconSize } from './types'
