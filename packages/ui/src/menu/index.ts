/**
 * FitMenu / FitMenuItem / FitSubMenu — 导航菜单。
 * 数据驱动（items 递归）与组件 provide/inject 注册双模式；
 * vertical/horizontal、collapse、子菜单展开（uniqueOpened/hover）、v-model 激活跟踪与键盘导航。
 */
import './style/index.css'

export { default as FitMenu } from './menu.vue'
export { default as FitMenuItem } from './menu-item.vue'
export { default as FitSubMenu } from './sub-menu.vue'
export type {
  FitMenuItemData,
  FitMenuItemProps,
  FitMenuMode,
  FitMenuProps,
  FitMenuTrigger,
  FitSubMenuProps,
} from './types'
