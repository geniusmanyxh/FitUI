/**
 * FitDropdown — 下拉菜单（FDropdown 迁移，visible → v-model:open、listbox → menu）。
 * FitDropdownMenu/FitDropdownItem 子组件、command 事件、键盘导航与焦点还原。
 */
import './style/index.css'

export { default as FitDropdown } from './dropdown.vue'
export { default as FitDropdownMenu } from './dropdown-menu.vue'
export { default as FitDropdownItem } from './dropdown-item.vue'
export type {
  FitDropdownProps,
  FitDropdownItemProps,
  FitDropdownTrigger,
  FitDropdownCloseReason,
  FitPlacement,
} from './types'
