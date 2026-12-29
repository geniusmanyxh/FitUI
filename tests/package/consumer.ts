// tarball 消费夹具装配：构建夹具 → pnpm pack → 复制 consumer 模板 → 独立 pnpm install。
// 安装落在仓库外临时缓存（脱离 monorepo 模块解析），按 tarball + 消费清单 + 工具版本哈希缓存。
import { spawnSync } from 'node:child_process'
import { mkdirSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { resolve } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { consumerEnv, ensureConsumerFixture, readDirFiles } from './consumer-fixture'
import { fixtureRoot, runCli, v2Root } from './helpers'

export interface ConsumerContext {
  /** 独立消费项目根目录（含 node_modules） */
  dir: string
  /** pnpm pack 产出的 tarball 路径 */
  tgz: string
}

const packCacheRoot = resolve(v2Root, 'node_modules/.cache/p01-consumer')
const templateDir = resolve(v2Root, 'tests/fixtures/consumer/template')

function run(command: string, args: string[], cwd: string): string {
  const result = spawnSync(command, args, {
    cwd,
    encoding: 'utf-8',
    shell: true,
    env: { ...process.env, LANG: 'en_US.UTF-8', LC_ALL: 'en_US.UTF-8' },
    timeout: 200_000,
  })
  if (result.status !== 0) {
    throw new Error(
      `${command} ${args.join(' ')} 失败（cwd=${cwd}）:\n${result.stdout}\n${result.stderr}`,
    )
  }
  return result.stdout ?? ''
}

/** 在消费项目内以真实 Node 执行脚本/CLI（非 vitest 转换）。 */
export function runInConsumer(
  dir: string,
  args: string[],
): { status: number | null; output: string } {
  const result = spawnSync(process.execPath, args, {
    cwd: dir,
    encoding: 'utf-8',
    // vitest 环境 NODE_ENV=test 会使 plugin-vue 走 dev 分支泄漏 __file 绝对路径；
    // consumerEnv 同时剥离 NODE_PATH/VITEST_*，防止回退解析 monorepo 内部包。
    env: consumerEnv({ NODE_ENV: 'production' }),
    timeout: 200_000,
  })
  return { status: result.status, output: `${result.stdout ?? ''}${result.stderr ?? ''}` }
}

export function ensureConsumer(): ConsumerContext {
  // 1) 夹具产物保持最新（generate + build）
  const build = runCli('internal/build/bin/build.mjs', ['ui', '--root', fixtureRoot])
  if (build.status !== 0) {
    throw new Error(`夹具构建失败:\n${build.stdout}\n${build.stderr}`)
  }

  // 2) pnpm pack（pnpm 会将 publishConfig.exports 应用到 tarball 清单）
  mkdirSync(packCacheRoot, { recursive: true })
  for (const file of readdirSync(packCacheRoot)) {
    if (file.endsWith('.tgz')) rmSync(resolve(packCacheRoot, file))
  }
  run('pnpm', ['pack', '--pack-destination', packCacheRoot], fixtureRoot)
  const tgzName = readdirSync(packCacheRoot).find(
    (f) => f.startsWith('fit-fixtures-build-probe') && f.endsWith('.tgz'),
  )
  if (!tgzName) throw new Error(`pnpm pack 未产出 tgz（${packCacheRoot}）`)
  const tgz = resolve(packCacheRoot, tgzName)

  // 3) 复制模板并独立安装（--ignore-workspace 脱离 v2 工作区）
  const files = readDirFiles(templateDir, ['package.json'])
  // U01：消费测试统一 strict:true + skipLibCheck:false（模板位于 tests/fixtures，保持只读）
  const tsconfigFile = 'tsconfig.json'
  const tsconfig = JSON.parse(files[tsconfigFile] ?? '{}') as {
    compilerOptions?: Record<string, unknown>
  }
  tsconfig.compilerOptions = { ...tsconfig.compilerOptions, strict: true, skipLibCheck: false }
  files[tsconfigFile] = `${JSON.stringify(tsconfig, null, 2)}\n`
  const fixture = ensureConsumerFixture({
    cacheKey: 'build-probe',
    name: 'consumer-probe',
    dependencies: {
      '@fit-fixtures/build-probe': 'file:./build-probe.tgz',
      vue: '3.6.0-rc.20',
    },
    devDependencies: {
      '@vitejs/plugin-vue': '6.1.2',
      typescript: '5.9.3',
      vite: '8.4.5',
      'vue-tsc': '3.4.4',
    },
    files,
    tarballs: { 'build-probe.tgz': tgz },
  })
  return { dir: fixture.dir, tgz }
}

/** 读取 tarball 内 package/package.json：Node 原生 gunzip + tar 块扫描（跨平台，无外部命令）。 */
export function readPackedManifest(tgz: string): Record<string, unknown> {
  const tar = gunzipSync(readFileSync(tgz))
  for (let offset = 0; offset + 512 <= tar.length;) {
    const header = tar.subarray(offset, offset + 512)
    const name = header.subarray(0, 100).toString('utf-8').replace(/\0.*$/, '')
    if (name === '') break
    const size = Number.parseInt(
      header.subarray(124, 136).toString('utf-8').replace(/\0.*$/, '').trim(),
      8,
    )
    const body = tar.subarray(offset + 512, offset + 512 + size)
    if (name === 'package/package.json') {
      return JSON.parse(body.toString('utf-8')) as Record<string, unknown>
    }
    offset += 512 + Math.ceil(size / 512) * 512
  }
  throw new Error(`tarball 中未找到 package/package.json: ${tgz}`)
}
