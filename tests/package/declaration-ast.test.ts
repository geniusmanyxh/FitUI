// U01 声明管线 AST 单元测试：内部模块引用收集/改写（普通导入、类型再导出、import() 类型表达式）、
// 公开类型模块生成幂等性、发布声明依赖校验（私有模块/相对引用/未声明依赖）。
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  PUBLIC_TYPE_NAMES,
  collectDeclarationDependencies,
  generatePublicTypesModule,
  rewriteInternalTypeReferences,
  validatePublishedDeclarations,
} from '../../internal/build/src/index'
import { ensurePacked } from '../treeshake/real-consumer'
import { readUtf8, v2Root } from './helpers'

const exportedNames = new Set<string>(PUBLIC_TYPE_NAMES)

describe('发布声明 AST 管线', () => {
  it('collectDeclarationDependencies 识别普通导入、类型再导出、import() 类型表达式与 declare module', () => {
    const text = [
      "import type { FitSize } from '@fit-internal/theme'",
      "export type { FitColor } from '@fit-internal/theme'",
      "type Variant = import('@fit-internal/theme').FitVariant",
      "import { type FitTeleportProps } from '@fit-internal/composables'",
      "declare module '@fit-internal/theme' {}",
      '',
    ].join('\n')
    const deps = collectDeclarationDependencies('dist/button/types.d.ts', text)
    expect(deps.map((d) => d.kind)).toEqual(['import', 'export', 'import-type', 'import', 'module'])
    expect(deps.map((d) => d.specifier)).toEqual([
      '@fit-internal/theme',
      '@fit-internal/theme',
      '@fit-internal/theme',
      '@fit-internal/composables',
      '@fit-internal/theme',
    ])
    expect(deps[0]?.names).toEqual(['FitSize'])
    expect(deps[1]?.names).toEqual(['FitColor'])
    expect(deps[2]?.names).toEqual(['FitVariant'])
    expect(deps[3]?.names).toEqual(['FitTeleportProps'])
  })

  it('rewriteInternalTypeReferences 改写三类内部引用并保留外部 import() 与注释', () => {
    const text = [
      '// 保留注释',
      "import type { FitSize } from '@fit-internal/theme'",
      "export type { FitColor } from '@fit-internal/theme'",
      "import { type FitTeleportProps } from '@fit-internal/composables'",
      "type Variant = import('@fit-internal/theme').FitVariant",
      "type VueRef = import('vue').Ref<string>",
      "export type * from '@fit-internal/theme'",
      '',
    ].join('\n')
    const result = rewriteInternalTypeReferences('dist/button/types.d.ts', text, {
      resolveSpecifier: (specifier) => {
        if (specifier === '@fit-internal/theme' || specifier === '@fit-internal/composables') {
          return '../types'
        }
        throw new Error(`未支持的内部模块引用: ${specifier}`)
      },
      exportedNames,
    })
    expect(result.rewritten).toBe(5)
    expect(result.text).toContain('// 保留注释')
    expect(result.text).toContain("import type { FitSize } from '../types'")
    expect(result.text).toContain("export type { FitColor } from '../types'")
    expect(result.text).toContain("import { type FitTeleportProps } from '../types'")
    expect(result.text).toContain("type Variant = import('../types').FitVariant")
    expect(result.text).toContain("export type * from '../types'")
    expect(result.text).toContain("type VueRef = import('vue').Ref<string>")
    expect(result.text).not.toContain('@fit-internal/')
    const deps = collectDeclarationDependencies('dist/button/types.d.ts', result.text)
    expect(deps.every((d) => !d.specifier.startsWith('@fit-internal/'))).toBe(true)
    expect(deps.filter((d) => d.specifier === '../types')).toHaveLength(5)
  })

  it('rewriteInternalTypeReferences 对未公开类型名与未支持内部模块 fail-fast', () => {
    expect(() =>
      rewriteInternalTypeReferences(
        'dist/x.d.ts',
        "import type { FitUnknown } from '@fit-internal/theme'",
        { resolveSpecifier: () => '../types', exportedNames },
      ),
    ).toThrow(/FitUnknown/)
    expect(() =>
      rewriteInternalTypeReferences(
        'dist/x.d.ts',
        "import type { FitIconData } from '@fit-internal/icons'",
        {
          resolveSpecifier: (specifier) => {
            throw new Error(`未支持的内部模块引用: ${specifier}`)
          },
          exportedNames,
        },
      ),
    ).toThrow(/未支持的内部模块引用/)
    expect(() =>
      rewriteInternalTypeReferences('dist/x.d.ts', "declare module '@fit-internal/theme' {}", {
        resolveSpecifier: () => '../types',
        exportedNames,
      }),
    ).toThrow(/内部环境模块/)
  })

  it('generatePublicTypesModule 从内部主题类型生成自包含模块且与仓库产物一致', async () => {
    const tmp = resolve(v2Root, 'node_modules/.cache/u01-public-types-gen')
    rmSync(tmp, { recursive: true, force: true })
    mkdirSync(resolve(tmp, 'src'), { recursive: true })
    const generated = await generatePublicTypesModule(tmp)
    const text = readUtf8(generated.file)
    expect(generated.names).toEqual([...PUBLIC_TYPE_NAMES])
    expect(collectDeclarationDependencies(generated.file, text)).toEqual([])
    for (const name of ['FitSize', 'FitColor', 'FitVariant', 'FitThemeMode', 'FitResolvedTheme']) {
      expect(text).toContain(`export type ${name} =`)
    }
    expect(text).toContain('export interface FitTeleportProps')
    expect(text).toBe(readUtf8(resolve(v2Root, 'packages/ui/src/types.ts')))
  })

  it('validatePublishedDeclarations 检出私有模块、无法解析的相对引用与未声明依赖', async () => {
    const tmp = resolve(v2Root, 'node_modules/.cache/u01-declaration-validate')
    rmSync(tmp, { recursive: true, force: true })
    mkdirSync(resolve(tmp, 'dist'), { recursive: true })
    writeFileSync(
      resolve(tmp, 'package.json'),
      `${JSON.stringify({ name: 'validate-probe', private: true, peerDependencies: { vue: '*' } })}\n`,
      'utf-8',
    )
    writeFileSync(
      resolve(tmp, 'dist/index.d.ts'),
      [
        "import type { FitSize } from '@fit-internal/theme'",
        "import type { Missing } from './missing'",
        "import type { Undeclared } from 'undeclared-pkg'",
        '',
      ].join('\n'),
      'utf-8',
    )
    const errors = await validatePublishedDeclarations(tmp)
    expect(errors.some((e) => e.includes('@fit-internal/theme'))).toBe(true)
    expect(errors.some((e) => e.includes('./missing'))).toBe(true)
    expect(errors.some((e) => e.includes('undeclared-pkg'))).toBe(true)
  })

  it('真实包发布声明通过 AST 依赖校验：无私有模块、相对引用可解析、公共类型模块自包含', async () => {
    ensurePacked()
    const uiErrors = await validatePublishedDeclarations(resolve(v2Root, 'packages/ui'), {
      requiredPublicTypes: PUBLIC_TYPE_NAMES,
    })
    expect(uiErrors).toEqual([])
    const aiErrors = await validatePublishedDeclarations(resolve(v2Root, 'packages/ai'))
    expect(aiErrors).toEqual([])
  }, 480_000)
})
