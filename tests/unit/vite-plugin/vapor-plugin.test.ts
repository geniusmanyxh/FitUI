// E02 生成入口补测：packages/{ui,ai} 复制生成的 Vapor 自动导入插件、vite/resolver/full 入口。
// 覆盖插件模板全部分支（SFC 识别、绑定去重、type-only fail-fast、空 setup/模板-only 注入）
// 与发布入口的注册/解析行为。
import type { App } from 'vue'
import { describe, expect, it, vi } from 'vitest'
import * as aiFull from '../../../packages/ai/src/full'
import { FitAiResolver } from '../../../packages/ai/src/resolver/index'
import {
  createVaporAutoImport as aiCreateVaporAutoImport,
  default as fitAiVaporPlugin,
} from '../../../packages/ai/src/vite/index'
import { createVaporAutoImport as aiPluginCopy } from '../../../packages/ai/src/vite/plugin'
import * as uiFull from '../../../packages/ui/src/full'
import { FitUIResolver } from '../../../packages/ui/src/resolver/index'
import {
  createVaporAutoImport as uiCreateVaporAutoImport,
  default as fitUiVaporPlugin,
} from '../../../packages/ui/src/vite/index'
import { createVaporAutoImport as uiPluginCopy } from '../../../packages/ui/src/vite/plugin'

type TransformResult = { code: string; map: null } | null
type Transform = (code: string, id: string) => TransformResult

const components = {
  FitProbeA: '@fit-fixtures/build-probe/probe-a',
  FitProbeB: '@fit-fixtures/build-probe/probe-b',
  FitProbeCRow: '@fit-fixtures/build-probe/probe-c',
  FitProbeDefault: { from: '/src/components/fit-probe.vue', default: true },
  FitProbeNamedObj: { from: '/src/components/named.js' },
}

function transformOf(
  create: typeof uiPluginCopy,
  map: Record<string, string | { from: string; default?: boolean }> = components,
): Transform {
  const plugin = create({ components: map })
  expect(plugin.name).toBe('fit-vapor-auto-import')
  expect(plugin.enforce).toBe('pre')
  return plugin.transform as unknown as Transform
}

function runPluginSuite(label: string, create: typeof uiPluginCopy): void {
  describe(`${label} Vapor 自动导入插件`, () => {
    it('vapor SFC 模板使用白名单组件时向 script setup 注入静态 import', () => {
      const transform = transformOf(create)
      const code = [
        '<script setup lang="ts" vapor>',
        "const msg = 'hi'",
        '</script>',
        '',
        '<template>',
        '  <FitProbeA label="x" />',
        '</template>',
        '',
      ].join('\n')
      const result = transform(code, '/proj/src/app.vue')
      expect(result).not.toBeNull()
      expect(result!.code).toContain(
        "import { FitProbeA } from '@fit-fixtures/build-probe/probe-a'",
      )
      expect(result!.code).toContain("const msg = 'hi'")
      expect(result!.map).toBeNull()
      const setupEnd = result!.code.indexOf('</script>')
      expect(result!.code.indexOf('import { FitProbeA }')).toBeLessThan(setupEnd)
    })

    it('kebab-case 标签命中白名单（含多段连字符）', () => {
      const transform = transformOf(create)
      const code =
        '<script setup lang="ts" vapor>\n</script>\n<template><fit-probe-b /><fit-probe-c-row /></template>'
      const result = transform(code, '/proj/src/app.vue')
      expect(result!.code).toContain(
        "import { FitProbeB } from '@fit-fixtures/build-probe/probe-b'",
      )
      expect(result!.code).toContain(
        "import { FitProbeCRow } from '@fit-fixtures/build-probe/probe-c'",
      )
    })

    it('嵌套模板节点与文本/注释节点均被遍历', () => {
      const transform = transformOf(create)
      const code = [
        '<script setup lang="ts" vapor>',
        '</script>',
        '<template>',
        '  <!-- 注释 -->',
        '  <div><section><FitProbeCRow text="r" /></section></div>',
        '</template>',
      ].join('\n')
      const result = transform(code, '/proj/src/app.vue')
      expect(result!.code).toContain(
        "import { FitProbeCRow } from '@fit-fixtures/build-probe/probe-c'",
      )
    })

    it('script setup 已存在同名值绑定时不重复注入', () => {
      const transform = transformOf(create)
      const code = [
        '<script setup lang="ts" vapor>',
        "import { FitProbeA } from '@fit-fixtures/build-probe/probe-a'",
        '</script>',
        '<template><FitProbeA /></template>',
      ].join('\n')
      expect(transform(code, '/proj/src/app.vue')).toBeNull()
    })

    it('注释中提及组件名不构成绑定，仍正常注入', () => {
      const transform = transformOf(create)
      const code = [
        '<script setup lang="ts" vapor>',
        '// 不手动 import FitProbeA：验证自动注入。',
        '</script>',
        '<template><FitProbeA /></template>',
      ].join('\n')
      const result = transform(code, '/proj/src/app.vue')
      expect(result!.code).toContain(
        "import { FitProbeA } from '@fit-fixtures/build-probe/probe-a'",
      )
    })

    it('非 vapor SFC 不处理（VDOM 侧交给 unplugin）', () => {
      const transform = transformOf(create)
      const code = '<script setup lang="ts">\n</script>\n<template><FitProbeA /></template>'
      expect(transform(code, '/proj/src/app.vue')).toBeNull()
    })

    it('template vapor 标记（无 script）也识别，并新建 script setup 块', () => {
      const transform = transformOf(create)
      const code = '<template vapor><FitProbeA /></template>\n'
      const result = transform(code, '/proj/src/app.vue')
      expect(result!.code).toContain('<script setup lang="ts" vapor>')
      expect(result!.code).toContain(
        "import { FitProbeA } from '@fit-fixtures/build-probe/probe-a'",
      )
      expect(result!.code.indexOf('<script setup')).toBeLessThan(result!.code.indexOf('<template'))
    })

    it('空 <script setup> 块（compiler-sfc 丢弃）时向空块内注入，不产生重复 setup', () => {
      const transform = transformOf(create)
      const code = '<script setup lang="ts" vapor></script>\n<template><FitProbeA /></template>'
      const result = transform(code, '/proj/src/app.vue')
      expect(result).not.toBeNull()
      expect(result!.code.match(/<script\b/g)).toHaveLength(1)
      expect(result!.code).toContain(
        "import { FitProbeA } from '@fit-fixtures/build-probe/probe-a'",
      )
      expect(result!.code.indexOf('import { FitProbeA }')).toBeLessThan(
        result!.code.indexOf('</script>'),
      )
    })

    it('空白 <script setup> 块同样注入到原块内', () => {
      const transform = transformOf(create)
      const code = '<script setup lang="ts" vapor>   </script>\n<template><FitProbeA /></template>'
      const result = transform(code, '/proj/src/app.vue')
      expect(result).not.toBeNull()
      expect(result!.code.match(/<script\b/g)).toHaveLength(1)
      expect(result!.code).toContain(
        "import { FitProbeA } from '@fit-fixtures/build-probe/probe-a'",
      )
    })

    it('白名单外标签不注入；无模板 vapor 脚本不处理', () => {
      const transform = transformOf(create)
      const code = '<script setup lang="ts" vapor>\n</script>\n<template><FitOther /></template>'
      expect(transform(code, '/proj/src/app.vue')).toBeNull()
      expect(transform('<script setup lang="ts" vapor>\n</script>', '/proj/src/app.vue')).toBeNull()
      expect(
        transform('<script lang="ts" vapor>const x = 1</script>', '/proj/src/app.vue'),
      ).toBeNull()
    })

    it('default 导入与对象形式命名导入', () => {
      const transform = transformOf(create)
      const code =
        '<script setup lang="ts" vapor>\n</script>\n<template><FitProbeDefault /><FitProbeNamedObj /></template>'
      const result = transform(code, '/proj/src/app.vue')
      expect(result!.code).toContain("import FitProbeDefault from '/src/components/fit-probe.vue'")
      expect(result!.code).toContain("import { FitProbeNamedObj } from '/src/components/named.js'")
    })

    it('非 .vue 请求不处理；带 query 的 .vue 请求正常处理', () => {
      const transform = transformOf(create)
      const code = '<script setup lang="ts" vapor>\n</script>\n<template><FitProbeA /></template>'
      expect(transform(code, '/proj/src/main.ts')).toBeNull()
      expect(transform(code, '/proj/src/app.ts?vue')).toBeNull()
      expect(transform(code, '/proj/src/app.vue?vue&type=template')).not.toBeNull()
    })

    it('import type 同名绑定：fail-fast 报错', () => {
      const transform = transformOf(create)
      const code = [
        '<script setup lang="ts" vapor>',
        "import type { FitProbeA } from '@fit-fixtures/build-probe/probe-a'",
        '</script>',
        '<template><FitProbeA /></template>',
      ].join('\n')
      expect(() => transform(code, '/proj/src/app.vue')).toThrow(/type-only import/)
    })

    it('内联 type 说明符与 type 别名同样 fail-fast', () => {
      const transform = transformOf(create)
      const inline = [
        '<script setup lang="ts" vapor>',
        "import { type FitProbeA, other } from '@fit-fixtures/build-probe/probe-a'",
        '</script>',
        '<template><FitProbeA /></template>',
      ].join('\n')
      expect(() => transform(inline, '/proj/src/app.vue')).toThrow(/type-only import/)
      const alias = [
        '<script setup lang="ts" vapor>',
        "import type { Something as FitProbeA } from 'x'",
        '</script>',
        '<template><FitProbeA /></template>',
      ].join('\n')
      expect(() => transform(alias, '/proj/src/app.vue')).toThrow(/type-only import/)
    })

    it('import type 默认导入与命名空间导入同样 fail-fast', () => {
      const transform = transformOf(create)
      const def = [
        '<script setup lang="ts" vapor>',
        "import type FitProbeA from 'x'",
        '</script>',
        '<template><FitProbeA /></template>',
      ].join('\n')
      expect(() => transform(def, '/proj/src/app.vue')).toThrow(/type-only import/)
      const ns = [
        '<script setup lang="ts" vapor>',
        "import type * as FitProbeA from 'x'",
        '</script>',
        '<template><FitProbeA /></template>',
      ].join('\n')
      expect(() => transform(ns, '/proj/src/app.vue')).toThrow(/type-only import/)
    })

    it('无关 type import 不构成绑定，仍正常注入', () => {
      const transform = transformOf(create)
      const code = [
        '<script setup lang="ts" vapor>',
        "import type { Something } from 'x'",
        "import { other } from 'y'",
        '</script>',
        '<template><FitProbeA /></template>',
      ].join('\n')
      const result = transform(code, '/proj/src/app.vue')
      expect(result!.code).toContain(
        "import { FitProbeA } from '@fit-fixtures/build-probe/probe-a'",
      )
    })

    it('值 import 别名、默认导入、命名空间导入均视为已有绑定', () => {
      const transform = transformOf(create)
      const cases = [
        "import { Something as FitProbeA } from 'x'",
        "import FitProbeA from 'x'",
        "import FitProbeA, { other } from 'x'",
        "import other, { FitProbeA } from 'x'",
        "import other, { Something as FitProbeA } from 'x'",
        "import * as FitProbeA from 'x'",
      ]
      for (const line of cases) {
        const code = [
          '<script setup lang="ts" vapor>',
          line,
          '</script>',
          '<template><FitProbeA /></template>',
        ].join('\n')
        expect(transform(code, '/proj/src/app.vue'), line).toBeNull()
      }
    })

    it('import 子句仅提及其他名称或别名指向其他本地名时仍注入', () => {
      const transform = transformOf(create)
      const cases = [
        "import { FitProbeA as Other } from 'x'",
        "import * as Other from 'x'",
        "import Other from 'x'",
        "import { 'a-b' as FitProbeA } from 'x'",
      ]
      for (const line of cases) {
        const code = [
          '<script setup lang="ts" vapor>',
          line,
          '</script>',
          '<template><FitProbeA /></template>',
        ].join('\n')
        const result = transform(code, '/proj/src/app.vue')
        expect(result, line).not.toBeNull()
        expect(result!.code, line).toContain(
          "import { FitProbeA } from '@fit-fixtures/build-probe/probe-a'",
        )
      }
    })

    it('局部声明（const/let/var/解构/function/class）视为已有绑定', () => {
      const transform = transformOf(create)
      const cases = [
        'const FitProbeA = 1',
        'let FitProbeA = 1',
        'var FitProbeA = 1',
        'const { FitProbeA } = globalThis as Record<string, unknown>',
        'const [FitProbeA] = [1]',
        'function FitProbeA() {}',
        'class FitProbeA {}',
      ]
      for (const line of cases) {
        const code = [
          '<script setup lang="ts" vapor>',
          line,
          '</script>',
          '<template><FitProbeA /></template>',
        ].join('\n')
        expect(transform(code, '/proj/src/app.vue'), line).toBeNull()
      }
      const unrelated = [
        '<script setup lang="ts" vapor>',
        'const Other = 1',
        'function other() {}',
        'class OtherClass {}',
        '</script>',
        '<template><FitProbeA /></template>',
      ].join('\n')
      expect(transform(unrelated, '/proj/src/app.vue')).not.toBeNull()
    })

    it('普通 <script> 块同名 import 也去重（顶层绑定对模板可见）', () => {
      const transform = transformOf(create)
      const code = [
        '<script lang="ts">',
        "import { FitProbeA } from '@fit-fixtures/build-probe/probe-a'",
        'export const extra = 1',
        '</script>',
        '<script setup lang="ts" vapor>',
        'const msg = 1',
        '</script>',
        '<template><FitProbeA /></template>',
      ].join('\n')
      expect(transform(code, '/proj/src/app.vue')).toBeNull()
    })

    it('普通 <script> 值绑定优先于 setup 中 type-only 绑定（不误报）', () => {
      const transform = transformOf(create)
      const code = [
        '<script lang="ts">',
        "import { FitProbeA } from '@fit-fixtures/build-probe/probe-a'",
        '</script>',
        '<script setup lang="ts" vapor>',
        "import type { FitProbeA } from 'x'",
        '</script>',
        '<template><FitProbeA /></template>',
      ].join('\n')
      expect(transform(code, '/proj/src/app.vue')).toBeNull()
    })

    it('data-vapor-* 自定义属性不构成 vapor 标记（精确匹配 attribute 名）', () => {
      const transform = transformOf(create)
      const code =
        '<script setup lang="ts" data-vapor-foo>\n</script>\n<template><FitProbeA /></template>'
      expect(transform(code, '/proj/src/app.vue')).toBeNull()
    })

    it('script 标签 vapor 属性后接 = 或 / 也识别为 vapor', () => {
      const transform = transformOf(create)
      const withValue =
        '<script setup lang="ts" vapor="true">\n</script>\n<template><FitProbeA /></template>'
      expect(transform(withValue, '/proj/src/app.vue')).not.toBeNull()
    })
  })
}

runPluginSuite('packages/ui/src/vite/plugin.ts', uiPluginCopy)
runPluginSuite('packages/ai/src/vite/plugin.ts', aiPluginCopy)

describe('vite 入口（生成产物）', () => {
  it('ui/ai 默认导出创建带白名单映射的插件并注入对应包子路径', () => {
    const uiPlugin = fitUiVaporPlugin()
    expect(uiPlugin.name).toBe('fit-vapor-auto-import')
    expect(uiPlugin.enforce).toBe('pre')
    const uiTransform = uiPlugin.transform as unknown as Transform
    const uiResult = uiTransform(
      '<script setup lang="ts" vapor>\n</script>\n<template><FitButton /><fit-table /></template>',
      '/proj/src/app.vue',
    )
    expect(uiResult!.code).toContain("import { FitButton } from '@geniusmanyxh/fit-ui/button'")
    expect(uiResult!.code).toContain("import { FitTable } from '@geniusmanyxh/fit-ui/table'")

    const aiPlugin = fitAiVaporPlugin()
    expect(aiPlugin.name).toBe('fit-vapor-auto-import')
    const aiTransform = aiPlugin.transform as unknown as Transform
    const aiResult = aiTransform(
      '<script setup lang="ts" vapor>\n</script>\n<template><FitAiChat /></template>',
      '/proj/src/app.vue',
    )
    expect(aiResult!.code).toContain("import { FitAiChat } from '@geniusmanyxh/fit-ai/chat'")
    const aiSuiteResult = aiTransform(
      '<script setup lang="ts" vapor>\n</script>\n<template><FitAiActions /><FitAiSources /><FitAiAttachments /></template>',
      '/proj/src/app.vue',
    )
    expect(aiSuiteResult!.code).toContain(
      "import { FitAiActions } from '@geniusmanyxh/fit-ai/actions'",
    )
    expect(aiSuiteResult!.code).toContain(
      "import { FitAiSources } from '@geniusmanyxh/fit-ai/sources'",
    )
    expect(aiSuiteResult!.code).toContain(
      "import { FitAiAttachments } from '@geniusmanyxh/fit-ai/attachments'",
    )
    const aiSuite2Result = aiTransform(
      '<script setup lang="ts" vapor>\n</script>\n<template><FitAiConversations /><FitAiWelcome /><FitAiSuggestion /></template>',
      '/proj/src/app.vue',
    )
    expect(aiSuite2Result!.code).toContain(
      "import { FitAiConversations } from '@geniusmanyxh/fit-ai/conversations'",
    )
    expect(aiSuite2Result!.code).toContain(
      "import { FitAiWelcome } from '@geniusmanyxh/fit-ai/welcome'",
    )
    expect(aiSuite2Result!.code).toContain(
      "import { FitAiSuggestion } from '@geniusmanyxh/fit-ai/suggestion'",
    )
    const aiSuite3Result = aiTransform(
      '<script setup lang="ts" vapor>\n</script>\n<template><FitAiThinking /><FitAiToolCall /></template>',
      '/proj/src/app.vue',
    )
    expect(aiSuite3Result!.code).toContain(
      "import { FitAiThinking } from '@geniusmanyxh/fit-ai/thinking'",
    )
    expect(aiSuite3Result!.code).toContain(
      "import { FitAiToolCall } from '@geniusmanyxh/fit-ai/tool-call'",
    )
  })

  it('vite 入口重新导出 createVaporAutoImport', () => {
    expect(uiCreateVaporAutoImport).toBe(uiPluginCopy)
    expect(aiCreateVaporAutoImport).toBe(aiPluginCopy)
  })
})

describe('resolver 入口（生成产物）', () => {
  it('FitUIResolver 解析 Core 组件、拒绝 AI 组件与未知名称', () => {
    const resolve = FitUIResolver()
    expect(resolve('FitButton')).toEqual({ name: 'FitButton', from: '@geniusmanyxh/fit-ui/button' })
    expect(resolve('FitTable')).toEqual({ name: 'FitTable', from: '@geniusmanyxh/fit-ui/table' })
    expect(resolve('FitAiChat')).toBeUndefined()
    expect(resolve('Unknown')).toBeUndefined()
  })

  it('FitAiResolver 解析 AI 组件、拒绝 Core 组件与未知名称', () => {
    const resolve = FitAiResolver()
    expect(resolve('FitAiChat')).toEqual({ name: 'FitAiChat', from: '@geniusmanyxh/fit-ai/chat' })
    expect(resolve('FitAiSender')).toEqual({
      name: 'FitAiSender',
      from: '@geniusmanyxh/fit-ai/sender',
    })
    expect(resolve('FitAiActions')).toEqual({
      name: 'FitAiActions',
      from: '@geniusmanyxh/fit-ai/actions',
    })
    expect(resolve('FitAiSources')).toEqual({
      name: 'FitAiSources',
      from: '@geniusmanyxh/fit-ai/sources',
    })
    expect(resolve('FitAiAttachments')).toEqual({
      name: 'FitAiAttachments',
      from: '@geniusmanyxh/fit-ai/attachments',
    })
    expect(resolve('FitAiConversations')).toEqual({
      name: 'FitAiConversations',
      from: '@geniusmanyxh/fit-ai/conversations',
    })
    expect(resolve('FitAiWelcome')).toEqual({
      name: 'FitAiWelcome',
      from: '@geniusmanyxh/fit-ai/welcome',
    })
    expect(resolve('FitAiSuggestion')).toEqual({
      name: 'FitAiSuggestion',
      from: '@geniusmanyxh/fit-ai/suggestion',
    })
    expect(resolve('FitAiThinking')).toEqual({
      name: 'FitAiThinking',
      from: '@geniusmanyxh/fit-ai/thinking',
    })
    expect(resolve('FitAiToolCall')).toEqual({
      name: 'FitAiToolCall',
      from: '@geniusmanyxh/fit-ai/tool-call',
    })
    expect(resolve('FitAiConfigProvider')).toEqual({
      name: 'FitAiConfigProvider',
      from: '@geniusmanyxh/fit-ai/chat',
    })
    expect(resolve('FitButton')).toBeUndefined()
    expect(resolve('FitAiUnknown')).toBeUndefined()
  })
})

describe('full 入口（生成产物）', () => {
  it('Core full 注册全部组件与工具并重新导出公共入口', () => {
    const app = { component: vi.fn() } as unknown as App
    uiFull.install(app)
    const names = vi.mocked(app.component).mock.calls.map(([name]) => name)
    for (const name of [
      'FitAlert',
      'FitButton',
      'FitButtonGroup',
      'FitCheckbox',
      'FitCheckboxGroup',
      'FitConfigProvider',
      'FitDatePicker',
      'FitDateRangePicker',
      'FitDialog',
      'FitDrawer',
      'FitDropdown',
      'FitDropdownMenu',
      'FitDropdownItem',
      'FitForm',
      'FitFormItem',
      'FitGrid',
      'FitGridItem',
      'FitIcon',
      'registerIcons',
      'getRegisteredIcon',
      'FitInput',
      'FitInputNumber',
      'FitLoading',
      'vLoading',
      'FitMenu',
      'FitMenuItem',
      'FitSubMenu',
      'FitMessage',
      'FitMessageHost',
      'useMessage',
      'FitNotification',
      'FitNotificationHost',
      'useNotification',
      'FitPagination',
      'FitPopover',
      'FitProgress',
      'FitRadio',
      'FitRadioGroup',
      'FitResult',
      'FitSelect',
      'FitSkeleton',
      'FitSkeletonItem',
      'FitSpace',
      'FitSwitch',
      'FitTable',
      'FitTabs',
      'FitTabPane',
      'FitTag',
      'FitTextarea',
      'FitTimePicker',
      'FitTooltip',
      'FitUpload',
      'FitBreadcrumb',
      'FitBreadcrumbItem',
      'FitCodeBlock',
      'FitAvatar',
      'FitBadge',
      'FitCard',
      'FitDivider',
      'FitEmpty',
    ]) {
      expect(names, name).toContain(name)
    }
    expect(names).toHaveLength(60)
    expect(uiFull.FitButton).toBeDefined()
    expect(uiFull.default.install).toBe(uiFull.install)
    const app2 = { component: vi.fn() } as unknown as App
    uiFull.default.install(app2)
    expect(vi.mocked(app2.component)).toHaveBeenCalledTimes(60)
  })

  it('AI full 注册全部 AI 组件并重新导出公共入口', () => {
    const app = { component: vi.fn() } as unknown as App
    aiFull.install(app)
    const names = vi.mocked(app.component).mock.calls.map(([name]) => name)
    expect(names).toEqual([
      'FitAiActions',
      'FitAiAttachments',
      'FitAiBubble',
      'FitAiBubbleList',
      'FitAiChat',
      'FitAiConfigProvider',
      'FitAiConversations',
      'FitAiMarkdown',
      'FitAiPrompts',
      'FitAiSender',
      'FitAiSources',
      'FitAiSuggestion',
      'FitAiThinking',
      'FitAiToolCall',
      'FitAiWelcome',
    ])
    expect(aiFull.FitAiChat).toBeDefined()
    expect(aiFull.FitAiActions).toBeDefined()
    expect(aiFull.FitAiSources).toBeDefined()
    expect(aiFull.FitAiAttachments).toBeDefined()
    expect(aiFull.FitAiConversations).toBeDefined()
    expect(aiFull.FitAiWelcome).toBeDefined()
    expect(aiFull.FitAiSuggestion).toBeDefined()
    expect(aiFull.FitAiThinking).toBeDefined()
    expect(aiFull.FitAiToolCall).toBeDefined()
    expect(aiFull.FitAiConfigProvider).toBeDefined()
    expect(aiFull.default.install).toBe(aiFull.install)
    const app2 = { component: vi.fn() } as unknown as App
    aiFull.default.install(app2)
    expect(vi.mocked(app2.component)).toHaveBeenCalledTimes(15)
  })
})
