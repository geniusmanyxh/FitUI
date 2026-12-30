import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { existsSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import {
  collectPublicExamples,
  convertExampleSource,
  generatePackage,
} from '../../internal/generators/src/index'
import { fixtureRoot, readUtf8, runCli, v2Root } from './helpers'

const tmpRoot = resolve(v2Root, 'internal/generators/.tmp')

afterAll(async () => {
  await rm(tmpRoot, { recursive: true, force: true })
})

const UI_DIRS = new Set(['button', 'pagination', 'icon', 'input'])
const AI_DIRS = new Set([
  'actions',
  'attachments',
  'bubble',
  'bubble-list',
  'chat',
  'conversations',
  'markdown',
  'prompts',
  'sender',
  'sources',
  'suggestion',
  'thinking',
  'tool-call',
  'welcome',
])

function convertUi(source: string, overrides: Record<string, unknown> = {}) {
  return convertExampleSource({
    packageName: '@geniusmanyxh/fit-ui',
    kind: 'ui',
    componentName: 'FitInput',
    componentDir: 'input',
    exampleName: 'basic',
    componentDirs: UI_DIRS,
    source,
    ...overrides,
  })
}

describe('公开示例源码转换：导入路径与类型入口', () => {
  it('相对组件入口 / 类型入口转换为公开子路径，vue 保持不变', () => {
    const result = convertUi(`<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitInput } from '../index'
import { FitButton } from '../../button'
import { FitPagination } from '../../pagination/index'
import type { FitIconData } from '../../icon/types'
import type { FitInputProps } from '../types'
</script>

<template>
  <FitInput />
</template>
`)
    expect(result.id).toBe('core/input/basic')
    expect(result.source).toContain("import { ref } from 'vue'")
    expect(result.source).toContain("import { FitInput } from '@geniusmanyxh/fit-ui/input'")
    expect(result.source).toContain("import { FitButton } from '@geniusmanyxh/fit-ui/button'")
    expect(result.source).toContain(
      "import { FitPagination } from '@geniusmanyxh/fit-ui/pagination'",
    )
    expect(result.source).toContain("import type { FitIconData } from '@geniusmanyxh/fit-ui'")
    expect(result.source).toContain("import type { FitInputProps } from '@geniusmanyxh/fit-ui'")
    expect(result.source).not.toMatch(/from\s+['"]\.{1,2}\//)
  })

  it('混合值/类型导入与多行导入保留语义并改写路径', () => {
    const result = convertUi(
      `<script setup lang="ts" vapor>
import {
  FitForm,
  FitFormItem,
  type FitFormRule,
  type FitFormRuleTrigger,
} from '../index'
</script>
`,
      { componentName: 'FitForm', componentDir: 'form', componentDirs: new Set(['form']) },
    )
    expect(result.source).toContain(
      "import { FitForm, FitFormItem } from '@geniusmanyxh/fit-ui/form'",
    )
    expect(result.source).toContain(
      "import type { FitFormRule, FitFormRuleTrigger } from '@geniusmanyxh/fit-ui'",
    )
    expect(result.source).not.toContain("'../index'")
  })

  it('AI 共享类型 ../../types 转换到包根入口，组件入口转换到子路径', () => {
    const result = convertExampleSource({
      packageName: '@geniusmanyxh/fit-ai',
      kind: 'ai',
      componentName: 'FitAiChat',
      componentDir: 'chat',
      exampleName: 'basic',
      componentDirs: AI_DIRS,
      source: `<script setup lang="ts" vapor>
import { FitAiChat } from '../index'
import type { FitAiMessage, FitAiPrompt } from '../../types'
import { FitAiBubble } from '../../bubble'
</script>
`,
    })
    expect(result.id).toBe('ai/chat/basic')
    expect(result.source).toContain("import { FitAiChat } from '@geniusmanyxh/fit-ai/chat'")
    expect(result.source).toContain(
      "import type { FitAiMessage, FitAiPrompt } from '@geniusmanyxh/fit-ai'",
    )
    expect(result.source).toContain("import { FitAiBubble } from '@geniusmanyxh/fit-ai/bubble'")
  })

  it('@fit-internal/theme 公开类型统一转换到 Core 根入口（含内联 type 修饰）', () => {
    const result = convertUi(`<script setup lang="ts" vapor>
import type { FitSize, FitColor } from '@fit-internal/theme'
import { type FitVariant } from '@fit-internal/theme'
</script>
`)
    expect(result.source).toContain("import type { FitSize, FitColor } from '@geniusmanyxh/fit-ui'")
    expect(result.source).toContain("import type { FitVariant } from '@geniusmanyxh/fit-ui'")
    expect(result.source).not.toContain('@fit-internal')
  })

  it('已公开的包入口导入保持不变', () => {
    const result = convertUi(`<script setup lang="ts" vapor>
import { FitInput } from '@geniusmanyxh/fit-ui/input'
import type { FitSize } from '@geniusmanyxh/fit-ui'
</script>
`)
    expect(result.source).toContain("import { FitInput } from '@geniusmanyxh/fit-ui/input'")
    expect(result.source).toContain("import type { FitSize } from '@geniusmanyxh/fit-ui'")
  })

  it('脚本字符串中的 from 文本不误判为内部引用', () => {
    const result = convertUi(`<script setup lang="ts" vapor>
import { FitInput } from '../index'
const sample = "from '../index'"
</script>
`)
    expect(result.source).toContain("import { FitInput } from '@geniusmanyxh/fit-ui/input'")
    expect(result.source).toContain(`const sample = "from '../index'"`)
  })
})

describe('公开示例源码转换：未支持内部引用 fail-fast', () => {
  const cases: Array<[string, string, RegExp]> = [
    ['组件内相对模块', "import { menuArrowIcon } from '../icons'", /\.\.\/icons/],
    [
      '跨包图标源码路径',
      "import { searchIcon } from '../../../../icons/src/icons/search'",
      /\.\.\/\.\.\/\.\.\/\.\.\/icons\/src\/icons\/search/,
    ],
    [
      '未公开主题类型',
      "import type { FitUnknown } from '@fit-internal/theme'",
      /@fit-internal\/theme/,
    ],
    ['主题值导入', "import { FitSize } from '@fit-internal/theme'", /@fit-internal\/theme/],
    [
      '其他内部包',
      "import { useTheme } from '@fit-internal/composables'",
      /@fit-internal\/composables/,
    ],
    ['未知组件目录', "import { x } from '../../unknown'", /\.\.\/\.\.\/unknown/],
    [
      '工作区路径',
      "import { FitButton } from '../../../../packages/ui/src/button'",
      /packages\/ui\/src\/button/,
    ],
  ]

  for (const [name, statement, pattern] of cases) {
    it(`${name}：报错包含组件名称、示例名称与原始路径`, () => {
      const source = `<script setup lang="ts" vapor>\n${statement}\n</script>\n`
      let error: unknown
      try {
        convertUi(source, {
          componentName: 'FitMenu',
          componentDir: 'menu',
          exampleName: 'collapse',
        })
      } catch (caught) {
        error = caught
      }
      expect(error, `${name} 应抛出错误`).toBeInstanceOf(Error)
      const message = (error as Error).message
      expect(message).toContain('FitMenu')
      expect(message).toContain('collapse')
      expect(message).toMatch(pattern)
    })
  }

  it('缺少 vapor 声明的 SFC 构建失败并报告组件/示例', () => {
    const source = `<script setup lang="ts">\nimport { FitInput } from '../index'\n</script>\n`
    expect(() => convertUi(source)).toThrow(/FitInput/)
    expect(() => convertUi(source)).toThrow(/basic/)
    expect(() => convertUi(source)).toThrow(/vapor/)
  })
})

describe('公开示例生成产物：真实包', () => {
  function discover(pkg: 'ui' | 'ai'): string[] {
    const prefix = pkg === 'ui' ? 'core' : 'ai'
    const srcDir = resolve(v2Root, 'packages', pkg, 'src')
    const ids: string[] = []
    for (const entry of readdirSync(srcDir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue
      const examplesDir = resolve(srcDir, entry.name, 'examples')
      if (!existsSync(examplesDir)) continue
      for (const file of readdirSync(examplesDir)) {
        if (file.endsWith('.vue')) ids.push(`${prefix}/${entry.name}/${file.replace(/\.vue$/, '')}`)
      }
    }
    return ids.sort()
  }

  for (const pkg of ['ui', 'ai'] as const) {
    it(`${pkg} 包：生成产物与源码实时转换一致，覆盖全部示例文件（自动发现）`, async () => {
      const root = resolve(v2Root, 'packages', pkg)
      const manifest = JSON.parse(readUtf8(resolve(root, 'src/generated/manifest.json'))) as {
        package: string
        components: { name: string; dir: string }[]
      }
      const fresh = await collectPublicExamples({
        root,
        kind: pkg,
        packageName: manifest.package,
        components: manifest.components as never,
      })
      const generated = JSON.parse(readUtf8(resolve(root, 'src/generated/examples.json'))) as {
        package: string
        kind: string
        examples: Record<string, string>
      }
      expect(generated).toEqual(fresh)
      const discovered = discover(pkg)
      expect(discovered.length).toBeGreaterThan(0)
      expect(Object.keys(generated.examples).sort()).toEqual(discovered)
      for (const [id, source] of Object.entries(generated.examples)) {
        expect(source, id).not.toMatch(/@fit-internal\//)
        expect(source, id).not.toMatch(/from\s+['"]\.{1,2}\//)
        expect(source, id).not.toMatch(/icons\/src|packages\//)
        expect(source, id).toMatch(/<script\b[^>]*\bvapor\b/)
      }
    })
  }

  it('真实示例：Input features / Menu collapse 内联图标，Avatar/Tag 使用公开类型', () => {
    const ui = JSON.parse(readUtf8(resolve(v2Root, 'packages/ui/src/generated/examples.json'))) as {
      examples: Record<string, string>
    }
    const inputFeatures = ui.examples['core/input/features'] ?? ''
    expect(inputFeatures).toContain('const searchIcon: FitIconData')
    expect(inputFeatures).toContain('const userIcon: FitIconData')
    expect(inputFeatures).toContain("import type { FitIconData } from '@geniusmanyxh/fit-ui'")
    expect(inputFeatures).toContain("import { FitInput } from '@geniusmanyxh/fit-ui/input'")
    expect(inputFeatures).not.toContain('icons/src')

    const menuCollapse = ui.examples['core/menu/collapse'] ?? ''
    expect(menuCollapse).toContain('const menuArrowIcon: FitIconData')
    expect(menuCollapse).toContain("import type { FitIconData } from '@geniusmanyxh/fit-ui'")
    expect(menuCollapse).toContain(
      "import { FitMenu, FitMenuItem, FitSubMenu } from '@geniusmanyxh/fit-ui/menu'",
    )
    expect(menuCollapse).not.toContain("'../icons'")

    const avatarBasic = ui.examples['core/avatar/basic'] ?? ''
    expect(avatarBasic).toContain("import type { FitSize } from '@geniusmanyxh/fit-ui'")
    const tagBasic = ui.examples['core/tag/basic'] ?? ''
    expect(tagBasic).toContain("import type { FitColor } from '@geniusmanyxh/fit-ui'")
    const tagVariants = ui.examples['core/tag/variants'] ?? ''
    expect(tagVariants).toContain("import type { FitSize, FitVariant } from '@geniusmanyxh/fit-ui'")
  })

  it('generatePackage 写入 examples.json；夹具示例含未支持内部引用时构建失败', async () => {
    const goodRoot = resolve(tmpRoot, 'u03-good-example')
    await mkdir(resolve(goodRoot, 'src'), { recursive: true })
    await cp(resolve(fixtureRoot, 'src'), resolve(goodRoot, 'src'), { recursive: true })
    await mkdir(resolve(goodRoot, 'src/probe-a/examples'), { recursive: true })
    await writeFile(
      resolve(goodRoot, 'src/probe-a/examples/basic.vue'),
      `<script setup lang="ts" vapor>\nimport { FitProbeA } from '../index'\n</script>\n\n<template>\n  <FitProbeA />\n</template>\n`,
      'utf-8',
    )
    await generatePackage({ root: goodRoot, kind: 'ui', packageName: '@fit-fixtures/u03-good' })
    const generated = JSON.parse(
      await readFile(resolve(goodRoot, 'src/generated/examples.json'), 'utf-8'),
    ) as { examples: Record<string, string> }
    expect(generated.examples['core/probe-a/basic']).toContain(
      "import { FitProbeA } from '@fit-fixtures/u03-good/probe-a'",
    )

    const badRoot = resolve(tmpRoot, 'u03-bad-example')
    await mkdir(resolve(badRoot, 'src'), { recursive: true })
    await cp(resolve(fixtureRoot, 'src'), resolve(badRoot, 'src'), { recursive: true })
    await mkdir(resolve(badRoot, 'src/probe-a/examples'), { recursive: true })
    await writeFile(
      resolve(badRoot, 'src/probe-a/examples/basic.vue'),
      `<script setup lang="ts" vapor>\nimport { icon } from '../icons'\n</script>\n`,
      'utf-8',
    )
    await expect(
      generatePackage({ root: badRoot, kind: 'ui', packageName: '@fit-fixtures/u03-bad' }),
    ).rejects.toThrow(/FitProbeA.*basic.*\.\.\/icons|FitProbeA[\s\S]*basic[\s\S]*\.\.\/icons/)
  })
})

describe('文档质量检查与同步修复', () => {
  it('check:api 零差异、零缺页', () => {
    const result = runCli('apps/docs/scripts/check-api.mjs', [])
    expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0)
    expect(result.stdout).toContain('缺页 0')
    expect(result.stdout).toContain('差异 0 条')
  })

  it('check:coverage 从仓库根读取迁移清单并正常执行、无缺页', () => {
    const result = runCli('apps/docs/scripts/check-coverage.mjs', [])
    expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0)
    expect(result.stdout).toContain('missing 0')
    expect(result.stdout).toContain('config-provider')
  })

  it('README 1.x 源码位置指向 Git 历史参考提交 7959d1f', () => {
    const readme = readUtf8(resolve(v2Root, 'README.md'))
    expect(readme).toContain('7959d1f')
    expect(readme).not.toContain('1.x 源码保留在 `dev-vite8` 分支')
  })

  it('文档代码块：SFC 均声明 vapor，根入口值导入均配合 /style', () => {
    const docsRoot = resolve(v2Root, 'apps/docs')
    const files: string[] = []
    const walk = (dir: string) => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const full = resolve(dir, entry.name)
        if (entry.isDirectory()) {
          if (entry.name === 'node_modules' || entry.name === '.vitepress') continue
          walk(full)
        } else if (entry.name.endsWith('.md')) {
          files.push(full)
        }
      }
    }
    walk(docsRoot)
    expect(files.length).toBeGreaterThan(0)
    const problems: string[] = []
    for (const file of files) {
      const text = readUtf8(file)
      for (const match of text.matchAll(/```(\w*)[^\n]*\n([\s\S]*?)```/g)) {
        const code = match[2] ?? ''
        for (const script of code.matchAll(/<script[^>]*>/g)) {
          if (!/\bvapor\b/.test(script[0])) problems.push(`${file}: ${script[0]}`)
        }
        const rootValueImports = [
          ...code.matchAll(
            /^import\s+(?!type\b)[^\n]*from\s+['"]@geniusmanyxh\/fit-(?:ui|ai)['"]/gm,
          ),
        ]
        if (rootValueImports.length > 0) {
          const hasStyle = /import\s+['"]@geniusmanyxh\/fit-(?:ui|ai)\/style['"]/.test(code)
          if (!hasStyle) problems.push(`${file}: 根入口值导入缺少 /style`)
        }
      }
    }
    expect(problems).toEqual([])
  })
})
