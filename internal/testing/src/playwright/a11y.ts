import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import type { Page } from '@playwright/test'
import { expect } from '@playwright/test'

const require = createRequire(import.meta.url)
// 显式 UTF-8 读取 axe-core 运行时源码，注入页面后执行。
const axeSource = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf-8')

export type AxeImpact = 'minor' | 'moderate' | 'serious' | 'critical'

export interface AxeViolation {
  id: string
  impact?: AxeImpact | null
  description: string
  help: string
  helpUrl: string
  nodes: Array<{ target: Array<string | string[]>; html: string }>
}

export interface AxeResults {
  violations: AxeViolation[]
  incomplete: AxeViolation[]
  passes: unknown[]
  inapplicable: unknown[]
}

export interface RunAxeOptions {
  /** 限定扫描的选择器集合；缺省扫描整个文档。 */
  include?: string[]
  /** 排除的选择器集合。 */
  exclude?: string[]
  /** 规则开关，如 { 'color-contrast': { enabled: true } }。 */
  rules?: Record<string, { enabled: boolean }>
}

interface AxeWindow {
  axe: {
    run: (context?: unknown, options?: unknown) => Promise<AxeResults>
  }
}

/** 将 axe-core 注入页面（幂等：已存在则跳过）。 */
export async function injectAxe(page: Page): Promise<void> {
  const present = await page.evaluate(() => 'axe' in window)
  if (!present) {
    await page.addScriptTag({ content: axeSource })
  }
}

/** 运行 axe-core 并返回原始结果。 */
export async function runAxe(page: Page, options: RunAxeOptions = {}): Promise<AxeResults> {
  await injectAxe(page)
  return page.evaluate(async (opts) => {
    const { axe } = window as unknown as AxeWindow
    const hasContext =
      (opts.include && opts.include.length) || (opts.exclude && opts.exclude.length)
    const context = hasContext ? { include: opts.include, exclude: opts.exclude } : document
    const runOptions = opts.rules ? { rules: opts.rules } : {}
    return axe.run(context, runOptions)
  }, options)
}

/** 过滤出 serious/critical 级违规（任务卡禁止未处理的这两级）。 */
export function seriousOrCritical(results: AxeResults): AxeViolation[] {
  return results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
}

/**
 * 断言页面不存在未处理的 serious/critical 无障碍违规。
 * 返回完整结果以便调用方进一步检查 minor/moderate。
 */
export async function expectAccessible(
  page: Page,
  options: RunAxeOptions = {},
): Promise<AxeResults> {
  const results = await runAxe(page, options)
  const blocking = seriousOrCritical(results)
  expect(
    blocking,
    `存在 serious/critical 无障碍违规：${blocking.map((v) => `${v.id}(${v.impact})`).join(', ')}`,
  ).toHaveLength(0)
  return results
}
