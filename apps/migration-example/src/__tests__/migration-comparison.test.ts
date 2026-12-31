// R05 迁移参考应用：迁移对照与样式契约数据单测（结构完整、主题覆盖、与迁移指南事实一致）。
import { describe, expect, it } from 'vitest'
import { MIGRATION_ITEMS, STYLE_CONTRACTS } from '../data/migration-comparison'

const REQUIRED_ITEM_IDS = [
  'vapor-entry',
  'prefix-import',
  'props-variants',
  'form-validation',
  'table-shallow',
  'overlay-message',
  'theme-provider',
  'style-contract',
]

function itemById(id: string) {
  const item = MIGRATION_ITEMS.find((entry) => entry.id === id)
  if (!item) throw new Error(`缺少迁移对照项：${id}`)
  return item
}

describe('迁移对照数据：结构完整性', () => {
  it('至少 8 项且 id 唯一，覆盖组件前缀/导入路径/样式引入/属性事件/Vapor/表格/主题/浮层消息', () => {
    expect(MIGRATION_ITEMS.length).toBeGreaterThanOrEqual(8)
    expect(new Set(MIGRATION_ITEMS.map((item) => item.id)).size).toBe(MIGRATION_ITEMS.length)
    for (const id of REQUIRED_ITEM_IDS) {
      expect(
        MIGRATION_ITEMS.some((item) => item.id === id),
        id,
      ).toBe(true)
    }
  })

  it('每项均含分类、标题、摘要、1.x/2.0 代码与至少两条改动点', () => {
    for (const item of MIGRATION_ITEMS) {
      expect(item.category.trim(), item.id).not.toBe('')
      expect(item.title.trim(), item.id).not.toBe('')
      expect(item.summary.trim(), item.id).not.toBe('')
      expect(item.oldCode.trim(), item.id).not.toBe('')
      expect(item.newCode.trim(), item.id).not.toBe('')
      expect(item.oldCode, item.id).not.toBe(item.newCode)
      expect(item.changes.length, item.id).toBeGreaterThanOrEqual(2)
      for (const change of item.changes) expect(change.trim(), item.id).not.toBe('')
    }
  })
})

describe('迁移对照数据：与 RC.1 迁移事实一致', () => {
  it('Vapor 入口：createApp → createVaporApp，声明 Vapor 约束', () => {
    const item = itemById('vapor-entry')
    expect(item.oldCode).toContain('createApp(')
    expect(item.newCode).toContain('createVaporApp(')
    const changes = item.changes.join('\n')
    expect(changes).toContain('<script setup lang="ts" vapor>')
    expect(changes).toContain('getCurrentInstance')
    expect(changes).toContain('h()')
    expect(changes).toContain('globalProperties')
  })

  it('组件前缀与导入：F* → Fit*、FModal → FitDialog、子路径与根入口 /style', () => {
    const item = itemById('prefix-import')
    expect(item.oldCode).toContain('FButton')
    expect(item.oldCode).toContain("import '@geniusmanyxh/fit-ui/style.css'")
    expect(item.newCode).toContain("from '@geniusmanyxh/fit-ui/button'")
    expect(item.newCode).toContain("from '@geniusmanyxh/fit-ui/dialog'")
    const changes = item.changes.join('\n')
    expect(changes).toContain('FModal → FitDialog')
    expect(changes).toContain('FToolTip → FitTooltip')
    expect(changes).toContain("import '@geniusmanyxh/fit-ui/style'")
    expect(changes).toContain('@geniusmanyxh/fit-ui/vite')
    expect(changes).toContain('@geniusmanyxh/fit-ui/theme')
  })

  it('属性与词表：color / variant / size 词表与 Select 勘误', () => {
    const item = itemById('props-variants')
    expect(item.newCode).toContain('color="primary"')
    expect(item.newCode).toContain('variant="outline"')
    expect(item.newCode).toContain('size="sm"')
    expect(item.newCode).toContain('size="md"')
    expect(item.newCode).toContain('color="neutral"')
    expect(item.newCode).toContain('variant="solid"')
    const changes = item.changes.join('\n')
    expect(changes).toContain('type → color')
    expect(changes).toContain('plain → variant="outline"')
    expect(changes).toContain('small / medium / large → sm / md / lg')
    expect(changes).toContain('remote')
    expect(changes).toContain('loading')
    expect(changes).toContain('remoteMethod')
    expect(changes).toContain('String(value)')
  })

  it('表单校验：FitForm/FitFormItem、规则引擎变更与 CheckboxGroup aria-label', () => {
    const item = itemById('form-validation')
    expect(item.oldCode).toContain('FForm')
    expect(item.oldCode).toContain('label="权限"')
    expect(item.newCode).toContain('FitForm')
    expect(item.newCode).toContain('aria-label="权限"')
    expect(item.newCode).toContain('<script setup lang="ts" vapor>')
    const changes = item.changes.join('\n')
    expect(changes).toContain('enum / hex')
    expect(changes).toContain('resetFields')
    expect(changes).toContain('validateEvent')
    expect(changes).toContain('role="alert"')
  })

  it('Table 浅层响应式：cell 插槽 → 默认插槽、整体替换数组、rowKey 收紧与 sort-change', () => {
    const item = itemById('table-shallow')
    expect(item.oldCode).toContain('#cell')
    expect(item.newCode).toContain('#default')
    expect(item.newCode).toContain('rows.value = rows.value.map')
    const changes = item.changes.join('\n')
    expect(changes).toContain('浅响应式')
    expect(changes).toContain('整体替换数组引用')
    expect(changes).toContain('rowKey')
    expect(changes).toContain('sort-change')
    expect(changes).toContain('selection-change')
  })

  it('浮层与消息：v-model:open、close(reason)、FitMessageHost 与 duration: 0', () => {
    const item = itemById('overlay-message')
    expect(item.oldCode).toContain('FModal')
    expect(item.oldCode).toContain('FDrawer')
    expect(item.oldCode).toContain("duration: 'notime'")
    expect(item.newCode).toContain('v-model:open')
    expect(item.newCode).toContain('FitMessageHost')
    expect(item.newCode).toContain('duration: 0')
    expect(item.newCode).toContain('danger(')
    const changes = item.changes.join('\n')
    expect(changes).toContain('v-model:open')
    expect(changes).toContain('close(reason)')
    expect(changes).toContain('msg → content')
    expect(changes).toContain('dangerouslyUseHTMLString')
  })

  it('主题与样式契约：FitConfigProvider、data-fit-theme、.fit-* / --fit-* 与三种引入方式', () => {
    const theme = itemById('theme-provider')
    expect(theme.newCode).toContain('FitConfigProvider')
    expect(theme.newCode).toContain('storage-key="fit-theme"')
    expect(theme.oldCode).toContain('[data-theme=')
    expect(theme.newCode).toContain('[data-fit-theme=')
    const themeChanges = theme.changes.join('\n')
    expect(themeChanges).toContain('.f-* → .fit-*')
    expect(themeChanges).toContain('--f-* → --fit-*')

    const style = itemById('style-contract')
    expect(style.newCode).toContain("import '@geniusmanyxh/fit-ui/style'")
    expect(style.newCode).toContain("import '@geniusmanyxh/fit-ui/theme'")
    expect(style.newCode).toContain('@geniusmanyxh/fit-ui/vite')
    const styleChanges = style.changes.join('\n')
    expect(styleChanges).toContain('style.css')
    expect(styleChanges).toContain('@geniusmanyxh/fit-ui/theme')
    expect(styleChanges).toContain('unplugin-vue-components')
  })
})

describe('样式引入契约：三种方式齐全且本应用至少演示两种', () => {
  it('包含按需子路径 + 插件、根入口 + /style、/theme 仅令牌三项', () => {
    expect(STYLE_CONTRACTS).toHaveLength(3)
    expect(new Set(STYLE_CONTRACTS.map((contract) => contract.id)).size).toBe(3)
    const text = STYLE_CONTRACTS.map(
      (contract) => `${contract.title}\n${contract.summary}\n${contract.code}`,
    ).join('\n')
    expect(text).toContain('@geniusmanyxh/fit-ui/vite')
    expect(text).toContain('@geniusmanyxh/fit-ui/style')
    expect(text).toContain('@geniusmanyxh/fit-ui/theme')
    for (const contract of STYLE_CONTRACTS) {
      expect(contract.title.trim(), contract.id).not.toBe('')
      expect(contract.summary.trim(), contract.id).not.toBe('')
      expect(contract.code.trim(), contract.id).not.toBe('')
      expect(contract.usage.trim(), contract.id).not.toBe('')
    }
  })

  it('本应用实际使用至少两种引入方式并注明各自使用位置', () => {
    const used = STYLE_CONTRACTS.filter((contract) => contract.usedInApp)
    expect(used.length).toBeGreaterThanOrEqual(2)
    expect(used.map((contract) => contract.id)).toEqual(
      expect.arrayContaining(['subpath-auto-import', 'root-style']),
    )
    for (const contract of used) expect(contract.usage).toContain('本应用')
  })
})
