// Markdown 解析与代码高亮辅助（纯逻辑，无 Vue 依赖）。
// shiki 仅经组件内 dynamic import('shiki') 按需加载，本模块不静态引入 shiki 运行时。
import MarkdownIt from 'markdown-it'
import type { RendererRule, Token } from 'markdown-it'
import type { ThemedToken } from 'shiki'

/** 高亮 token 语义类型（配色映射既有语义色变量，与 C11 CodeBlock 一致）。 */
export type FitAiCodeTokenType =
  | 'plain'
  | 'comment'
  | 'keyword'
  | 'string'
  | 'number'
  | 'function'
  | 'tag'
  | 'attr'
  | 'property'
  | 'punctuation'

export interface FitAiCodeToken {
  text: string
  type: FitAiCodeTokenType
}

export type FitAiCodeLine = FitAiCodeToken[]

/** 顶层块：代码块走高亮 token 结构，其余块渲染为受控 HTML 字符串。 */
export type FitAiMarkdownBlock =
  | { type: 'html'; html: string }
  | { type: 'code'; lang: string; code: string }

// ---------- 链接/图片协议白名单 ----------

const SAFE_LINK_PROTOCOL = /^(?:https?:|mailto:|tel:)/i
const SAFE_IMAGE_PROTOCOL = /^https?:/i
const ANY_PROTOCOL = /^[a-z][a-z0-9+.-]*:/i

/** 去掉空白/控制字符（U+0000..U+0020、U+007F）后判定协议，防 `java\tscript:` 之类绕过。 */
function stripControlChars(url: string): string {
  let out = ''
  for (const ch of url) {
    const code = ch.codePointAt(0) as number
    if (code > 0x20 && code !== 0x7f) out += ch
  }
  return out
}

/** 链接白名单：http/https/mailto/tel 与无协议相对地址；其余（javascript:/data: 等）拒绝。 */
export function isSafeLink(url: string): boolean {
  const normalized = stripControlChars(url)
  if (SAFE_LINK_PROTOCOL.test(normalized)) return true
  return !ANY_PROTOCOL.test(normalized)
}

/** 图片白名单：仅 http/https 与无协议相对地址（mailto/tel/data: 对图片无意义或不安全）。 */
function isSafeImageSrc(url: string): boolean {
  const normalized = stripControlChars(url)
  if (SAFE_IMAGE_PROTOCOL.test(normalized)) return true
  return !ANY_PROTOCOL.test(normalized)
}

// ---------- markdown-it 实例（html:false 转义原始 HTML，linkify 关闭，软换行开） ----------

const md = new MarkdownIt({ html: false, linkify: false, breaks: true })
md.validateLink = isSafeLink

const fallbackRule: RendererRule = (tokens, idx, options, _env, self) =>
  self.renderToken(tokens, idx, options)

const baseLinkOpen = md.renderer.rules.link_open ?? fallbackRule
md.renderer.rules.link_open = (tokens, idx, options, env, self) => {
  const token = tokens[idx] as Token
  token.attrSet('rel', 'noopener noreferrer')
  // target 判定与 isSafeLink 同口径：先剔除空白/控制字符再判协议（评审 minor-3）。
  if (SAFE_IMAGE_PROTOCOL.test(stripControlChars(String(token.attrGet('href') ?? ''))))
    token.attrSet('target', '_blank')
  return baseLinkOpen(tokens, idx, options, env, self)
}

md.renderer.rules.image = (tokens, idx, options, env, self) => {
  const token = tokens[idx] as Token
  const alt = self.renderInlineAsText(token.children ?? [], options, env)
  if (!isSafeImageSrc(String(token.attrGet('src') ?? ''))) return md.utils.escapeHtml(alt)
  token.attrSet('alt', alt)
  return self.renderToken(tokens, idx, options)
}

/** 内部：markdown-it 实例（增量解析模块复用同一渲染规则，不从组件公开入口导出）。 */
export const markdownEngine = md

/** 内部：按顶层块切分 token 序列（全量解析与增量解析共用）。 */
export function groupTopLevelTokens(tokens: Token[]): Token[][] {
  const groups: Token[][] = []
  let i = 0
  while (i < tokens.length) {
    const start = i
    if ((tokens[i] as Token).nesting === 1) {
      let depth = 0
      do {
        depth += (tokens[i] as Token).nesting
        i += 1
      } while (i < tokens.length && depth > 0)
    } else {
      i += 1
    }
    groups.push(tokens.slice(start, i))
  }
  return groups
}

/** 内部：由顶层 token 组构建块（代码块提取语言与代码，其余渲染为受控 HTML）。 */
export function renderTopLevelBlock(slice: Token[]): FitAiMarkdownBlock {
  const head = slice[0] as Token
  if (slice.length === 1 && (head.type === 'fence' || head.type === 'code_block')) {
    return {
      type: 'code',
      lang: normalizeLang(head.info),
      code: head.content.replace(/\n$/, ''),
    }
  }
  return { type: 'html', html: md.renderer.render(slice, md.options, {}) }
}

/** 按顶层块分组解析：流式追加时未变化块的 HTML 字符串保持相等，避免整树重建。 */
export function parseMarkdownBlocks(content: string): FitAiMarkdownBlock[] {
  const tokens = md.parse(content, {})
  return groupTopLevelTokens(tokens).map(renderTopLevelBlock)
}

// ---------- 语言归一化与可高亮判定 ----------

const LANG_ALIASES: Record<string, string> = {
  js: 'javascript',
  ts: 'typescript',
  py: 'python',
  sh: 'bash',
  shell: 'bash',
  zsh: 'bash',
  'c++': 'cpp',
  cs: 'csharp',
  rs: 'rust',
  rb: 'ruby',
  md: 'markdown',
  yml: 'yaml',
  docker: 'dockerfile',
}

/** 常见受支持语言白名单：不在名单内不触发 shiki 加载（加载后仍按 bundledLanguages 兜底）。 */
const HIGHLIGHTABLE_LANGS = new Set([
  'javascript',
  'typescript',
  'jsx',
  'tsx',
  'json',
  'yaml',
  'markdown',
  'html',
  'vue',
  'css',
  'scss',
  'less',
  'xml',
  'sql',
  'bash',
  'python',
  'java',
  'c',
  'cpp',
  'csharp',
  'go',
  'rust',
  'ruby',
  'php',
  'kotlin',
  'swift',
  'dart',
  'lua',
  'r',
  'perl',
  'dockerfile',
  'toml',
  'ini',
  'diff',
  'graphql',
])

export function normalizeLang(info: string): string {
  const raw = (info.trim().split(/\s+/)[0] as string).toLowerCase()
  return LANG_ALIASES[raw] ?? raw
}

export function isHighlightableLang(lang: string): boolean {
  return HIGHLIGHTABLE_LANGS.has(lang)
}

// ---------- token 结构 ----------

/** 未高亮降级：等宽纯文本按行拆分（空行保留占位）。 */
export function toPlainLines(code: string): FitAiCodeLine[] {
  return code.split('\n').map((text) => (text ? [{ text, type: 'plain' as const }] : []))
}

/** 取 explanation 最深层 scopeName，按前缀映射语义类型（其余归 plain）。 */
export function tokenTypeFromScopes(token: ThemedToken): FitAiCodeTokenType {
  const explanation = token.explanation ?? []
  const last = explanation[explanation.length - 1]
  const scopes = last?.scopes ?? []
  const scope = scopes[scopes.length - 1]?.scopeName ?? ''
  if (scope.startsWith('comment')) return 'comment'
  if (scope.startsWith('string')) return 'string'
  if (scope.startsWith('constant.numeric')) return 'number'
  if (scope.startsWith('keyword') || scope.startsWith('storage')) return 'keyword'
  if (scope.startsWith('entity.name.function') || scope.startsWith('support.function'))
    return 'function'
  if (scope.startsWith('entity.name.tag')) return 'tag'
  if (scope.startsWith('entity.other.attribute-name')) return 'attr'
  if (
    scope.startsWith('variable.other.property') ||
    scope.startsWith('support.type.property-name') ||
    scope.startsWith('meta.object-literal.key')
  )
    return 'property'
  if (scope.startsWith('punctuation')) return 'punctuation'
  return 'plain'
}
