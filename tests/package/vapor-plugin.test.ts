import { describe, expect, it } from 'vitest'
import { createVaporAutoImport } from '../../internal/generators/src/templates/vapor-plugin'

type Transform = (code: string, id: string) => { code: string; map: null } | null

function transformOf(components: Record<string, string | { from: string; default?: boolean }>) {
  const plugin = createVaporAutoImport({ components })
  expect(plugin.enforce).toBe('pre')
  return plugin.transform as unknown as Transform
}

const components = {
  FitProbeA: '@fit-fixtures/build-probe/probe-a',
  FitProbeB: '@fit-fixtures/build-probe/probe-b',
  FitProbeCRow: '@fit-fixtures/build-probe/probe-c',
}

describe('Vapor 自动导入插件：SFC 源码级 transform', () => {
  it('vapor SFC 模板使用白名单组件时向 script setup 注入静态 import', () => {
    const transform = transformOf(components)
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
    expect(result!.code).toContain("import { FitProbeA } from '@fit-fixtures/build-probe/probe-a'")
    expect(result!.code).toContain("const msg = 'hi'")
    expect(result!.map).toBeNull()
    // 注入必须落在 script setup 块内部（编译后成为 setup 绑定）
    const setupEnd = result!.code.indexOf('</script>')
    expect(result!.code.indexOf('import { FitProbeA }')).toBeLessThan(setupEnd)
  })

  it('kebab-case 标签同样命中白名单', () => {
    const transform = transformOf(components)
    const code = '<script setup lang="ts" vapor>\n</script>\n<template><fit-probe-b /></template>'
    const result = transform(code, '/proj/src/app.vue')
    expect(result!.code).toContain("import { FitProbeB } from '@fit-fixtures/build-probe/probe-b'")
  })

  it('嵌套模板节点中的组件与子组件均被识别', () => {
    const transform = transformOf(components)
    const code = [
      '<script setup lang="ts" vapor>',
      '</script>',
      '<template>',
      '  <div><section><FitProbeCRow text="r" /></section></div>',
      '</template>',
    ].join('\n')
    const result = transform(code, '/proj/src/app.vue')
    expect(result!.code).toContain(
      "import { FitProbeCRow } from '@fit-fixtures/build-probe/probe-c'",
    )
  })

  it('script setup 已存在同名绑定时不重复注入', () => {
    const transform = transformOf(components)
    const code = [
      '<script setup lang="ts" vapor>',
      "import { FitProbeA } from '@fit-fixtures/build-probe/probe-a'",
      '</script>',
      '<template><FitProbeA /></template>',
    ].join('\n')
    expect(transform(code, '/proj/src/app.vue')).toBeNull()
  })

  it('注释中提及组件名不构成绑定，仍正常注入', () => {
    const transform = transformOf(components)
    const code = [
      '<script setup lang="ts" vapor>',
      '// 不手动 import FitProbeA：验证自动注入。',
      '</script>',
      '<template><FitProbeA /></template>',
    ].join('\n')
    const result = transform(code, '/proj/src/app.vue')
    expect(result!.code).toContain("import { FitProbeA } from '@fit-fixtures/build-probe/probe-a'")
  })

  it('非 vapor SFC 不处理（VDOM 侧交给 unplugin）', () => {
    const transform = transformOf(components)
    const code = '<script setup lang="ts">\n</script>\n<template><FitProbeA /></template>'
    expect(transform(code, '/proj/src/app.vue')).toBeNull()
  })

  it('template vapor 标记（无 script）也识别，并新建 script setup 块', () => {
    const transform = transformOf(components)
    const code = '<template vapor><FitProbeA /></template>\n'
    const result = transform(code, '/proj/src/app.vue')
    expect(result!.code).toContain('<script setup lang="ts" vapor>')
    expect(result!.code).toContain("import { FitProbeA } from '@fit-fixtures/build-probe/probe-a'")
    expect(result!.code.indexOf('<script setup')).toBeLessThan(result!.code.indexOf('<template'))
  })

  it('白名单外标签不注入', () => {
    const transform = transformOf(components)
    const code = '<script setup lang="ts" vapor>\n</script>\n<template><FitOther /></template>'
    expect(transform(code, '/proj/src/app.vue')).toBeNull()
  })

  it('default 导入形式支持直接指向 SFC', () => {
    const transform = transformOf({
      FitProbe: { from: '/src/components/fit-probe.vue', default: true },
    })
    const code = '<script setup lang="ts" vapor>\n</script>\n<template><FitProbe /></template>'
    const result = transform(code, '/proj/src/app.vue')
    expect(result!.code).toContain("import FitProbe from '/src/components/fit-probe.vue'")
  })

  it('非 .vue 请求不处理；带 query 的 .vue 请求正常处理', () => {
    const transform = transformOf(components)
    const code = '<script setup lang="ts" vapor>\n</script>\n<template><FitProbeA /></template>'
    expect(transform(code, '/proj/src/main.ts')).toBeNull()
    expect(transform(code, '/proj/src/app.vue?vue&type=template')).not.toBeNull()
  })

  it('import type 同名绑定：fail-fast 报错（注入会重复声明，别名无法被模板解析）', () => {
    const transform = transformOf(components)
    const code = [
      '<script setup lang="ts" vapor>',
      "import type { FitProbeA } from '@fit-fixtures/build-probe/probe-a'",
      '</script>',
      '<template><FitProbeA /></template>',
    ].join('\n')
    expect(() => transform(code, '/proj/src/app.vue')).toThrow(/type-only import/)
  })

  it('内联 type 说明符（import { type X }）同样 fail-fast', () => {
    const transform = transformOf(components)
    const code = [
      '<script setup lang="ts" vapor>',
      "import { type FitProbeA, other } from '@fit-fixtures/build-probe/probe-a'",
      '</script>',
      '<template><FitProbeA /></template>',
    ].join('\n')
    expect(() => transform(code, '/proj/src/app.vue')).toThrow(/type-only import/)
  })

  it('type import 别名命中组件名同样 fail-fast', () => {
    const transform = transformOf(components)
    const code = [
      '<script setup lang="ts" vapor>',
      "import type { Something as FitProbeA } from 'x'",
      '</script>',
      '<template><FitProbeA /></template>',
    ].join('\n')
    expect(() => transform(code, '/proj/src/app.vue')).toThrow(/type-only import/)
  })

  it('无关 type import 不构成绑定，仍正常注入', () => {
    const transform = transformOf(components)
    const code = [
      '<script setup lang="ts" vapor>',
      "import type { Something } from 'x'",
      '</script>',
      '<template><FitProbeA /></template>',
    ].join('\n')
    const result = transform(code, '/proj/src/app.vue')
    expect(result!.code).toContain("import { FitProbeA } from '@fit-fixtures/build-probe/probe-a'")
  })

  it('值 import 别名命中组件名：视为已有绑定，不注入', () => {
    const transform = transformOf(components)
    const code = [
      '<script setup lang="ts" vapor>',
      "import { Something as FitProbeA } from 'x'",
      '</script>',
      '<template><FitProbeA /></template>',
    ].join('\n')
    expect(transform(code, '/proj/src/app.vue')).toBeNull()
  })

  it('解构声明 const { FitProbeA } = 视为已有绑定，不注入', () => {
    const transform = transformOf(components)
    const code = [
      '<script setup lang="ts" vapor>',
      'const { FitProbeA } = globalThis as Record<string, unknown>',
      '</script>',
      '<template><FitProbeA /></template>',
    ].join('\n')
    expect(transform(code, '/proj/src/app.vue')).toBeNull()
  })

  it('普通 <script> 块同名 import 也去重（顶层绑定对模板可见）', () => {
    const transform = transformOf(components)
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

  it('data-vapor-* 自定义属性不构成 vapor 标记（精确匹配 attribute 名）', () => {
    const transform = transformOf(components)
    const code =
      '<script setup lang="ts" data-vapor-foo>\n</script>\n<template><FitProbeA /></template>'
    expect(transform(code, '/proj/src/app.vue')).toBeNull()
  })
})
