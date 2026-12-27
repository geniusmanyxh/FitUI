// U03 公开示例消费夹具：真实 tarball（pnpm pack）安装到独立消费项目，
// 将生成产物 examples.json 中全部公开示例写入 src/examples/，逐示例多入口生产构建 + 严格类型检查。
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { dirname, resolve } from 'node:path'
import { ensurePacked } from '../treeshake/real-consumer'
import { v2Root } from './helpers'

export interface ExamplesConsumer {
  /** 独立消费项目根目录（含 node_modules） */
  dir: string
  /** 演示 ID → 转换后的公开源码 */
  examples: Record<string, string>
}

const cacheRoot = resolve(v2Root, 'node_modules/.cache/u03-examples-consumer')

function run(command: string, args: string[], cwd: string, timeout = 200_000): string {
  const result = spawnSync(command, args, {
    cwd,
    encoding: 'utf-8',
    shell: true,
    env: { ...process.env, LANG: 'en_US.UTF-8', LC_ALL: 'en_US.UTF-8' },
    timeout,
  })
  if (result.status !== 0) {
    throw new Error(
      `${command} ${args.join(' ')} 失败（cwd=${cwd}）:\n${result.stdout}\n${result.stderr}`,
    )
  }
  return result.stdout ?? ''
}

/** 读取生成产物 examples.json（ui + ai），与 DemoFrame 消费同一份转换结果。 */
export function readPublicExamples(): Record<string, string> {
  const read = (pkg: 'ui' | 'ai'): Record<string, string> => {
    const file = resolve(v2Root, 'packages', pkg, 'src', 'generated', 'examples.json')
    const data = JSON.parse(readFileSync(file, 'utf-8')) as {
      examples: Record<string, string>
    }
    return data.examples
  }
  return { ...read('ui'), ...read('ai') }
}

/** 自动发现仓库内全部示例文件（不写死数量上限）。 */
export function discoverExampleIds(): string[] {
  const ids: string[] = []
  for (const pkg of ['ui', 'ai'] as const) {
    const prefix = pkg === 'ui' ? 'core' : 'ai'
    const srcDir = resolve(v2Root, 'packages', pkg, 'src')
    for (const entry of readdirSync(srcDir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue
      const examplesDir = resolve(srcDir, entry.name, 'examples')
      if (!existsSync(examplesDir)) continue
      for (const file of readdirSync(examplesDir)) {
        if (file.endsWith('.vue')) ids.push(`${prefix}/${entry.name}/${file.replace(/\.vue$/, '')}`)
      }
    }
  }
  return ids.sort()
}

function buildViteConfig(ids: string[]): string {
  const inputs = ids
    .map((id) => `        '${id}': resolve(import.meta.dirname, 'src/examples/${id}.vue'),`)
    .join('\n')
  return [
    "import vue from '@vitejs/plugin-vue'",
    "import { defineConfig } from 'vite'",
    "import { resolve } from 'node:path'",
    '',
    'export default defineConfig({',
    '  plugins: [vue()],',
    '  build: {',
    "    outDir: 'dist',",
    '    emptyOutDir: true,',
    '    minify: false,',
    '    cssMinify: false,',
    '    rollupOptions: {',
    "      preserveEntrySignatures: 'strict',",
    '      input: {',
    inputs,
    '      },',
    '      output: {',
    "        entryFileNames: 'entries/[name].js',",
    "        chunkFileNames: 'chunks/[name]-[hash].js',",
    "        assetFileNames: 'assets/[name]-[hash][extname]',",
    '      },',
    '    },',
    '  },',
    '})',
    '',
  ].join('\n')
}

export function ensureExamplesConsumer(): ExamplesConsumer {
  const { uiTgz, aiTgz } = ensurePacked()
  const examples = readPublicExamples()
  const ids = Object.keys(examples).sort()
  const dir = resolve(cacheRoot, 'app')
  mkdirSync(resolve(dir, 'src'), { recursive: true })
  const pkgJson = `${JSON.stringify(
    {
      name: 'consumer-u03-examples',
      version: '0.0.0',
      private: true,
      type: 'module',
      dependencies: {
        '@geniusmanyxh/fit-ui': 'file:./fit-ui.tgz',
        '@geniusmanyxh/fit-ai': 'file:./fit-ai.tgz',
        vue: '3.6.0-rc.20',
      },
      devDependencies: {
        '@vitejs/plugin-vue': '6.1.2',
        typescript: '5.9.3',
        vite: '8.4.5',
        'vue-tsc': '3.4.4',
      },
    },
    null,
    2,
  )}\n`
  writeFileSync(resolve(dir, 'package.json'), pkgJson, 'utf-8')
  writeFileSync(resolve(dir, 'vite.config.ts'), buildViteConfig(ids), 'utf-8')
  writeFileSync(
    resolve(dir, 'tsconfig.json'),
    `${JSON.stringify(
      {
        compilerOptions: {
          target: 'ES2022',
          lib: ['ES2022', 'DOM', 'DOM.Iterable'],
          module: 'ESNext',
          moduleResolution: 'bundler',
          strict: true,
          noUncheckedIndexedAccess: true,
          noEmit: true,
          skipLibCheck: false,
          types: ['vite/client'],
        },
        include: ['src'],
      },
      null,
      2,
    )}\n`,
    'utf-8',
  )
  rmSync(resolve(dir, 'src', 'examples'), { recursive: true, force: true })
  for (const [id, source] of Object.entries(examples)) {
    const file = resolve(dir, 'src', 'examples', `${id}.vue`)
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, source, 'utf-8')
  }
  cpSync(uiTgz, resolve(dir, 'fit-ui.tgz'))
  cpSync(aiTgz, resolve(dir, 'fit-ai.tgz'))
  const hash = createHash('sha256')
    .update(readFileSync(uiTgz))
    .update(readFileSync(aiTgz))
    .update(pkgJson)
    .digest('hex')
  const marker = resolve(dir, '.install-marker')
  if (!existsSync(marker) || readFileSync(marker, 'utf-8') !== hash) {
    rmSync(resolve(dir, 'pnpm-lock.yaml'), { force: true })
    // 消费侧独立安装显式走 npmjs（镜像可能缺 catalog pinned 版本），仅影响缓存目录。
    // AI 包含 shiki 语法文件，Windows 落盘慢，安装预算放宽到 400s。
    run(
      'pnpm',
      [
        'install',
        '--ignore-workspace',
        '--prefer-offline',
        '--registry=https://registry.npmjs.org',
      ],
      dir,
      400_000,
    )
    writeFileSync(marker, hash, 'utf-8')
  }
  return { dir, examples }
}

export function runExamplesBuild(dir: string): { status: number | null; output: string } {
  const result = spawnSync(process.execPath, ['node_modules/vite/bin/vite.js', 'build'], {
    cwd: dir,
    encoding: 'utf-8',
    env: {
      ...process.env,
      NODE_ENV: 'production',
      LANG: 'en_US.UTF-8',
      LC_ALL: 'en_US.UTF-8',
    },
    timeout: 400_000,
  })
  return { status: result.status, output: `${result.stdout ?? ''}${result.stderr ?? ''}` }
}

export function runExamplesTypecheck(dir: string): { status: number | null; output: string } {
  const result = spawnSync(
    process.execPath,
    ['node_modules/vue-tsc/bin/vue-tsc.js', '--noEmit', '-p', 'tsconfig.json'],
    {
      cwd: dir,
      encoding: 'utf-8',
      env: {
        ...process.env,
        NODE_ENV: 'production',
        LANG: 'en_US.UTF-8',
        LC_ALL: 'en_US.UTF-8',
      },
      timeout: 400_000,
    },
  )
  return { status: result.status, output: `${result.stdout ?? ''}${result.stderr ?? ''}` }
}
