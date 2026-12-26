import type { FitIconData } from '../icon/types'

/**
 * FitMenu 内置箭头图标数据。
 * 与 @fit-internal/icons 的 chevron-right 单图标模块逐字一致（源码内联，先例见 alert/icons.ts）：
 * ui 包未声明 icons 依赖（锁文件冻结），公开图标消费路径待 Lead 协调（ADR-004§6）。
 */
export const menuArrowIcon: FitIconData = {
  viewBox: '0 0 24 24',
  body: '<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></g>',
}
