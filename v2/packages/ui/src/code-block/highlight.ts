/**
 * 轻量自研 tokenizer（零第三方依赖，经动态 import 异步按需加载）。
 * 输出 行 × token 结构，由组件以 span 文本渲染（禁 v-html，天然免注入）。
 * token 语义类型映射主题既有语义色变量，明暗两套自动切换，禁自创色值。
 */
import type { FitCodeLanguage } from './types'

/** token 语义类型。 */
export type FitCodeTokenType =
  | 'comment'
  | 'keyword'
  | 'string'
  | 'number'
  | 'function'
  | 'tag'
  | 'attr'
  | 'property'
  | 'punctuation'
  | 'plain'

/** 单个高亮片段。 */
export interface FitCodeToken {
  text: string
  type: FitCodeTokenType
}

const JS_KEYWORDS = new Set([
  'const',
  'let',
  'var',
  'function',
  'return',
  'if',
  'else',
  'for',
  'while',
  'do',
  'switch',
  'case',
  'break',
  'continue',
  'new',
  'class',
  'extends',
  'super',
  'import',
  'export',
  'from',
  'default',
  'async',
  'await',
  'try',
  'catch',
  'finally',
  'throw',
  'typeof',
  'instanceof',
  'in',
  'of',
  'delete',
  'void',
  'yield',
  'static',
  'this',
  'null',
  'undefined',
  'true',
  'false',
])
const TS_KEYWORDS = new Set([
  ...JS_KEYWORDS,
  'interface',
  'type',
  'enum',
  'implements',
  'readonly',
  'public',
  'private',
  'protected',
  'namespace',
  'declare',
  'as',
  'satisfies',
  'keyof',
  'infer',
  'abstract',
])

/** 按换行把 token 流拆成行（块注释/模板字符串跨行时逐行保持语义类型）。 */
function splitLines(tokens: FitCodeToken[]): FitCodeToken[][] {
  const lines: FitCodeToken[][] = [[]]
  for (const token of tokens) {
    const parts = token.text.split('\n')
    parts.forEach((part, index) => {
      if (index > 0) lines.push([])
      if (part) lines[lines.length - 1]!.push({ text: part, type: token.type })
    })
  }
  return lines
}

/** 构造 sticky 匹配器：命中即前进 pos，未命中返回 null。 */
function createMatcher(code: string) {
  let pos = 0
  return {
    match(re: RegExp): string | null {
      re.lastIndex = pos
      const result = re.exec(code)
      if (!result) return null
      pos = re.lastIndex
      return result[0]
    },
    peek(re: RegExp): boolean {
      re.lastIndex = pos
      return re.test(code)
    },
    rest(): string {
      return code.slice(pos, pos + 1)
    },
    advance(): void {
      pos += 1
    },
    done(): boolean {
      return pos >= code.length
    },
  }
}

const RE_JS_COMMENT = /\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)/y
const RE_JS_STRING = /'(?:\\[\s\S]|[^'\\\n])*'?|"(?:\\[\s\S]|[^"\\\n])*"?|`(?:\\[\s\S]|[^`\\])*`?/y
const RE_JS_NUMBER = /0[xX][\da-fA-F]+|0[bB][01]+|0[oO][0-7]+|\d[\d_]*(?:\.\d+)?(?:[eE][+-]?\d+)?/y
const RE_JS_IDENT = /[A-Za-z_$][\w$]*/y
const RE_JS_CALL = /\s*\(/y
const RE_PUNCT = /[{}()[\];,.:=+\-*/%<>!&|?~^]+/y
const RE_SPACE = /\s+/y

function tokenizeJs(code: string, language: 'js' | 'ts'): FitCodeToken[] {
  const keywords = language === 'ts' ? TS_KEYWORDS : JS_KEYWORDS
  const tokens: FitCodeToken[] = []
  const m = createMatcher(code)
  const push = (text: string, type: FitCodeTokenType): void => {
    if (text) tokens.push({ text, type })
  }
  while (!m.done()) {
    const comment = m.match(RE_JS_COMMENT)
    if (comment != null) {
      push(comment, 'comment')
      continue
    }
    const str = m.match(RE_JS_STRING)
    if (str != null) {
      push(str, 'string')
      continue
    }
    const num = m.match(RE_JS_NUMBER)
    if (num != null) {
      push(num, 'number')
      continue
    }
    const ident = m.match(RE_JS_IDENT)
    if (ident != null) {
      push(ident, keywords.has(ident) ? 'keyword' : m.peek(RE_JS_CALL) ? 'function' : 'plain')
      continue
    }
    const punct = m.match(RE_PUNCT)
    if (punct != null) {
      push(punct, 'punctuation')
      continue
    }
    const space = m.match(RE_SPACE)
    if (space != null) {
      push(space, 'plain')
      continue
    }
    push(m.rest(), 'plain')
    m.advance()
  }
  return tokens
}

const RE_CSS_COMMENT = /\/\*[\s\S]*?(?:\*\/|$)/y
const RE_CSS_AT = /@[\w-]+/y
const RE_CSS_HEX = /#[0-9a-fA-F]{3,8}\b/y
const RE_CSS_NUMBER = /-?(?:\d+\.?\d*|\.\d+)(?:%|[a-zA-Z]+)?/y
const RE_CSS_IDENT = /[A-Za-z_-][\w-]*/y
const RE_CSS_COLON = /\s*:/y
const RE_CSS_PUNCT = /[{}();:,>+~.*[\]=!-]/y
const RE_CSS_STRING = /'(?:\\[\s\S]|[^'\\\n])*'?|"(?:\\[\s\S]|[^"\\\n])*"?/y

function tokenizeCss(code: string): FitCodeToken[] {
  const tokens: FitCodeToken[] = []
  const m = createMatcher(code)
  const push = (text: string, type: FitCodeTokenType): void => {
    if (text) tokens.push({ text, type })
  }
  while (!m.done()) {
    const comment = m.match(RE_CSS_COMMENT)
    if (comment != null) {
      push(comment, 'comment')
      continue
    }
    const str = m.match(RE_CSS_STRING)
    if (str != null) {
      push(str, 'string')
      continue
    }
    const at = m.match(RE_CSS_AT)
    if (at != null) {
      push(at, 'keyword')
      continue
    }
    const hex = m.match(RE_CSS_HEX)
    if (hex != null) {
      push(hex, 'number')
      continue
    }
    const num = m.match(RE_CSS_NUMBER)
    if (num != null) {
      push(num, 'number')
      continue
    }
    const ident = m.match(RE_CSS_IDENT)
    if (ident != null) {
      push(ident, m.peek(RE_CSS_COLON) ? 'property' : 'plain')
      continue
    }
    const punct = m.match(RE_CSS_PUNCT)
    if (punct != null) {
      push(punct, 'punctuation')
      continue
    }
    const space = m.match(RE_SPACE)
    if (space != null) {
      push(space, 'plain')
      continue
    }
    push(m.rest(), 'plain')
    m.advance()
  }
  return tokens
}

const RE_HTML_COMMENT = /<!--[\s\S]*?(?:-->|$)/y
const RE_HTML_DOCTYPE = /<!DOCTYPE[^>]*>/iy
const RE_HTML_OPEN = /<\/?/y
const RE_HTML_TEXT = /[^<]+/y
const RE_HTML_NAME = /[A-Za-z][\w-]*/y
const RE_HTML_ATTR = /[A-Za-z_:@][\w:.-]*/y
const RE_HTML_PUNCT = /[=/]/y
const RE_HTML_CLOSE = />/y

function tokenizeHtml(code: string): FitCodeToken[] {
  const tokens: FitCodeToken[] = []
  const m = createMatcher(code)
  const push = (text: string, type: FitCodeTokenType): void => {
    if (text) tokens.push({ text, type })
  }
  let inTag = false
  let expectName = false
  while (!m.done()) {
    if (!inTag) {
      const comment = m.match(RE_HTML_COMMENT)
      if (comment != null) {
        push(comment, 'comment')
        continue
      }
      const doctype = m.match(RE_HTML_DOCTYPE)
      if (doctype != null) {
        push(doctype, 'keyword')
        continue
      }
      const open = m.match(RE_HTML_OPEN)
      if (open != null) {
        push(open, 'punctuation')
        inTag = true
        expectName = true
        continue
      }
      const text = m.match(RE_HTML_TEXT)
      if (text != null) {
        push(text, 'plain')
        continue
      }
      push(m.rest(), 'plain')
      m.advance()
      continue
    }
    if (expectName) {
      const name = m.match(RE_HTML_NAME)
      if (name != null) {
        push(name, 'tag')
        expectName = false
        continue
      }
      // `<` 后不是合法标签名：退回文本模式
      inTag = false
      expectName = false
      continue
    }
    const close = m.match(RE_HTML_CLOSE)
    if (close != null) {
      push(close, 'punctuation')
      inTag = false
      continue
    }
    const str = m.match(RE_CSS_STRING)
    if (str != null) {
      push(str, 'string')
      continue
    }
    const attr = m.match(RE_HTML_ATTR)
    if (attr != null) {
      push(attr, 'attr')
      continue
    }
    const punct = m.match(RE_HTML_PUNCT)
    if (punct != null) {
      push(punct, 'punctuation')
      continue
    }
    const space = m.match(RE_SPACE)
    if (space != null) {
      push(space, 'plain')
      continue
    }
    push(m.rest(), 'plain')
    m.advance()
  }
  return tokens
}

/** 高亮入口：返回 行 × token；plaintext 整段按行 plain。 */
export function highlight(code: string, language: FitCodeLanguage): FitCodeToken[][] {
  if (language === 'plaintext') {
    return splitLines([{ text: code, type: 'plain' }])
  }
  if (language === 'html') return splitLines(tokenizeHtml(code))
  if (language === 'css') return splitLines(tokenizeCss(code))
  return splitLines(tokenizeJs(code, language))
}
