import { mkdir, rm, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import { buildStyleDependencyGraph } from '../../internal/build/src/index'
import { fixtureRoot, readUtf8, runCli, v2Root } from './helpers'

const tmpRoot = resolve(v2Root, 'node_modules/.cache/u02-style-graph')

afterAll(async () => {
  await rm(tmpRoot, { recursive: true, force: true })
})

interface ManifestComponentInput {
  name: string
  dir: string
  exports: string[]
}

function manifestJson(components: ManifestComponentInput[]): string {
  return `${JSON.stringify(
    {
      package: '@fit-fixtures/style-graph',
      kind: 'ui',
      components: components.map((component) => ({
        name: component.name,
        dir: component.dir,
        category: 'basic',
        description: component.name,
        exports: component.exports,
        docs: `components/${component.dir}`,
        examples: ['basic'],
      })),
    },
    null,
    2,
  )}\n`
}

async function writeTree(root: string, files: Record<string, string>): Promise<void> {
  for (const [relativePath, content] of Object.entries(files)) {
    const file = resolve(root, relativePath)
    await mkdir(resolve(file, '..'), { recursive: true })
    await writeFile(file, content, 'utf-8')
  }
}

function componentFiles(
  dir: string,
  name: string,
  vueBody: string,
  extra: Record<string, string> = {},
): Record<string, string> {
  return {
    [`src/${dir}/index.ts`]: `import './style/index.css'\nexport { default as ${name} } from './${dir}.vue'\n`,
    [`src/${dir}/${dir}.vue`]: vueBody,
    [`src/${dir}/style/index.css`]: `.fit-${dir} { color: red; }\n`,
    ...extra,
  }
}

describe('组件样式依赖图：真实包', () => {
  it('UI 包：按组件清单识别实际渲染依赖，排除类型/上下文/工具函数', async () => {
    const graph = await buildStyleDependencyGraph(resolve(v2Root, 'packages/ui'))
    expect(graph.package).toBe('@geniusmanyxh/fit-ui')
    expect(graph.kind).toBe('ui')
    expect(graph.components).toHaveLength(41)
    const byDir = new Map(graph.components.map((node) => [node.dir, node]))

    expect(byDir.get('table')?.direct).toEqual(['checkbox', 'empty', 'loading'])
    expect(byDir.get('table')?.styles).toEqual(['checkbox', 'empty', 'loading', 'table'])
    expect(byDir.get('dialog')?.direct).toEqual(['button'])
    expect(byDir.get('dialog')?.styles).toEqual(['button', 'dialog'])
    expect(byDir.get('drawer')?.direct).toEqual(['button'])
    expect(byDir.get('drawer')?.styles).toEqual(['button', 'drawer'])
    expect(byDir.get('input')?.direct).toEqual(['icon'])
    expect(byDir.get('input')?.styles).toEqual(['icon', 'input'])

    for (const dir of ['alert', 'avatar', 'menu', 'message', 'notification', 'result', 'tabs']) {
      expect(byDir.get(dir)?.direct, dir).toEqual(['icon'])
      expect(byDir.get(dir)?.styles, dir).toEqual(['icon', dir])
    }

    for (const dir of [
      'badge',
      'breadcrumb',
      'button',
      'card',
      'checkbox',
      'code-block',
      'config-provider',
      'date-picker',
      'date-range-picker',
      'divider',
      'dropdown',
      'empty',
      'form',
      'grid',
      'icon',
      'input-number',
      'loading',
      'pagination',
      'popover',
      'progress',
      'radio',
      'select',
      'skeleton',
      'space',
      'switch',
      'tag',
      'textarea',
      'time-picker',
      'tooltip',
      'upload',
    ]) {
      expect(byDir.get(dir)?.direct, dir).toEqual([])
      expect(byDir.get(dir)?.styles, dir).toEqual([dir])
    }
  })

  it('AI 包：Chat → BubbleList → Bubble → Markdown + Sender + Prompts 传递顺序，会话/欢迎/推荐/思考/工具调用与消息级辅助组件独立', async () => {
    const graph = await buildStyleDependencyGraph(resolve(v2Root, 'packages/ai'))
    expect(graph.package).toBe('@geniusmanyxh/fit-ai')
    expect(graph.kind).toBe('ai')
    expect(graph.components).toHaveLength(14)
    const byDir = new Map(graph.components.map((node) => [node.dir, node]))

    expect(byDir.get('markdown')?.styles).toEqual(['markdown'])
    expect(byDir.get('bubble')?.direct).toEqual(['markdown'])
    expect(byDir.get('bubble')?.styles).toEqual(['markdown', 'bubble'])
    expect(byDir.get('bubble-list')?.direct).toEqual(['bubble'])
    expect(byDir.get('bubble-list')?.styles).toEqual(['markdown', 'bubble', 'bubble-list'])
    expect(byDir.get('prompts')?.styles).toEqual(['prompts'])
    expect(byDir.get('sender')?.styles).toEqual(['sender'])
    expect(byDir.get('actions')?.direct).toEqual([])
    expect(byDir.get('actions')?.styles).toEqual(['actions'])
    expect(byDir.get('sources')?.direct).toEqual([])
    expect(byDir.get('sources')?.styles).toEqual(['sources'])
    expect(byDir.get('attachments')?.direct).toEqual([])
    expect(byDir.get('attachments')?.styles).toEqual(['attachments'])
    expect(byDir.get('conversations')?.direct).toEqual([])
    expect(byDir.get('conversations')?.styles).toEqual(['conversations'])
    expect(byDir.get('welcome')?.direct).toEqual([])
    expect(byDir.get('welcome')?.styles).toEqual(['welcome'])
    expect(byDir.get('suggestion')?.direct).toEqual([])
    expect(byDir.get('suggestion')?.styles).toEqual(['suggestion'])
    expect(byDir.get('thinking')?.direct).toEqual([])
    expect(byDir.get('thinking')?.styles).toEqual(['thinking'])
    expect(byDir.get('tool-call')?.direct).toEqual([])
    expect(byDir.get('tool-call')?.styles).toEqual(['tool-call'])
    expect(byDir.get('chat')?.direct).toEqual(['bubble-list', 'prompts', 'sender'])
    expect(byDir.get('chat')?.styles).toEqual([
      'markdown',
      'bubble',
      'bubble-list',
      'prompts',
      'sender',
      'chat',
    ])
  })
})

describe('组件样式依赖图：解析规则', () => {
  it('兼容目录入口 / index / 直接 .vue；排除类型、上下文、工具函数、未使用导入与动态导入；去重', async () => {
    const root = resolve(tmpRoot, 'rules')
    await rm(root, { recursive: true, force: true })
    await writeTree(root, {
      'src/generated/manifest.json': manifestJson([
        { name: 'FitA', dir: 'a', exports: ['FitA'] },
        { name: 'FitB', dir: 'b', exports: ['FitB'] },
        { name: 'FitC', dir: 'c', exports: ['FitC'] },
        { name: 'FitD', dir: 'd', exports: ['FitD'] },
        { name: 'FitE', dir: 'e', exports: ['FitE'] },
        { name: 'FitF', dir: 'f', exports: ['FitF'] },
        { name: 'FitG', dir: 'g', exports: ['FitG'] },
        { name: 'FitH', dir: 'h', exports: ['FitH'] },
        { name: 'FitI', dir: 'i', exports: ['FitI'] },
        { name: 'FitDyn', dir: 'dyn', exports: ['FitDyn'] },
      ]),
      ...componentFiles(
        'a',
        'FitA',
        `<script setup lang="ts" vapor>
import { FitB } from '../b'
import { FitC } from '../c/index'
import FitD from '../d/d.vue'
import type { FitE } from '../e'
import { CTX } from '../f/context'
import { util } from '../g/use-util'
import { FitH } from '../h'
import { FitI } from '../i'
const load = () => import('../dyn')
void CTX
void util
void load
</script>
<template>
  <div><FitB /><FitC /><FitD /></div>
</template>`,
      ),
      ...componentFiles(
        'b',
        'FitB',
        `<script setup lang="ts" vapor>
import { FitI } from '../i'
</script>
<template><FitI /></template>`,
      ),
      ...componentFiles(
        'c',
        'FitC',
        `<script setup lang="ts" vapor>
import { FitI } from '../i'
</script>
<template><FitI /></template>`,
      ),
      ...componentFiles(
        'd',
        'FitD',
        `<script setup lang="ts" vapor>
</script>
<template><div /></template>`,
      ),
      ...componentFiles(
        'e',
        'FitE',
        `<script setup lang="ts" vapor>
</script>
<template><div /></template>`,
      ),
      ...componentFiles(
        'f',
        'FitF',
        `<script setup lang="ts" vapor>
</script>
<template><div /></template>`,
      ),
      'src/f/context.ts': 'export const CTX = 1\n',
      ...componentFiles(
        'g',
        'FitG',
        `<script setup lang="ts" vapor>
</script>
<template><div /></template>`,
      ),
      'src/g/use-util.ts': 'export function util() { return 1 }\n',
      ...componentFiles(
        'h',
        'FitH',
        `<script setup lang="ts" vapor>
</script>
<template><div /></template>`,
      ),
      ...componentFiles(
        'i',
        'FitI',
        `<script setup lang="ts" vapor>
</script>
<template><div /></template>`,
      ),
      ...componentFiles(
        'dyn',
        'FitDyn',
        `<script setup lang="ts" vapor>
</script>
<template><div /></template>`,
      ),
    })

    const graph = await buildStyleDependencyGraph(root)
    const byDir = new Map(graph.components.map((node) => [node.dir, node]))
    expect(byDir.get('a')?.direct).toEqual(['b', 'c', 'd'])
    expect(byDir.get('a')?.styles).toEqual(['i', 'b', 'c', 'd', 'a'])
    expect(byDir.get('b')?.styles).toEqual(['i', 'b'])
    expect(byDir.get('c')?.styles).toEqual(['i', 'c'])
    expect(byDir.get('dyn')?.styles).toEqual(['dyn'])

    const again = await buildStyleDependencyGraph(root)
    expect(again).toEqual(graph)
  })

  it('循环依赖检测并输出完整依赖链', async () => {
    const root = resolve(tmpRoot, 'cycle')
    await rm(root, { recursive: true, force: true })
    await writeTree(root, {
      'src/generated/manifest.json': manifestJson([
        { name: 'FitX', dir: 'x', exports: ['FitX'] },
        { name: 'FitY', dir: 'y', exports: ['FitY'] },
        { name: 'FitZ', dir: 'z', exports: ['FitZ'] },
      ]),
      ...componentFiles(
        'x',
        'FitX',
        `<script setup lang="ts" vapor>
import { FitY } from '../y'
</script>
<template><FitY /></template>`,
      ),
      ...componentFiles(
        'y',
        'FitY',
        `<script setup lang="ts" vapor>
import { FitZ } from '../z'
</script>
<template><FitZ /></template>`,
      ),
      ...componentFiles(
        'z',
        'FitZ',
        `<script setup lang="ts" vapor>
import { FitX } from '../x'
</script>
<template><FitX /></template>`,
      ),
    })

    await expect(buildStyleDependencyGraph(root)).rejects.toThrow('x -> y -> z -> x')
  })

  it('构建产物 dist/style-deps.json 与源码分析一致', () => {
    const result = runCli('internal/build/bin/build.mjs', ['ui', '--root', fixtureRoot])
    expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0)
    const graph = JSON.parse(readUtf8(resolve(fixtureRoot, 'dist/style-deps.json'))) as {
      components: Array<{ dir: string; styles: string[] }>
    }
    expect(graph.components.map((node) => node.dir)).toEqual(['probe-a', 'probe-b', 'probe-c'])
    for (const node of graph.components) {
      expect(node.styles).toEqual([node.dir])
    }
  })

  it('文档样式契约：默认子路径自动样式，根入口配合 /style，/theme 仅主题令牌', () => {
    const readme = readUtf8(resolve(v2Root, 'README.md'))
    expect(readme).toContain("from '@geniusmanyxh/fit-ui/button'")
    expect(readme).toContain("import '@geniusmanyxh/fit-ui/style'")
    expect(readme).not.toContain("import '@geniusmanyxh/fit-ui/theme'")

    const installation = readUtf8(resolve(v2Root, 'apps/docs/guide/installation.md'))
    expect(installation).toContain("from '@geniusmanyxh/fit-ui/button'")
    expect(installation).toContain("import '@geniusmanyxh/fit-ui/style'")
    expect(installation).toContain('/theme')

    const quickStart = readUtf8(resolve(v2Root, 'apps/docs/guide/quick-start.md'))
    expect(quickStart).toContain("from '@geniusmanyxh/fit-ui/button'")
    expect(quickStart).not.toContain("import '@geniusmanyxh/fit-ui/theme'")

    const migration = readUtf8(resolve(v2Root, 'apps/docs/guide/migration.md'))
    expect(migration).toContain("from '@geniusmanyxh/fit-ui/button'")
    expect(migration).toContain("import '@geniusmanyxh/fit-ui/style'")
  })
})
