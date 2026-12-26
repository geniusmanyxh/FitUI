// U01 发布声明消费夹具：真实 tarball（pnpm pack）安装到独立消费项目，
// 统一 strict:true + skipLibCheck:false，覆盖 Core 单独 / AI 单独 / 两包共同三种场景。
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { ensurePacked } from '../treeshake/real-consumer'
import { readPackedManifest } from './consumer'
import { v2Root } from './helpers'

export type DeclarationScenario = 'core' | 'ai' | 'both'

export interface DeclarationConsumer {
  dir: string
  scenario: DeclarationScenario
  uiTgz?: string
  aiTgz?: string
}

const cacheRoot = resolve(v2Root, 'node_modules/.cache/u01-declarations')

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

export function ensureDeclarationConsumer(scenario: DeclarationScenario): DeclarationConsumer {
  const { uiTgz, aiTgz } = ensurePacked()
  const dir = resolve(cacheRoot, scenario)
  mkdirSync(resolve(dir, 'src'), { recursive: true })
  const hasUi = scenario === 'core' || scenario === 'both'
  const hasAi = scenario === 'ai' || scenario === 'both'
  const dependencies: Record<string, string> = { vue: '3.6.0-rc.20' }
  if (hasUi) dependencies['@geniusmanyxh/fit-ui'] = 'file:./fit-ui.tgz'
  if (hasAi) dependencies['@geniusmanyxh/fit-ai'] = 'file:./fit-ai.tgz'
  const pkgJson = `${JSON.stringify(
    {
      name: `consumer-u01-${scenario}`,
      version: '0.0.0',
      private: true,
      type: 'module',
      dependencies,
      devDependencies: {
        '@types/node': '24.19.5',
        typescript: '5.9.3',
        vite: '8.4.5',
        'vue-tsc': '3.4.4',
      },
    },
    null,
    2,
  )}\n`
  writeFileSync(resolve(dir, 'package.json'), pkgJson, 'utf-8')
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
          types: ['vite/client', 'node'],
        },
        include: ['src'],
      },
      null,
      2,
    )}\n`,
    'utf-8',
  )
  if (hasUi) cpSync(uiTgz, resolve(dir, 'fit-ui.tgz'))
  if (hasAi) cpSync(aiTgz, resolve(dir, 'fit-ai.tgz'))
  const hash = createHash('sha256')
  if (hasUi) hash.update(readFileSync(uiTgz))
  if (hasAi) hash.update(readFileSync(aiTgz))
  hash.update(pkgJson)
  const digest = hash.digest('hex')
  const marker = resolve(dir, '.install-marker')
  if (!existsSync(marker) || readFileSync(marker, 'utf-8') !== digest) {
    rmSync(resolve(dir, 'pnpm-lock.yaml'), { force: true })
    // 消费侧独立安装显式走 npmjs（镜像可能缺 catalog pinned 版本），仅影响缓存目录。
    // AI 场景含 shiki 语法文件，Windows 落盘慢，安装预算放宽到 400s。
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
    writeFileSync(marker, digest, 'utf-8')
  }
  return { dir, scenario, uiTgz: hasUi ? uiTgz : undefined, aiTgz: hasAi ? aiTgz : undefined }
}

function entryImports(pkg: string, tgz: string, prefix: string): string[] {
  const manifest = readPackedManifest(tgz)
  const exports = manifest.exports as Record<string, unknown>
  const lines: string[] = []
  let index = 0
  for (const [subpath, value] of Object.entries(exports)) {
    if (typeof value !== 'object' || value === null || !('types' in value)) continue
    const specifier = subpath === '.' ? pkg : `${pkg}/${subpath.slice(2)}`
    lines.push(`import type * as _entry_${prefix}_${index} from '${specifier}'`)
    index += 1
  }
  return lines
}

const CORE_REGRESSION = [
  "import type { FitButtonProps as FitButtonPropsSub } from '@geniusmanyxh/fit-ui/button'",
  'import type {',
  '  FitButtonProps,',
  '  FitColor,',
  '  FitResolvedTheme,',
  '  FitSize,',
  '  FitTeleportProps,',
  '  FitThemeMode,',
  '  FitVariant,',
  "} from '@geniusmanyxh/fit-ui'",
  '',
  "const size: FitSize = 'md'",
  "const color: FitColor = 'primary'",
  "const variant: FitVariant = 'solid'",
  "const mode: FitThemeMode = 'system'",
  "const resolved: FitResolvedTheme = 'light'",
  "const teleport: FitTeleportProps = { 'data-fit-theme': 'light' }",
  '',
  'const valid: FitButtonProps = { size, color, variant }',
  'const validSub: FitButtonPropsSub = { size, color, variant }',
  '',
  '// @ts-expect-error 非法尺寸必须被拒绝',
  "const invalidSize: FitButtonProps = { size: 'huge' }",
  '',
  '// @ts-expect-error 非法颜色必须被拒绝',
  "const invalidColor: FitButtonProps = { color: 'purple' }",
  '',
  '// @ts-expect-error 非法变体必须被拒绝',
  "const invalidVariant: FitButtonProps = { variant: 'custom' }",
  '',
  'export { valid, validSub, mode, resolved, teleport, invalidSize, invalidColor, invalidVariant }',
  '',
].join('\n')

const AI_REGRESSION = [
  'import type {',
  '  FitAiChatProps,',
  '  FitAiMessage,',
  '  FitAiPrompt,',
  '  FitAiRole,',
  "} from '@geniusmanyxh/fit-ai'",
  '',
  "const role: FitAiRole = 'assistant'",
  "const message: FitAiMessage = { id: 'm1', role, content: '你好' }",
  "const prompt: FitAiPrompt = { id: 'p1', label: '总结', content: '请总结' }",
  'const chat: FitAiChatProps = { items: [message], prompts: [prompt] }',
  '',
  '// @ts-expect-error 非法角色必须被拒绝',
  "const invalidRole: FitAiMessage = { id: 'm2', role: 'robot', content: 'x' }",
  '',
  'export { chat, invalidRole }',
  '',
].join('\n')

const CORE_APP = [
  '<script setup lang="ts" vapor>',
  "import { FitButton } from '@geniusmanyxh/fit-ui'",
  '</script>',
  '',
  '<template>',
  '  <FitButton color="primary" size="md" variant="solid">ok</FitButton>',
  '</template>',
  '',
].join('\n')

const AI_APP = [
  '<script setup lang="ts" vapor>',
  "import { FitAiBubble } from '@geniusmanyxh/fit-ai'",
  '</script>',
  '',
  '<template>',
  `  <FitAiBubble :message="{ id: 'm1', role: 'assistant', content: '你好' }" />`,
  '</template>',
  '',
].join('\n')

const BOTH_APP = [
  '<script setup lang="ts" vapor>',
  "import { FitButton } from '@geniusmanyxh/fit-ui'",
  "import { FitAiBubble } from '@geniusmanyxh/fit-ai'",
  '</script>',
  '',
  '<template>',
  '  <FitButton color="primary">ok</FitButton>',
  `  <FitAiBubble :message="{ id: 'm1', role: 'assistant', content: '你好' }" />`,
  '</template>',
  '',
].join('\n')

/** 写入待检源码：类型回归样例（仅夹具）、全部公开入口类型导入、SFC 消费。 */
export function writeDeclarationSources(consumer: DeclarationConsumer): void {
  const { dir, scenario, uiTgz, aiTgz } = consumer
  const hasUi = scenario === 'core' || scenario === 'both'
  const hasAi = scenario === 'ai' || scenario === 'both'
  if (hasUi) writeFileSync(resolve(dir, 'src/regression-core.ts'), CORE_REGRESSION, 'utf-8')
  if (hasAi) writeFileSync(resolve(dir, 'src/regression-ai.ts'), AI_REGRESSION, 'utf-8')
  const entries: string[] = []
  if (hasUi && uiTgz) entries.push(...entryImports('@geniusmanyxh/fit-ui', uiTgz, 'ui'))
  if (hasAi && aiTgz) entries.push(...entryImports('@geniusmanyxh/fit-ai', aiTgz, 'ai'))
  writeFileSync(resolve(dir, 'src/entries.ts'), `${entries.join('\n')}\n`, 'utf-8')
  writeFileSync(
    resolve(dir, 'src/app.vue'),
    scenario === 'core' ? CORE_APP : scenario === 'ai' ? AI_APP : BOTH_APP,
    'utf-8',
  )
}

export function runConsumerVueTsc(dir: string): { status: number | null; output: string } {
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
      timeout: 200_000,
    },
  )
  return { status: result.status, output: `${result.stdout ?? ''}${result.stderr ?? ''}` }
}
