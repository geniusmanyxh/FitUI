// U01/U05 发布声明消费夹具：真实 tarball（pnpm pack）安装到仓库外独立消费项目，
// 统一 strict:true + skipLibCheck:false，覆盖 Core 单独 / AI 单独 / 两包共同三种场景。
import { spawnSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { ensurePacked } from '../treeshake/real-consumer'
import { readPackedManifest } from './consumer'
import { consumerEnv, ensureConsumerFixture } from './consumer-fixture'

export type DeclarationScenario = 'core' | 'ai' | 'both'

export interface DeclarationConsumer {
  dir: string
  scenario: DeclarationScenario
  uiTgz?: string
  aiTgz?: string
}

const TSCONFIG = `${JSON.stringify(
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
)}\n`

export function ensureDeclarationConsumer(scenario: DeclarationScenario): DeclarationConsumer {
  const { uiTgz, aiTgz } = ensurePacked()
  const hasUi = scenario === 'core' || scenario === 'both'
  const hasAi = scenario === 'ai' || scenario === 'both'
  const dependencies: Record<string, string> = { vue: '3.6.0-rc.20' }
  const tarballs: Record<string, string> = {}
  if (hasUi) {
    dependencies['@geniusmanyxh/fit-ui'] = 'file:./fit-ui.tgz'
    tarballs['fit-ui.tgz'] = uiTgz
  }
  if (hasAi) {
    dependencies['@geniusmanyxh/fit-ai'] = 'file:./fit-ai.tgz'
    tarballs['fit-ai.tgz'] = aiTgz
  }
  const fixture = ensureConsumerFixture({
    cacheKey: `declarations/${scenario}`,
    name: `consumer-u05-${scenario}`,
    dependencies,
    devDependencies: {
      '@types/node': '24.19.5',
      typescript: '5.9.3',
      vite: '8.4.5',
      'vue-tsc': '3.4.4',
    },
    files: { 'tsconfig.json': TSCONFIG },
    tarballs,
    installTimeout: 400_000,
  })
  const consumer: DeclarationConsumer = {
    dir: fixture.dir,
    scenario,
    uiTgz: hasUi ? uiTgz : undefined,
    aiTgz: hasAi ? aiTgz : undefined,
  }
  writeDeclarationSources(consumer)
  return consumer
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
  '// @ts-expect-error 私有内部包不可解析',
  "type PrivateThemeSize = import('@fit-internal/theme').FitSize",
  '// @ts-expect-error 私有内部包不可解析',
  "type PrivateComposablesTeleport = import('@fit-internal/composables').FitTeleportProps",
  '// @ts-expect-error 未公开源码子路径不可解析',
  "type PrivateSrcSize = import('@geniusmanyxh/fit-ui/src/theme').FitSize",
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
  '// @ts-expect-error 非法主题模式必须被拒绝',
  "const invalidMode: FitThemeMode = 'auto'",
  '',
  '// @ts-expect-error 非法解析主题必须被拒绝',
  "const invalidResolved: FitResolvedTheme = 'system'",
  '',
  '// @ts-expect-error 缺少 data-fit-theme 必须被拒绝',
  'const invalidTeleport: FitTeleportProps = {}',
  '',
  'export {',
  '  valid,',
  '  validSub,',
  '  mode,',
  '  resolved,',
  '  teleport,',
  '  invalidSize,',
  '  invalidColor,',
  '  invalidVariant,',
  '  invalidMode,',
  '  invalidResolved,',
  '  invalidTeleport,',
  '}',
  'export type { PrivateThemeSize, PrivateComposablesTeleport, PrivateSrcSize }',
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
  '// @ts-expect-error 非法 items 必须被拒绝',
  "const invalidChat: FitAiChatProps = { items: 'x' }",
  '',
  '// @ts-expect-error 缺少 content 必须被拒绝',
  "const invalidMessage: FitAiMessage = { id: 'm3', role: 'user' }",
  '',
  'export { chat, invalidRole, invalidChat, invalidMessage }',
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
  mkdirSync(resolve(dir, 'src'), { recursive: true })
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
      env: consumerEnv({ NODE_ENV: 'production' }),
      timeout: 200_000,
    },
  )
  return { status: result.status, output: `${result.stdout ?? ''}${result.stderr ?? ''}` }
}
