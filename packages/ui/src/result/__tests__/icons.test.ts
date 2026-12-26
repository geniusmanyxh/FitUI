import { describe, expect, it } from 'vitest'
// pnpm 严格隔离：ui 包未声明 @fit-internal/icons 依赖（锁文件冻结），
// 测试文件不进 build rootDir，故与 searchIcon 消费同策略经相对路径按需导入单图标模块。
import { checkIcon } from '../../../../icons/src/icons/check'
import { dangerIcon } from '../../../../icons/src/icons/danger'
import { infoIcon } from '../../../../icons/src/icons/info'
import { warningIcon } from '../../../../icons/src/icons/warning'
import { resultDangerIcon, resultInfoIcon, resultSuccessIcon, resultWarningIcon } from '../icons'

// MINOR-1 防 DRY 漂移：result/icons.ts 的内联数据必须与 icons 包对应模块逐字一致。
// 公开图标消费路径由 Lead 按 ADR-004§6 协调后，内联可移除，本对照测试随之退场。
describe('FitResult 内联状态图标与 icons 包同步', () => {
  const pairs = [
    ['success', resultSuccessIcon, checkIcon],
    ['warning', resultWarningIcon, warningIcon],
    ['danger', resultDangerIcon, dangerIcon],
    ['info', resultInfoIcon, infoIcon],
  ] as const

  for (const [status, inlined, source] of pairs) {
    it(`${status} 图标与 icons 包逐字一致（viewBox / body）`, () => {
      expect(inlined.viewBox).toBe(source.viewBox)
      expect(inlined.body).toBe(source.body)
      expect(inlined).toEqual(source)
    })
  }
})
