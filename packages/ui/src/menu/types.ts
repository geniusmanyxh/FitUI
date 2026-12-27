import type { FitIconData } from '../icon/types'

/** 菜单方向。 */
export type FitMenuMode = 'vertical' | 'horizontal'

/** 子菜单展开触发方式（hover 仅 horizontal 生效）。 */
export type FitMenuTrigger = 'click' | 'hover'

/** 数据驱动模式的菜单项（key 为唯一标识；icon 为结构化图标数据，旧字符串图标名移除）。 */
export interface FitMenuItemData {
  /** 唯一标识。 */
  key: string
  /** 菜单文字。 */
  label?: string
  /** 图标数据。 */
  icon?: FitIconData
  /** 是否禁用。 */
  disabled?: boolean
  /** 子菜单项（提供后渲染为子菜单）。 */
  children?: FitMenuItemData[]
}

/** FitMenu props（旧 theme/router/自定义颜色/collapseTransition/ellipsis 移除，见迁移对照）。 */
export interface FitMenuProps {
  /** 菜单方向，默认 vertical。 */
  mode?: FitMenuMode
  /** 是否折叠（仅显示图标，原生 title 提示）。 */
  collapse?: boolean
  /** 数据驱动模式：提供后递归渲染；缺省走 FitMenuItem/FitSubMenu 注册模式。 */
  items?: FitMenuItemData[]
  /** 当前激活菜单项标识（v-model，旧 defaultActive 更名）。 */
  modelValue?: string
  /** 初始展开的子菜单 index 数组。 */
  defaultOpeneds?: string[]
  /** 是否同级子菜单互斥展开。 */
  uniqueOpened?: boolean
  /** 子菜单触发方式，默认 click；hover 仅 horizontal 生效。 */
  menuTrigger?: FitMenuTrigger
  /** nav 无障碍名称，默认语言字典（zh-CN：「导航菜单」/ en-US：Navigation menu）。 */
  ariaLabel?: string
}

/** FitMenuItem props（旧 key 更名 index）。 */
export interface FitMenuItemProps {
  /** 唯一标识。 */
  index: string
  /** 菜单文字（可被默认插槽覆盖）。 */
  label?: string
  /** 图标数据（可被 icon 插槽覆盖）。 */
  icon?: FitIconData
  /** 是否禁用。 */
  disabled?: boolean
}

/** FitSubMenu props（子级经默认插槽传入）。 */
export type FitSubMenuProps = FitMenuItemProps
