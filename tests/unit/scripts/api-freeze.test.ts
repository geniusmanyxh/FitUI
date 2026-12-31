// R02 公开 API 冻结清单与变更对比检查单测：基线一致性、排序/稳定性/无绝对路径与时间戳、
// 差异检测正反例（新增/删除/改名/类型/必填/默认值/slot/expose/导出/类型定义/版本忽略），
// 以及临时源码副本上的真实改动触发 CLI 非零退出与 --write 重建基线。
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import {
  FREEZE_RELATIVE_PATH,
  SCHEMA_VERSION,
  buildFreezeSnapshot,
  compareFreeze,
  formatDiffs,
  main,
  serializeFreeze,
  summarizeFreeze,
  type FreezeComponent,
  type FreezePackage,
  type FreezeSnapshot,
} from '../../../scripts/check-api-freeze.mjs'
import { runCli, v2Root } from '../../package/helpers'

const silentLogger = { log: () => {}, error: () => {} }
const baselinePath = resolve(v2Root, FREEZE_RELATIVE_PATH)
// 全量源码快照与 spawn CLI 子进程用例在机器负载高或 coverage 插桩时可能超过
// vitest 默认 5,000ms；显式放宽到 30,000ms，断言、输入与期望保持不变。
const SNAPSHOT_CLI_TIMEOUT = 30_000

function readBaseline(): FreezeSnapshot {
  return JSON.parse(readFileSync(baselinePath, 'utf-8')) as FreezeSnapshot
}

function cloneBaseline(): FreezeSnapshot {
  return structuredClone(readBaseline())
}

function packageOf(snapshot: FreezeSnapshot, name: string): FreezePackage {
  const pkg = snapshot.packages[name]
  if (!pkg) throw new Error(`缺少 ${name} 包`)
  return pkg
}

function uiPackage(snapshot: FreezeSnapshot) {
  return packageOf(snapshot, '@geniusmanyxh/fit-ui')
}

function aiPackage(snapshot: FreezeSnapshot) {
  return packageOf(snapshot, '@geniusmanyxh/fit-ai')
}

function componentOf(snapshot: FreezeSnapshot, name: string): FreezeComponent {
  const comp = uiPackage(snapshot).components[name] ?? aiPackage(snapshot).components[name]
  if (!comp) throw new Error(`缺少组件 ${name}`)
  return comp
}

function diffMessages(snapshot: FreezeSnapshot): string[] {
  const result = compareFreeze(readBaseline(), snapshot)
  expect(result.ok).toBe(false)
  return formatDiffs(result.diffs).split('\n')
}

const tempRoots: string[] = []

afterAll(() => {
  for (const dir of tempRoots.splice(0)) {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
  }
})

describe('冻结基线结构与一致性', () => {
  it(
    '当前源码生成的快照与已提交基线完全一致（无变化通过）',
    { timeout: SNAPSHOT_CLI_TIMEOUT },
    () => {
      const baseline = readBaseline()
      const current = buildFreezeSnapshot(v2Root)
      expect(current).toEqual(baseline)
      expect(compareFreeze(baseline, current)).toEqual({ ok: true, diffs: [] })
      expect(current.schemaVersion).toBe(SCHEMA_VERSION)
      expect(serializeFreeze(baseline)).toBe(readFileSync(baselinePath, 'utf-8'))
    },
  )

  it('覆盖 manifest 全部组件目录与公开组件名，包级导出与 package.json 一致', () => {
    const baseline = readBaseline()
    expect(Object.keys(baseline.packages)).toEqual(['@geniusmanyxh/fit-ai', '@geniusmanyxh/fit-ui'])
    for (const [kind, pkgName] of [
      ['ui', '@geniusmanyxh/fit-ui'],
      ['ai', '@geniusmanyxh/fit-ai'],
    ] as const) {
      const pkg = packageOf(baseline, pkgName)
      const manifest = JSON.parse(
        readFileSync(resolve(v2Root, `packages/${kind}/src/generated/manifest.json`), 'utf-8'),
      ) as { components: { name: string; dir: string; exports: string[] }[] }
      const pkgJson = JSON.parse(
        readFileSync(resolve(v2Root, `packages/${kind}/package.json`), 'utf-8'),
      ) as { version: string; exports: Record<string, unknown> }
      expect(pkg.version).toBe(pkgJson.version)
      expect(pkg.exports).toEqual(Object.keys(pkgJson.exports).sort())
      expect(Object.keys(pkg.components)).toEqual(Object.keys(pkg.components).sort())
      expect(pkg.types).toEqual([...pkg.types].sort())
      expect(Object.keys(pkg.typeDefinitions)).toEqual(pkg.types)
      expect(pkg.values).toEqual([...pkg.values].sort())
      for (const entry of manifest.components) {
        expect(pkg.components[entry.name], `${pkgName} 缺少 ${entry.name}`).toBeDefined()
        expect(pkg.components[entry.name]?.subpath).toBe(`./${entry.dir}`)
        expect(pkg.exports).toContain(`./${entry.dir}`)
        expect(pkg.exports).toContain(`./${entry.dir}/style.css`)
      }
      for (const [name, component] of Object.entries(pkg.components)) {
        expect(component.subpath, name).toMatch(/^\.\//)
        expect(
          component.props.map((item) => item.name),
          name,
        ).toEqual(component.props.map((item) => item.name).sort())
        expect(
          component.events.map((item) => item.name),
          name,
        ).toEqual(component.events.map((item) => item.name).sort())
        expect(
          component.slots.map((item) => item.name),
          name,
        ).toEqual(component.slots.map((item) => item.name).sort())
        expect(
          component.exposes.map((item) => item.name),
          name,
        ).toEqual(component.exposes.map((item) => item.name).sort())
        for (const prop of component.props) {
          expect(typeof prop.type, `${name}.${prop.name}`).toBe('string')
          expect(prop.type.length, `${name}.${prop.name}`).toBeGreaterThan(0)
          expect(typeof prop.required, `${name}.${prop.name}`).toBe('boolean')
          expect(
            prop.default === null || typeof prop.default === 'string',
            `${name}.${prop.name}`,
          ).toBe(true)
        }
      }
    }
    expect(Object.keys(uiPackage(baseline).components).length).toBeGreaterThanOrEqual(41)
    expect(uiPackage(baseline).components.FitButtonGroup).toBeDefined()
    expect(uiPackage(baseline).components.FitTable).toBeDefined()
    expect(Object.keys(aiPackage(baseline).components).length).toBeGreaterThanOrEqual(7)
    expect(aiPackage(baseline).components.FitAiChat).toBeDefined()
    expect(aiPackage(baseline).components.FitAiConfigProvider).toBeDefined()
    expect(uiPackage(baseline).types).toContain('FitButtonProps')
    expect(uiPackage(baseline).types).toContain('FitLocaleMessages')
    expect(uiPackage(baseline).types).toContain('FitResolverResult')
    expect(aiPackage(baseline).types).toContain('FitAiMessage')
    expect(aiPackage(baseline).types).toContain('FitAiLocaleMessages')
    expect(aiPackage(baseline).types).toContain('FitResolverResult')
  })

  it('组件成员与源码一致（props 类型/必填/默认值、events 载荷、slots、exposes）', () => {
    const baseline = readBaseline()
    const button = componentOf(baseline, 'FitButton')
    expect(button.subpath).toBe('./button')
    expect(button.props.map((item) => item.name)).toEqual([
      'block',
      'color',
      'dashed',
      'disabled',
      'loading',
      'size',
      'type',
      'variant',
    ])
    const buttonSize = button.props.find((item) => item.name === 'size')
    expect(buttonSize).toEqual({ name: 'size', type: 'FitSize', required: false, default: 'md' })
    const buttonType = button.props.find((item) => item.name === 'type')
    expect(buttonType?.type).toBe("'button' | 'submit' | 'reset'")
    expect(buttonType?.default).toBe("'button'")
    const buttonDisabled = button.props.find((item) => item.name === 'disabled')
    expect(buttonDisabled?.default).toBe('undefined')
    expect(button.events).toEqual([{ name: 'click', payload: 'event: MouseEvent' }])
    expect(button.slots).toEqual([
      { name: 'default', props: '' },
      { name: 'icon', props: '' },
    ])
    expect(button.exposes.map((item) => item.name)).toEqual(['blur', 'focus'])
    expect(button.exposes.find((item) => item.name === 'focus')?.signature).toBe('() => ...')

    const table = componentOf(baseline, 'FitTable')
    const tableEvents = new Map(table.events.map((item) => [item.name, item.payload]))
    expect(tableEvents.get('sort-change')).toBe('state: FitTableSortState | null')
    expect(tableEvents.get('update:selectedRowKeys')).toBe('keys: (string | number)[]')
    expect(tableEvents.get('cell-click')).toBe(
      'row: Row, column: FitTableColumn<Row>, value: unknown, event: MouseEvent',
    )
    const tableSlots = new Map(table.slots.map((item) => [item.name, item.props]))
    expect(tableSlots.get('default')).toBe('column, index, row')
    expect(tableSlots.get('header')).toBe('column, index')
    expect(tableSlots.get('summary')).toBe('column, columns, data')
    expect(tableSlots.get('empty')).toBe('')
    const tableProps = new Map(table.props.map((item) => [item.name, item]))
    expect(tableProps.get('rowStyle')?.type).toContain('Record<string, string | number>')
    expect(tableProps.get('spanMethod')?.type).toContain('FitTableSpan')
    expect(tableProps.get('remoteSort')).toEqual({
      name: 'remoteSort',
      type: 'boolean',
      required: false,
      default: 'false',
    })
    expect(table.exposes.map((item) => item.name)).toEqual([
      'clearSelection',
      'clearSort',
      'setColumnOrder',
      'setColumnVisible',
      'setCurrentRow',
      'sort',
      'toggleAllSelection',
      'toggleRowSelection',
    ])
    expect(table.exposes.find((item) => item.name === 'sort')?.signature).toBe(
      '(prop: string, order: FitTableSortOrder) => ...',
    )

    const pagination = componentOf(baseline, 'FitPagination')
    expect(pagination.props.find((item) => item.name === 'currentPage')).toEqual({
      name: 'currentPage',
      type: 'number',
      required: false,
      default: '1',
    })
    expect(pagination.props.find((item) => item.name === 'pageSize')).toEqual({
      name: 'pageSize',
      type: 'number',
      required: false,
      default: '10',
    })
    const paginationEvents = new Map(pagination.events.map((item) => [item.name, item.payload]))
    expect(paginationEvents.get('update:currentPage')).toBe('value: number')
    expect(paginationEvents.get('update:pageSize')).toBe('value: number')
    expect(paginationEvents.get('size-change')).toBe('currentPage: number, pageSize: number')
    expect(pagination.exposes.map((item) => item.name)).toEqual(['handleNext', 'handlePrev'])

    const chat = componentOf(baseline, 'FitAiChat')
    expect(chat.subpath).toBe('./chat')
    expect(chat.props.find((item) => item.name === 'items')).toEqual({
      name: 'items',
      type: 'FitAiMessage[]',
      required: false,
      default: 'undefined',
    })
    const chatEvents = new Map(chat.events.map((item) => [item.name, item.payload]))
    expect(chatEvents.get('prompt-select')).toBe('item: FitAiPrompt')
    expect(chatEvents.get('update:modelValue')).toBe('value: string')
    expect(chat.slots.map((item) => item.name)).toEqual(
      expect.arrayContaining(['default', 'messages', 'prompts', 'sender']),
    )
    const bubble = componentOf(baseline, 'FitAiBubble')
    expect(bubble.props.find((item) => item.name === 'message')).toEqual({
      name: 'message',
      type: 'FitAiMessage',
      required: true,
      default: null,
    })
    const aiProvider = componentOf(baseline, 'FitAiConfigProvider')
    expect(aiProvider.subpath).toBe('./chat')
    expect(aiProvider.props.find((item) => item.name === 'locale')?.default).toBe('zh-CN')

    const configProvider = componentOf(baseline, 'FitConfigProvider')
    expect(configProvider.props.find((item) => item.name === 'theme')?.type).toBe('FitThemeMode')
    expect(configProvider.props.find((item) => item.name === 'storageKey')?.default).toBe(
      'fit-theme',
    )
  })

  it('冻结清单稳定排序、无时间戳、无本机绝对路径、UTF-8/LF', () => {
    const raw = readFileSync(baselinePath, 'utf-8')
    expect(raw.endsWith('\n')).toBe(true)
    expect(raw.includes('\r\n')).toBe(false)
    expect(raw).not.toContain(v2Root)
    expect(raw.replace(/\\/g, '/')).not.toContain('F:/CodeSpace')
    expect(raw).not.toMatch(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/)
    const parsed = JSON.parse(raw) as FreezeSnapshot
    const visit = (value: unknown): void => {
      if (Array.isArray(value)) {
        value.forEach(visit)
        return
      }
      if (!value || typeof value !== 'object') return
      for (const [key, child] of Object.entries(value)) {
        expect(key).not.toMatch(/^(timestamp|generatedAt|updatedAt|createdAt)$/i)
        visit(child)
      }
    }
    visit(parsed)
    expect(serializeFreeze(parsed)).toBe(raw)
    expect(summarizeFreeze(parsed)).toContain('@geniusmanyxh/fit-ui')
    expect(summarizeFreeze(parsed)).toContain('@geniusmanyxh/fit-ai')
  })
})

describe('差异检测正反例', () => {
  it('仅版本号变化不触发失败（R09 升版本兼容）', () => {
    const snapshot = cloneBaseline()
    uiPackage(snapshot).version = '2.0.0-rc.1'
    aiPackage(snapshot).version = '1.0.0-rc.1'
    expect(compareFreeze(readBaseline(), snapshot)).toEqual({ ok: true, diffs: [] })
  })

  it('新增 prop 被检出', () => {
    const snapshot = cloneBaseline()
    uiPackage(snapshot).components.FitButton?.props.push({
      name: 'tone',
      type: 'string',
      required: false,
      default: null,
    })
    uiPackage(snapshot).components.FitButton?.props.sort((a, b) => (a.name < b.name ? -1 : 1))
    const messages = diffMessages(snapshot)
    expect(messages.some((line) => line.includes('新增 prop tone: string'))).toBe(true)
  })

  it('删除 prop / 删除 event 被检出', () => {
    const snapshot = cloneBaseline()
    const button = uiPackage(snapshot).components.FitButton
    if (!button) throw new Error('缺少 FitButton')
    button.props = button.props.filter((item) => item.name !== 'block')
    button.events = button.events.filter((item) => item.name !== 'click')
    const messages = diffMessages(snapshot)
    expect(messages.some((line) => line.includes('删除 prop block'))).toBe(true)
    expect(messages.some((line) => line.includes('删除事件 click'))).toBe(true)
  })

  it('prop 类型 / 必填 / 默认值变化被检出', () => {
    const snapshot = cloneBaseline()
    const button = uiPackage(snapshot).components.FitButton
    const size = button?.props.find((item) => item.name === 'size')
    if (!size) throw new Error('缺少 FitButton.size')
    size.type = 'string'
    size.required = true
    size.default = 'lg'
    const messages = diffMessages(snapshot)
    expect(
      messages.some((line) => line.includes('FitButton.size 类型变化: FitSize → string')),
    ).toBe(true)
    expect(messages.some((line) => line.includes('FitButton.size 必填变化: false → true'))).toBe(
      true,
    )
    expect(messages.some((line) => line.includes('FitButton.size 默认值变化: md → lg'))).toBe(true)
  })

  it('event 载荷变化 / slot 变化 / expose 变化被检出', () => {
    const snapshot = cloneBaseline()
    const button = uiPackage(snapshot).components.FitButton
    const table = uiPackage(snapshot).components.FitTable
    if (!button || !table) throw new Error('缺少组件')
    const click = button.events.find((item) => item.name === 'click')
    if (click) click.payload = 'event: Event'
    const defaultSlot = table.slots.find((item) => item.name === 'default')
    if (defaultSlot) defaultSlot.props = 'row'
    const sortExpose = table.exposes.find((item) => item.name === 'sort')
    if (sortExpose) sortExpose.signature = '(prop: string) => ...'
    table.exposes = table.exposes.filter((item) => item.name !== 'clearSort')
    const messages = diffMessages(snapshot)
    expect(
      messages.some((line) => line.includes('事件载荷变化: event: MouseEvent → event: Event')),
    ).toBe(true)
    expect(
      messages.some((line) => line.includes('插槽 props 变化: column, index, row → row')),
    ).toBe(true)
    expect(messages.some((line) => line.includes('expose 签名变化'))).toBe(true)
    expect(messages.some((line) => line.includes('删除 expose clearSort'))).toBe(true)
  })

  it('组件新增 / 删除 / 改名被检出（同子路径改名显式标注）', () => {
    const snapshot = cloneBaseline()
    const ui = uiPackage(snapshot)
    const button = ui.components.FitButton
    if (!button) throw new Error('缺少 FitButton')
    delete ui.components.FitButton
    ui.components.FitButtonNext = button
    const renamed = diffMessages(snapshot)
    expect(renamed.some((line) => line.includes('组件改名 FitButton → FitButtonNext'))).toBe(true)

    const removed = cloneBaseline()
    delete uiPackage(removed).components.FitAlert
    expect(diffMessages(removed).some((line) => line.includes('删除组件 FitAlert'))).toBe(true)

    const added = cloneBaseline()
    uiPackage(added).components.FitNewThing = {
      subpath: './new-thing',
      props: [],
      events: [],
      slots: [],
      exposes: [],
    }
    expect(diffMessages(added).some((line) => line.includes('新增组件 FitNewThing'))).toBe(true)
  })

  it('包级导出 / 公开类型 / 类型定义 / 公开值导出变化被检出', () => {
    const snapshot = cloneBaseline()
    const ui = uiPackage(snapshot)
    ui.exports = ui.exports.filter((item) => item !== './full')
    ui.exports.push('./extra')
    ui.types.push('FitExtraType')
    ui.typeDefinitions.FitExtraType = 'type FitExtraType = string'
    ui.typeDefinitions.FitSize = "type FitSize = 'sm' | 'md' | 'lg' | 'xl'"
    ui.values = ui.values.filter((item) => item !== 'useMessage')
    const messages = diffMessages(snapshot)
    expect(messages.some((line) => line.includes('删除包级导出 ./full'))).toBe(true)
    expect(messages.some((line) => line.includes('新增包级导出 ./extra'))).toBe(true)
    expect(messages.some((line) => line.includes('新增公开类型 FitExtraType'))).toBe(true)
    expect(messages.some((line) => line.includes('公开类型 FitSize 定义变化'))).toBe(true)
    expect(messages.some((line) => line.includes('删除公开值导出 useMessage'))).toBe(true)
  })
})

describe('CLI 与临时源码副本真实差异', () => {
  let tempRoot = ''

  beforeAll(() => {
    tempRoot = mkdtempSync(resolve(tmpdir(), 'fitui-r02-freeze-'))
    tempRoots.push(tempRoot)
    for (const kind of ['ui', 'ai']) {
      const pkgDir = resolve(tempRoot, 'packages', kind)
      mkdirSync(pkgDir, { recursive: true })
      cpSync(resolve(v2Root, 'packages', kind, 'src'), resolve(pkgDir, 'src'), { recursive: true })
      cpSync(resolve(v2Root, 'packages', kind, 'package.json'), resolve(pkgDir, 'package.json'))
    }
    mkdirSync(resolve(tempRoot, 'docs/superpowers/api'), { recursive: true })
    cpSync(baselinePath, resolve(tempRoot, FREEZE_RELATIVE_PATH))
  })

  function withTempMutation(
    relativePath: string,
    transform: (source: string) => string,
    run: () => void,
  ): void {
    const file = resolve(tempRoot, relativePath)
    const original = readFileSync(file, 'utf-8')
    const mutated = transform(original)
    expect(mutated, `变更未命中 ${relativePath}`).not.toBe(original)
    writeFileSync(file, mutated, 'utf-8')
    try {
      run()
    } finally {
      writeFileSync(file, original, 'utf-8')
    }
  }

  it('仓库当前源码通过 CLI 退出 0；--help 正常', { timeout: SNAPSHOT_CLI_TIMEOUT }, () => {
    const pass = runCli('scripts/check-api-freeze.mjs', [])
    expect(pass.status).toBe(0)
    expect(pass.stdout).toContain('基线一致')
    expect(pass.stdout).toContain('差异 0')
    const help = runCli('scripts/check-api-freeze.mjs', ['--help'])
    expect(help.status).toBe(0)
    expect(help.stdout).toContain('--write')
  })

  it(
    '临时副本修改默认值：快照检出 prop-default 且 CLI 非零退出',
    { timeout: SNAPSHOT_CLI_TIMEOUT },
    () => {
      withTempMutation(
        'packages/ui/src/button/button.vue',
        (source) => source.replace("type = 'button'", "type = 'submit'"),
        () => {
          const current = buildFreezeSnapshot(tempRoot)
          const result = compareFreeze(readBaseline(), current)
          expect(result.ok).toBe(false)
          expect(formatDiffs(result.diffs)).toContain(
            "FitButton.type 默认值变化: 'button' → 'submit'",
          )
          const cli = runCli('scripts/check-api-freeze.mjs', [`--root=${tempRoot}`])
          expect(cli.status).toBe(1)
          expect(cli.stderr).toContain('FitButton.type 默认值变化')
          const direct = main([`--root=${tempRoot}`], { root: tempRoot, logger: silentLogger })
          expect(direct).toBe(1)
        },
      )
    },
  )

  it(
    '临时副本修改 prop 类型 / 新增 prop / 删除 event 均被检出',
    { timeout: SNAPSHOT_CLI_TIMEOUT },
    () => {
      withTempMutation(
        'packages/ui/src/button/types.ts',
        (source) =>
          source
            .replace('  size?: FitSize\n', "  size?: 'sm' | 'md' | 'lg'\n")
            .replace(
              '  dashed?: boolean\n',
              '  dashed?: boolean\n  /** 新增音色。 */\n  tone?: string\n',
            ),
        () => {
          const current = buildFreezeSnapshot(tempRoot)
          const result = compareFreeze(readBaseline(), current)
          expect(result.ok).toBe(false)
          const text = formatDiffs(result.diffs)
          expect(text).toContain("FitButton.size 类型变化: FitSize → 'sm' | 'md' | 'lg'")
          expect(text).toContain('FitButton 新增 prop tone: string')
        },
      )
      withTempMutation(
        'packages/ui/src/button/button.vue',
        (source) =>
          source.replace('defineEmits<{ click: [event: MouseEvent] }>()', 'defineEmits<{}>()'),
        () => {
          const current = buildFreezeSnapshot(tempRoot)
          const text = formatDiffs(compareFreeze(readBaseline(), current).diffs)
          expect(text).toContain('FitButton 删除事件 click')
        },
      )
    },
  )

  it(
    '临时副本 --write 重建基线后对比通过，且不修改仓库基线',
    { timeout: SNAPSHOT_CLI_TIMEOUT },
    () => {
      const tempBaseline = resolve(tempRoot, FREEZE_RELATIVE_PATH)
      const originalBaseline = readFileSync(tempBaseline, 'utf-8')
      try {
        withTempMutation(
          'packages/ui/src/button/button.vue',
          (source) => source.replace("type = 'button'", "type = 'submit'"),
          () => {
            const written = main(['--write', `--root=${tempRoot}`], {
              root: tempRoot,
              logger: silentLogger,
            })
            expect(written).toBe(0)
            expect(readFileSync(tempBaseline, 'utf-8')).toContain('"default": "\'submit\'"')
            const current = buildFreezeSnapshot(tempRoot)
            expect(compareFreeze(readBaseline(), current).ok).toBe(false)
            const updated = JSON.parse(readFileSync(tempBaseline, 'utf-8')) as FreezeSnapshot
            expect(compareFreeze(updated, current)).toEqual({ ok: true, diffs: [] })
          },
        )
      } finally {
        writeFileSync(tempBaseline, originalBaseline, 'utf-8')
        expect(readFileSync(baselinePath, 'utf-8')).toBe(originalBaseline)
      }
    },
  )

  it('基线缺失时 CLI 非零退出并提示使用 --write', { timeout: SNAPSHOT_CLI_TIMEOUT }, () => {
    const emptyRoot = mkdtempSync(resolve(tmpdir(), 'fitui-r02-empty-'))
    tempRoots.push(emptyRoot)
    expect(existsSync(resolve(emptyRoot, FREEZE_RELATIVE_PATH))).toBe(false)
    const cli = runCli('scripts/check-api-freeze.mjs', [`--root=${emptyRoot}`])
    expect(cli.status).toBe(1)
    expect(cli.stderr).toContain('--write')
  })
})
