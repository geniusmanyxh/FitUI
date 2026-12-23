// Vapor 自动导入插件模板：由生成器复制到各组件包 src/vite/plugin.ts。
// ADR-001 第 8 条：unplugin-vue-components 对 Vapor codegen 不兼容，
// 必须在 SFC 源码层（enforce:pre）识别白名单标签并注入静态 import。
import { parse } from 'vue/compiler-sfc'
import type { Plugin } from 'vite'

export interface VaporAutoImportOptions {
  /** 组件名 → 模块来源；字符串为命名导入，对象 default:true 为默认导入（可直接指向 SFC）。 */
  components: Record<string, string | { from: string; default?: boolean }>
}

interface TemplateNode {
  type: number
  tag?: string
  children?: TemplateNode[]
}

function toPascalCase(tag: string): string {
  return tag
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('')
}

function collectTags(node: TemplateNode, used: Set<string>): void {
  // NodeTypes.ELEMENT === 1
  if (node.type === 1 && typeof node.tag === 'string') used.add(node.tag)
  for (const child of node.children ?? []) collectTags(child, used)
}

/**
 * 仅检查真实绑定（import 子句/局部声明），避免注释或字符串中提及组件名导致漏注入。
 * 区分值绑定与 type-only 绑定：import type / 内联 type 说明符不提供运行时值。
 */
function scriptBindingKind(content: string, name: string): 'value' | 'type' | null {
  const nameRe = new RegExp(`\\b${name}\\b`)
  for (const m of content.matchAll(/import\s+([^'"]*?)\s*from\s*['"]/g)) {
    const clause = (m[1] ?? '').trim()
    if (!nameRe.test(clause)) continue
    const wholeType = /^type\b/.test(clause)
    const named = clause.match(/\{([^}]*)\}/)?.[1]
    if (named !== undefined) {
      for (const spec of named.split(',')) {
        const pm = spec
          .trim()
          .match(/^(type\s+)?([A-Za-z_$][\w$]*)(?:\s+as\s+([A-Za-z_$][\w$]*))?$/)
        if (!pm) continue
        const local = pm[3] ?? pm[2]
        if (local === name) return wholeType || pm[1] ? 'type' : 'value'
      }
    }
    const rest = clause.replace(/^type\b/, '').replace(/\{[^}]*\}/, '')
    const ns = rest.match(/\*\s+as\s+([A-Za-z_$][\w$]*)/)
    if (ns?.[1] === name) return wholeType ? 'type' : 'value'
    const def = rest.match(/(?:^|,)\s*([A-Za-z_$][\w$]*)\s*(?:,|$)/)
    if (def?.[1] === name) return wholeType ? 'type' : 'value'
  }
  // 局部声明：简单标识符与解构模式（const { FitX } = / const [FitX] =）均构成绑定
  for (const m of content.matchAll(
    /(?:const|let|var)\s+(\{[^}]*\}|\[[^\]]*\]|[A-Za-z_$][\w$]*)/g,
  )) {
    if (nameRe.test(m[1] ?? '')) return 'value'
  }
  for (const m of content.matchAll(/(?:function|class)\s+([A-Za-z_$][\w$]*)/g)) {
    if (m[1] === name) return 'value'
  }
  return null
}

export function createVaporAutoImport(options: VaporAutoImportOptions): Plugin {
  const entries = Object.entries(options.components)
  return {
    name: 'fit-vapor-auto-import',
    enforce: 'pre',
    transform(code, id) {
      const file = id.split('?')[0] ?? ''
      if (!file.endsWith('.vue')) return null
      const { descriptor } = parse(code, { filename: file })
      // compiler-sfc 会丢弃内容为空的 <script setup> 块，vapor 标记须同时检查源码标签
      const scriptTags = code.match(/<script\b[^>]*>/g) ?? []
      // 精确匹配 attribute 名 vapor，避免 data-vapor-foo 等自定义属性误判
      const isVapor =
        descriptor.template?.attrs.vapor !== undefined ||
        scriptTags.some((tag) => /\svapor(?=[\s=/>]|$)/.test(tag))
      if (!isVapor || !descriptor.template) return null

      const used = new Set<string>()
      collectTags(descriptor.template.ast as unknown as TemplateNode, used)

      const setup = descriptor.scriptSetup
      // 普通 <script> 块的顶层绑定同样对模板可见，须一并去重
      const blocks = [setup?.content, descriptor.script?.content].filter(
        (c): c is string => typeof c === 'string',
      )
      const pending = entries.filter(([name]) => {
        const hit = used.has(name) || [...used].some((tag) => toPascalCase(tag) === name)
        if (!hit) return false
        let typeOnly = false
        for (const content of blocks) {
          const kind = scriptBindingKind(content, name)
          // 已存在同名值绑定（import/局部定义）时不重复注入
          if (kind === 'value') return false
          if (kind === 'type') typeOnly = true
        }
        // 决策：type-only 同名绑定 fail-fast。注入运行时 import 会与其重复声明；
        // 别名注入则模板仍解析到 type 绑定，无法两全，故报错要求消费方移除/改名。
        if (typeOnly) {
          throw new Error(
            `[fit-vapor-auto-import] ${file}: ${name} 存在 type-only import（import type），` +
              '无法注入运行时绑定；请移除该 type import 或改用其他名称',
          )
        }
        return true
      })
      if (pending.length === 0) return null

      const lines = pending
        .map(([name, spec]) => {
          const source = typeof spec === 'string' ? spec : spec.from
          const isDefault = typeof spec === 'string' ? false : (spec.default ?? false)
          return isDefault
            ? `import ${name} from '${source}'`
            : `import { ${name} } from '${source}'`
        })
        .join('\n')

      if (setup) {
        const end = setup.loc.end.offset
        return { code: `${code.slice(0, end)}\n${lines}\n${code.slice(end)}`, map: null }
      }
      // 空 <script setup> 被 parse 丢弃：向源码中该空块注入，避免产生重复 setup 块
      const emptySetup = code.match(/<script\b[^>]*\bsetup\b[^>]*>\s*<\/script>/)
      if (emptySetup?.index !== undefined) {
        const insertAt = emptySetup.index + emptySetup[0].length - '</script>'.length
        return { code: `${code.slice(0, insertAt)}\n${lines}\n${code.slice(insertAt)}`, map: null }
      }
      // 模板-only vapor SFC：新建 script setup 块承载注入的 import
      const templateStart = code.indexOf('<template')
      if (templateStart < 0) return null
      const block = `<script setup lang="ts" vapor>\n${lines}\n</script>\n\n`
      return { code: code.slice(0, templateStart) + block + code.slice(templateStart), map: null }
    },
  }
}
