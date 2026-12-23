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

/**
 * 开发环境标记：tsconfig.build.json（d.ts 产出）不含 vite/client 类型，
 * 故以结构化断言访问 import.meta.env；未注入 env 的打包环境按生产处理（静默）。
 * Vite/Vitest 下 DEV 由构建期 define/运行时注入，生产构建为 false。
 */
const metaEnv = (import.meta as ImportMeta & { env?: { DEV?: boolean } }).env

/** 按名取回已注册图标；未注册返回 undefined，开发期告警提示漏注册（生产静默）。 */
export function getRegisteredIcon(name: string): FitIconData | undefined {
  const data = registry.get(name)
  if (!data && metaEnv?.DEV) {
    console.warn(`[FitIcon] 图标 "${name}" 未注册，请先调用 registerIcons({ ${name}: ... })。`)
  }
  return data
}
