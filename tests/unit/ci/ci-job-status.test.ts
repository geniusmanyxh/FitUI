// E01 作业状态记录脚本单测：job 状态与各步骤 outcome/conclusion 落盘，
// 供失败产物上传保留实际执行结果。
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { formatJobStatus, parseStepsJson } from '../../../scripts/ci-job-status.mjs'
import { v2Root } from '../../package/helpers'

const tempDirs: string[] = []

function tempDir(): string {
  const dir = mkdtempSync(resolve(tmpdir(), 'fitui-e01-status-'))
  tempDirs.push(dir)
  return dir
}

afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
  }
})

describe('ci-job-status 作业状态与退出码记录', () => {
  it('formatJobStatus 输出 job 状态与各步骤 outcome/conclusion', () => {
    const text = formatJobStatus({
      job: 'pr-check',
      status: 'failure',
      steps: {
        checkout: { outcome: 'success', conclusion: 'success' },
        'pr-check': { outcome: 'failure', conclusion: 'failure' },
      },
    })
    expect(text).toContain('job=pr-check status=failure')
    expect(text).toContain('step=checkout outcome=success conclusion=success')
    expect(text).toContain('step=pr-check outcome=failure conclusion=failure')
  })

  it('parseStepsJson 容错空值与非法 JSON', () => {
    expect(parseStepsJson('')).toEqual({})
    expect(parseStepsJson('not-json')).toEqual({})
    expect(parseStepsJson('{"lint":{"outcome":"success"}}')).toEqual({
      lint: { outcome: 'success' },
    })
  })

  it('CLI 写入状态日志文件', () => {
    const dir = tempDir()
    const file = resolve(dir, 'status.log')
    const result = spawnSync(
      process.execPath,
      [resolve(v2Root, 'scripts/ci-job-status.mjs'), `--file=${file}`],
      {
        cwd: v2Root,
        encoding: 'utf-8',
        env: {
          ...process.env,
          FIT_CI_JOB: 'nightly',
          FIT_CI_JOB_STATUS: 'success',
          FIT_CI_STEPS_JSON: '{"lint":{"outcome":"success","conclusion":"success"}}',
        },
      },
    )
    expect(result.status).toBe(0)
    const text = readFileSync(file, 'utf-8')
    expect(text).toContain('job=nightly status=success')
    expect(text).toContain('step=lint outcome=success conclusion=success')
  })
})
