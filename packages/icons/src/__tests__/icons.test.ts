import { describe, expect, it } from 'vitest'
import * as icons from '../index'
import type { FitIconData } from '../index'
import { checkIcon } from '../icons/check'

/** 样板首批图标清单（任务卡要求 ≥12，本包交付 22 个）。 */
const EXPECTED_NAMES = [
  'check',
  'close',
  'plus',
  'minus',
  'search',
  'chevronDown',
  'chevronUp',
  'chevronLeft',
  'chevronRight',
  'arrowLeft',
  'arrowRight',
  'info',
  'warning',
  'danger',
  'loading',
  'eye',
  'eyeOff',
  'user',
  'settings',
  'trash',
  'edit',
  'download',
] as const

function entries(): Array<[string, FitIconData]> {
  return Object.entries(icons).filter(([key]) => key.endsWith('Icon')) as Array<
    [string, FitIconData]
  >
}

describe('@fit-internal/icons', () => {
  it('barrel 逐个命名导出首批图标，数量 ≥16', () => {
    const all = entries()
    expect(all.length).toBeGreaterThanOrEqual(16)
    for (const name of EXPECTED_NAMES) {
      expect(icons, `缺少图标 ${name}Icon`).toHaveProperty(`${name}Icon`)
    }
  })

  it('所有图标统一 viewBox / 线宽 / currentColor（视觉一致性契约）', () => {
    for (const [key, icon] of entries()) {
      expect(icon.viewBox, key).toBe('0 0 24 24')
      expect(icon.body, key).toContain('stroke="currentColor"')
      expect(icon.body, key).toContain('stroke-width="2"')
      expect(typeof icon.body, key).toBe('string')
      expect(icon.body.length, key).toBeGreaterThan(0)
    }
  })

  it('图标 body 不含脚本或事件属性（数据即安全边界）', () => {
    for (const [key, icon] of entries()) {
      expect(icon.body, key).not.toMatch(/<script/i)
      expect(icon.body, key).not.toMatch(/\son[a-z]+\s*=/i)
      expect(icon.body, key).not.toMatch(/href\s*=/i)
    }
  })

  it('单图标子路径可独立导入（tree-shaking 前提）', () => {
    expect(checkIcon).toBe(icons.checkIcon)
    expect(checkIcon.viewBox).toBe('0 0 24 24')
  })
})
