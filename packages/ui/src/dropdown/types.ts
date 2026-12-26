import type { FitPlacement } from '../overlay/position'

export type { FitPlacement }

/** 触发方式：click / hover（键盘 Enter/Space/ArrowDown/ArrowUp 始终可开）。 */
export type FitDropdownTrigger = 'click' | 'hover'

/** 关闭来源：外部点击 / ESC / 菜单项点击 / 触发器（再次点击或指针离开）/ Tab 移出。 */
export type FitDropdownCloseReason = 'outside' | 'escape' | 'item' | 'trigger' | 'tab'

/** FitDropdown 属性（v-model:open 控制显隐，非模态：不锁滚动、不圈焦点）。 */
export interface FitDropdownProps {
  /** 菜单弹出方位（视口溢出自动 flip/shift），默认 bottom-start。 */
  placement?: FitPlacement
  /** 触发方式，默认 click。 */
  trigger?: FitDropdownTrigger
  /** 禁用：不响应触发，打开中置 true 立即关闭。 */
  disabled?: boolean
  /** 点击菜单项后是否关闭菜单，默认 true。 */
  hideOnClick?: boolean
  /** 与触发器的间距 px，默认 4。 */
  offset?: number
  /** Teleport 到 body，默认 true；false 时内联于 wrapper（画廊/演示用）。 */
  teleport?: boolean
}

/** FitDropdownItem 属性。 */
export interface FitDropdownItemProps {
  /** 禁用：不响应点击、键盘导航跳过。 */
  disabled?: boolean
  /** 是否在本项上方显示分隔线。 */
  divided?: boolean
  /** 命令标识：点击时经 command 事件回传；缺省则仅按 hideOnClick 关闭。 */
  command?: string | number
}
