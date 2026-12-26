import type { ComputedRef, InjectionKey } from 'vue'
import type { FitMenuMode, FitMenuTrigger } from './types'

/** FitMenuItem/FitSubMenu 注册条目（provide/inject 注册，禁 VNode 插槽解析）。 */
export interface FitMenuEntry {
  index: string
  type: 'item' | 'submenu'
  disabled: ComputedRef<boolean>
  /** 最近祖先子菜单 index；根级为 null。 */
  parent: string | null
  /** 按钮当前是否可见（父链展开且未折叠；jsdom 无 offsetParent，用逻辑计算）。 */
  visible: ComputedRef<boolean>
  el: () => HTMLButtonElement | null
}

/** FitMenu 注入上下文。 */
export interface FitMenuContext {
  mode: ComputedRef<FitMenuMode>
  collapse: ComputedRef<boolean>
  menuTrigger: ComputedRef<FitMenuTrigger>
  /** 当前激活菜单项标识。 */
  activeIndex: ComputedRef<string | undefined>
  /** 已展开的子菜单 index 数组。 */
  openedKeys: ComputedRef<string[]>
  select: (index: string) => void
  toggle: (index: string) => void
  open: (index: string) => void
  close: (index: string) => void
  register: (entry: FitMenuEntry) => void
  unregister: (entry: FitMenuEntry) => void
}

/** FitSubMenu 向子级注入的上下文。 */
export interface FitSubMenuContext {
  index: string
  /** 嵌套层级（根级子菜单为 0），用于缩进。 */
  level: number
  /** 子级内容是否可见（自身标题可见且展开且未折叠）。 */
  visible: ComputedRef<boolean>
}

export const MENU_CONTEXT_KEY: InjectionKey<FitMenuContext> = Symbol('fit-menu')
export const SUB_MENU_CONTEXT_KEY: InjectionKey<FitSubMenuContext> = Symbol('fit-sub-menu')

// 模块级计数器：为每个子菜单生成稳定唯一 id（aria-controls 关联）
let menuSeed = 0

/** 生成模块内唯一的子菜单列表 id。 */
export function nextMenuId(): string {
  return `fit-menu-${++menuSeed}-list`
}
