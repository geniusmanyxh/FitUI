import type { InjectionKey, Ref } from 'vue'
import type { FitPlacement } from '../overlay/position'
import type { FitDropdownCloseReason } from './types'

/** 菜单项注册条目：显式注册制（禁 DOM 推断父子业务关系，ADR-005 第 4 节）。 */
export interface FitDropdownItemEntry {
  getEl: () => HTMLElement | null
  isDisabled: () => boolean
}

/** FitDropdown → Menu/Item 的显式 provide/inject 上下文。 */
export interface FitDropdownContext {
  open: Ref<boolean>
  menuId: string
  /** 菜单根元素（Menu 挂载后写回），供定位测量与焦点还原判断。 */
  menuEl: Ref<HTMLElement | null>
  floatingStyle: Ref<Record<string, string | number | undefined>>
  actualPlacement: Ref<FitPlacement>
  isTeleport: () => boolean
  registerItem: (entry: FitDropdownItemEntry) => void
  unregisterItem: (entry: FitDropdownItemEntry) => void
  onMenuKeydown: (event: KeyboardEvent) => void
  onMenuMouseenter: () => void
  onMenuMouseleave: () => void
  close: (reason: FitDropdownCloseReason) => void
  command: (value?: string | number) => void
}

export const DROPDOWN_CONTEXT_KEY: InjectionKey<FitDropdownContext> = Symbol('fit-dropdown')
