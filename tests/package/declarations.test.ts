// U01 发布声明消费验收：真实 tarball 安装到独立消费项目，strict:true + skipLibCheck:false，
// 覆盖 Core 单独 / AI 单独 / 两包共同三种场景；类型回归样例仅存在于本夹具。
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  ensureDeclarationConsumer,
  runConsumerVueTsc,
  writeDeclarationSources,
  type DeclarationScenario,
} from './declaration-consumer'

function verifyScenario(scenario: DeclarationScenario): void {
  const consumer = ensureDeclarationConsumer(scenario)
  writeDeclarationSources(consumer)
  expect(existsSync(resolve(consumer.dir, 'node_modules/@fit-internal'))).toBe(false)
  if (scenario === 'ai') {
    expect(existsSync(resolve(consumer.dir, 'node_modules/@geniusmanyxh/fit-ui'))).toBe(false)
  }
  const result = runConsumerVueTsc(consumer.dir)
  expect(result.output).not.toContain('TS2307')
  expect(result.status, result.output).toBe(0)
}

describe('发布声明消费（真实 tarball，strict + skipLibCheck:false）', () => {
  it('Core 单独安装：公开类型导出、正负类型断言与全部入口 vue-tsc 通过', () => {
    verifyScenario('core')
  }, 480_000)

  it('AI 单独安装：不依赖 Core，公开类型与全部入口 vue-tsc 通过', () => {
    verifyScenario('ai')
  }, 480_000)

  it('两包共同安装：Core + AI 公开类型与全部入口 vue-tsc 通过', () => {
    verifyScenario('both')
  }, 480_000)
})
