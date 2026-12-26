import type { FitIconData } from '../icon/types'

/**
 * FitNotification 内置状态图标数据。
 * 与 @fit-internal/icons 的 check/warning/danger/info 单图标模块逐字一致（源码内联）：
 * ui 包未声明 icons 依赖（锁文件冻结），且 tsconfig.build rootDir=src 禁止相对路径
 * 跨包导入（vue-tsc TS6059，见 C03 报告偏差记录）。公开图标消费路径待 Lead 协调（ADR-004§6）。
 */
export const notificationSuccessIcon: FitIconData = {
  viewBox: '0 0 24 24',
  body: '<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5 9-11"/></g>',
}

export const notificationWarningIcon: FitIconData = {
  viewBox: '0 0 24 24',
  body: '<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3L22 20H2L12 3z"/><path d="M12 10v4M12 17h.01"/></g>',
}

export const notificationDangerIcon: FitIconData = {
  viewBox: '0 0 24 24',
  body: '<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M9 9l6 6M15 9l-6 6"/></g>',
}

export const notificationInfoIcon: FitIconData = {
  viewBox: '0 0 24 24',
  body: '<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></g>',
}
