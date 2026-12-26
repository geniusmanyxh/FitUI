/// <reference types="vite/client" />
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
 * 按名取回已注册图标；未注册返回 undefined，开发期告警提示漏注册（生产静默）。
 * 必须使用规范 `import.meta.env.DEV` 语法：Vite/Vitest 仅对该精确成员表达式做
 * 构建期 define 替换 / 运行时 env 注入；`(import.meta as ...).env` 断言经转译
 * 产生括号形式会绕过改写，导致 vi.stubEnv 无法生效（已实证）。
 * 顶部三斜线引用补充 vite/client 类型：tsconfig.build.json（d.ts 产出）未含
 * 该 types，裸 import.meta.env 会报 TS2339；此引用不改任何公共配置。
 * 生产构建 DEV 被替换为 false，告警分支随之死代码消除。
 */
export function getRegisteredIcon(name: string): FitIconData | undefined {
  const data = registry.get(name)
  if (!data && import.meta.env.DEV) {
    console.warn(`[FitIcon] 图标 "${name}" 未注册，请先调用 registerIcons({ ${name}: ... })。`)
  }
  return data
}
