import type { FitIconData } from './types'

/**
 * 显式图标注册表（计划 6.5）：字符串名仅解析已注册图标，
 * 不做自动全量注册，保证 tree-shaking（禁止全量默认导入）。
 */
const registry = new Map<string, FitIconData>()

/** 批量注册图标：registerIcons({ check: checkIcon })。 */
export function registerIcons(icons: Record<string, FitIconData>): void {
  for (const [name, data] of Object.entries(icons)) {
    registry.set(name, data)
  }
}

/** 按名取回已注册图标；未注册返回 undefined 并告警（开发期提示漏注册）。 */
export function getRegisteredIcon(name: string): FitIconData | undefined {
  const data = registry.get(name)
  if (!data) {
    console.warn(`[FitIcon] 图标 "${name}" 未注册，请先调用 registerIcons({ ${name}: ... })。`)
  }
  return data
}
