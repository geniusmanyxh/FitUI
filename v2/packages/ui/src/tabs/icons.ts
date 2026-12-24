import type { FitIconData } from '../icon/types'

/**
 * FitTabs 内置图标数据（源码内联，先例见 alert/icons.ts）：
 * ui 包未声明 icons 依赖（锁文件冻结），公开图标消费路径待 Lead 协调（ADR-004§6）。
 */
export const tabsCloseIcon: FitIconData = {
  viewBox: '0 0 24 24',
  body: '<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></g>',
}

export const tabsAddIcon: FitIconData = {
  viewBox: '0 0 24 24',
  body: '<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></g>',
}
