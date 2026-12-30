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
  '  FitTableColumn,',
  '  FitTableEmits,',
  '  FitTableEnhancement,',
  '  FitTableExpose,',
  '  FitTableProps,',
  '  FitTableRow,',
  '  FitTableSortState,',
  '  FitTableTreeConfig,',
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
  'interface FitTableOrderRow {',
  '  id: number',
  '  name: string',
  '  amount: number',
  '}',
  'const fitTableColumns: FitTableColumn<FitTableOrderRow>[] = [',
  "  { key: 'name', label: '名称', sortable: true, resizable: true, fixed: 'left' },",
  "  { key: 'amount', label: '金额', align: 'right', type: 'default', hidden: false },",
  "  { key: 'id', label: '编号', type: 'index' },",
  ']',
  'const fitTableTree: FitTableTreeConfig<FitTableOrderRow> = {',
  "  childrenKey: 'children',",
  "  hasChildrenKey: 'hasChildren',",
  '  lazy: true,',
  "  load: (row) => [{ id: row.id + 1, name: '子项', amount: 0 }],",
  '}',
  'const fitTableProps: FitTableProps<FitTableOrderRow> = {',
  "  data: [{ id: 1, name: '订单', amount: 10 }],",
  '  columns: fitTableColumns,',
  "  rowKey: 'id',",
  '  remoteSort: true,',
  '  selectedRowKeys: [1],',
  '  expandedRowKeys: [1],',
  '  virtual: true,',
  '  rowHeight: 40,',
  "  rowClassName: ({ row }) => (row.amount > 0 ? 'ok' : ''),",
  '  rowStyle: ({ row }) => ({ fontWeight: row.id }),',
  "  spanMethod: ({ row, column }) => (row.id > 0 && column.key === 'name' ? [1, 1] : undefined),",
  '  summaryMethod: ({ columns, data }) =>',
  "    columns.map((column) => String(data[0]?.[column.key] ?? '')),",
  '  rowExpandable: (row) => row.id > 0,',
  '  tree: fitTableTree,',
  '}',
  'const fitTableEnhancement: FitTableEnhancement = {',
  '  remoteSort: true,',
  '  selectedRowKeys: [1],',
  '  expandedRowKeys: [1],',
  '  virtual: true,',
  '  rowHeight: 40,',
  '}',
  "const fitTableDefaultColumns: FitTableColumn[] = [{ key: 'anything' }]",
  'const fitTableDefaultProps: FitTableProps = {',
  '  data: [{ anything: true }],',
  '  columns: fitTableDefaultColumns,',
  '  rowClassName: ({ row }) => String(row.anything),',
  '}',
  'const fitTableDefaultRow: FitTableRow = { anything: true }',
  'const fitTableSortState: FitTableSortState | null = null',
  'const fitTableExpose: FitTableExpose<FitTableOrderRow> = {',
  '  sort: () => {},',
  '  clearSort: () => {},',
  '  toggleRowSelection: (row) => {',
  '    void row.name',
  '  },',
  '  clearSelection: () => {},',
  '  toggleAllSelection: () => {},',
  '  setCurrentRow: (row) => {',
  '    void row?.id',
  '  },',
  '  setColumnVisible: () => {},',
  '  setColumnOrder: () => {},',
  '}',
  'function fitTableEmits(emit: FitTableEmits<FitTableOrderRow>): void {',
  "  emit('sort', 'name', 'ascending')",
  "  emit('sort-change', { prop: 'name', order: 'descending' })",
  "  emit('sort-change', null)",
  "  emit('selection-change', [{ id: 1, name: '订单', amount: 10 }])",
  "  emit('select', [], { id: 1, name: '订单', amount: 10 })",
  "  emit('select-all', [])",
  "  emit('update:selectedRowKeys', [1])",
  "  emit('expand-change', [1], { id: 1, name: '订单', amount: 10 }, true)",
  "  emit('update:expandedRowKeys', [1])",
  "  emit('column-resize', { key: 'name', width: 160 })",
  "  emit('row-click', { id: 1, name: '订单', amount: 10 }, 0)",
  '}',
  '// @ts-expect-error 列 key 必须属于行类型',
  "const fitTableInvalidColumn: FitTableColumn<FitTableOrderRow> = { key: 'missing' }",
  '// @ts-expect-error data 行类型必须匹配 FitTableOrderRow',
  "const fitTableInvalidData: FitTableProps<FitTableOrderRow> = { data: [{ id: 'x', name: '订单', amount: 1 }] }",
  '// @ts-expect-error rowClassName 回调 row 类型为 FitTableOrderRow',
  'const fitTableInvalidRowClassName: FitTableProps<FitTableOrderRow> = { rowClassName: ({ row }) => String(row.missing) }',
  '// @ts-expect-error selectable 回调 row 类型为 FitTableOrderRow',
  "const fitTableInvalidSelectable: FitTableColumn<FitTableOrderRow> = { key: 'name', selectable: (row) => row.missing === true }",
  '// @ts-expect-error tree.load 返回行类型必须匹配 FitTableOrderRow',
  "const fitTableInvalidTree: FitTableProps<FitTableOrderRow> = { tree: { load: () => [{ id: 'x', name: '订单', amount: 1 }] } }",
  '// @ts-expect-error toggleRowSelection 行类型必须为 FitTableOrderRow',
  "fitTableExpose.toggleRowSelection({ id: 'x' })",
  'function fitTableInvalidEmits(emit: FitTableEmits<FitTableOrderRow>): void {',
  '  // @ts-expect-error select 事件 row 载荷必须为 FitTableOrderRow',
  "  emit('select', [], { id: 'x' })",
  '  // @ts-expect-error sort-change 载荷必须为 FitTableSortState | null',
  "  emit('sort-change', 'name')",
  '}',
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
  '  fitTableProps,',
  '  fitTableEnhancement,',
  '  fitTableDefaultProps,',
  '  fitTableDefaultRow,',
  '  fitTableSortState,',
  '  fitTableExpose,',
  '  fitTableEmits,',
  '  fitTableInvalidColumn,',
  '  fitTableInvalidData,',
  '  fitTableInvalidRowClassName,',
  '  fitTableInvalidSelectable,',
  '  fitTableInvalidTree,',
  '  fitTableInvalidEmits,',
  '}',
  'export type { PrivateThemeSize, PrivateComposablesTeleport, PrivateSrcSize }',
  '',
].join('\n')

const AI_REGRESSION = [
  'import type {',
  '  FitAiActionItem,',
  '  FitAiActionsProps,',
  '  FitAiActionsSize,',
  '  FitAiAttachment,',
  '  FitAiAttachmentsProps,',
  '  FitAiAttachmentStatus,',
  '  FitAiChatProps,',
  '  FitAiConversation,',
  '  FitAiConversationsProps,',
  '  FitAiFeedback,',
  '  FitAiMessage,',
  '  FitAiPrompt,',
  '  FitAiRole,',
  '  FitAiSource,',
  '  FitAiSourcesProps,',
  '  FitAiSuggestionItem,',
  '  FitAiSuggestionProps,',
  '  FitAiWelcomeProps,',
  "} from '@geniusmanyxh/fit-ai'",
  '',
  "const role: FitAiRole = 'assistant'",
  "const message: FitAiMessage = { id: 'm1', role, content: '你好' }",
  "const prompt: FitAiPrompt = { id: 'p1', label: '总结', content: '请总结' }",
  'const chat: FitAiChatProps = { items: [message], prompts: [prompt] }',
  "const actionSize: FitAiActionsSize = 'md'",
  "const feedback: FitAiFeedback = 'up'",
  "const actionItem: FitAiActionItem = { id: 'share', label: '分享', danger: true }",
  'const actions: FitAiActionsProps = {',
  "  content: '你好',",
  "  feedback: 'down',",
  '  size: actionSize,',
  '  actions: [actionItem],',
  '}',
  "const source: FitAiSource = { id: 's1', title: '来源', url: 'https://example.com' }",
  'const sources: FitAiSourcesProps = { sources: [source], max: 2 }',
  "const attachmentStatus: FitAiAttachmentStatus = 'uploading'",
  "const attachment: FitAiAttachment = { id: 'a1', name: 'a.png', size: 1024, status: attachmentStatus }",
  "const attachments: FitAiAttachmentsProps = { items: [attachment], removable: true, size: 'lg' }",
  'const conversation: FitAiConversation = {',
  "  id: 'c1',",
  "  title: '会话',",
  "  group: '今天',",
  '  updatedAt: 1735600000000,',
  '  pinned: true,',
  '}',
  'const conversations: FitAiConversationsProps = {',
  '  items: [conversation],',
  "  modelValue: 'c1',",
  '  renameable: true,',
  '}',
  'const suggestionItem: FitAiSuggestionItem = {',
  "  id: 's1',",
  "  label: '推荐',",
  "  description: '说明',",
  '  disabled: false,',
  '}',
  "const suggestions: FitAiSuggestionProps = { items: [suggestionItem], size: 'lg' }",
  "const welcome: FitAiWelcomeProps = { title: '标题', description: '描述' }",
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
  '// @ts-expect-error 非法反馈方向必须被拒绝',
  "const invalidFeedback: FitAiActionsProps = { feedback: 'sideways' }",
  '',
  '// @ts-expect-error 缺少 sources 必须被拒绝',
  'const invalidSources: FitAiSourcesProps = {}',
  '',
  '// @ts-expect-error 非法附件状态必须被拒绝',
  "const invalidAttachment: FitAiAttachment = { id: 'a2', name: 'x', status: 'paused' }",
  '',
  '// @ts-expect-error 缺少 items 必须被拒绝',
  'const invalidAttachments: FitAiAttachmentsProps = {}',
  '',
  '// @ts-expect-error 缺少 title 必须被拒绝',
  "const invalidConversation: FitAiConversation = { id: 'c2' }",
  '',
  '// @ts-expect-error 缺少 items 必须被拒绝',
  'const invalidConversations: FitAiConversationsProps = {}',
  '',
  '// @ts-expect-error 缺少 items 必须被拒绝',
  'const invalidSuggestions: FitAiSuggestionProps = {}',
  '',
  '// @ts-expect-error 非法尺寸必须被拒绝',
  "const invalidSuggestionSize: FitAiSuggestionProps = { items: [suggestionItem], size: 'xl' }",
  '',
  'export {',
  '  actions,',
  '  attachments,',
  '  chat,',
  '  conversations,',
  '  feedback,',
  '  invalidAttachment,',
  '  invalidAttachments,',
  '  invalidChat,',
  '  invalidConversation,',
  '  invalidConversations,',
  '  invalidFeedback,',
  '  invalidMessage,',
  '  invalidRole,',
  '  invalidSources,',
  '  invalidSuggestionSize,',
  '  invalidSuggestions,',
  '  suggestions,',
  '  sources,',
  '  welcome,',
  '}',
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
  "import { FitAiActions, FitAiAttachments, FitAiBubble, FitAiConversations, FitAiSources, FitAiSuggestion, FitAiWelcome } from '@geniusmanyxh/fit-ai'",
  '</script>',
  '',
  '<template>',
  `  <FitAiBubble :message="{ id: 'm1', role: 'assistant', content: '你好' }" />`,
  '  <FitAiActions content="你好" />',
  `  <FitAiSources :sources="[{ id: 's1', title: '来源' }]" />`,
  `  <FitAiAttachments :items="[{ id: 'a1', name: 'a.png', status: 'done' }]" />`,
  `  <FitAiConversations :items="[{ id: 'c1', title: '会话' }]" />`,
  '  <FitAiWelcome title="欢迎" description="描述" />',
  `  <FitAiSuggestion :items="[{ id: 's1', label: '推荐' }]" />`,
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
