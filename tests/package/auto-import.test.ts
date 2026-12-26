import { spawnSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { createServer } from 'vite'
import { beforeAll, describe, expect, it } from 'vitest'
import { v2Root } from './helpers'

const probeRoot = resolve(v2Root, 'tests/fixtures/auto-import-probe')

function collectJs(dir: string): string {
  let text = ''
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) text += collectJs(full)
    else if (entry.name.endsWith('.js')) text += readFileSync(full, 'utf-8')
  }
  return text
}

beforeAll(() => {
  const result = spawnSync(
    'pnpm',
    [
      'exec',
      'vite',
      'build',
      '--config',
      'tests/fixtures/auto-import-probe/vite.config.ts',
      '--minify',
      'false',
    ],
    {
      cwd: v2Root,
      encoding: 'utf-8',
      shell: true,
      env: { ...process.env, LANG: 'en_US.UTF-8', LC_ALL: 'en_US.UTF-8' },
      timeout: 200_000,
    },
  )
  if (result.status !== 0) {
    throw new Error(`auto-import-probe 构建失败:\n${result.stdout}\n${result.stderr}`)
  }
})

describe('Vapor 自动导入验收（ADR-001 第 8 条失败基线转绿）', () => {
  it('产物包含 fit-probe.vue 组件代码（类名与 props 标记）', () => {
    const js = collectJs(resolve(probeRoot, 'dist'))
    expect(js).toContain('fit-autoimport-probe')
    expect(js).toContain('vapor-auto-import-ok')
  })

  it('无 createAssetComponent("FitProbe") 运行时回退', () => {
    const js = collectJs(resolve(probeRoot, 'dist'))
    expect(js).not.toContain('createAssetComponent("FitProbe"')
  })

  it('dev 证据：transformRequest 注入 import 且无 createAssetComponent 回退', async () => {
    const server = await createServer({
      configFile: resolve(probeRoot, 'vite.config.ts'),
      server: { port: 5301, strictPort: true },
      logLevel: 'silent',
    })
    try {
      await server.listen()
      const result = await server.transformRequest('/src/app.vue')
      expect(result).not.toBeNull()
      expect(result!.code).toMatch(/import\s+\w+\s+from\s+["'][^"']*fit-probe\.vue/)
      expect(result!.code).not.toMatch(/createAssetComponent\(["']FitProbe["']/)
    } finally {
      await server.close()
    }
  })
})
