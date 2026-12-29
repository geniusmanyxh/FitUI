// R02 公开 API 冻结清单生成与变更对比检查（ADR-011 §4）。
// 冻结内容全部来自真实源码（manifest.json / SFC / types.ts / index.ts / package.json exports）：
// 组件 props（名称/类型/必填/默认值）、events（名称/载荷）、slots（名称/props）、exposes（名称/签名）、
// 公开导出类型及定义、包级导出子路径与公开值导出。版本号字段仅记录、不参与比较（R09 升版本不失败）。
// 纯函数导出供 tests/unit/scripts/api-freeze.test.ts 使用；CLI 对比当前源码与冻结基线，
// 支持 --write 重建基线（仅供 Lead 显式使用）。
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

export const SCHEMA_VERSION = 1
export const FREEZE_RELATIVE_PATH = 'docs/superpowers/api/public-api-freeze.json'

const PACKAGE_SPECS = [
  { kind: 'ui', name: '@geniusmanyxh/fit-ui' },
  { kind: 'ai', name: '@geniusmanyxh/fit-ai' },
]

function compareNames(a, b) {
  return a < b ? -1 : a > b ? 1 : 0
}

function skipWhitespace(text, index) {
  let i = index
  while (i < text.length && /\s/.test(text[i])) i++
  return i
}

/** 将 // 与块注释替换为空格（保留字符串字面量与换行，长度不变便于索引对齐）。 */
function maskComments(code) {
  const out = code.split('')
  let quote = null
  for (let i = 0; i < code.length; i++) {
    const ch = code[i]
    const next = code[i + 1]
    if (quote) {
      if (ch === '\\') i++
      else if (ch === quote) quote = null
      continue
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      quote = ch
      continue
    }
    if (ch === '/' && next === '/') {
      while (i < code.length && code[i] !== '\n') {
        out[i] = ' '
        i++
      }
      continue
    }
    if (ch === '/' && next === '*') {
      out[i] = ' '
      if (i + 1 < code.length) out[i + 1] = ' '
      i += 2
      while (i < code.length && !(code[i] === '*' && code[i + 1] === '/')) {
        if (code[i] !== '\n') out[i] = ' '
        i++
      }
      if (i < code.length) {
        out[i] = ' '
        if (i + 1 < code.length) out[i + 1] = ' '
        i++
      }
    }
  }
  return out.join('')
}

/** 从 openIdx 开始寻找配对的闭合符号（尊重字符串字面量；尖括号忽略 => 箭头）。 */
function findMatching(text, openIdx, openChar = '(', closeChar = ')') {
  let depth = 0
  let quote = null
  for (let i = openIdx; i < text.length; i++) {
    const ch = text[i]
    if (quote) {
      if (ch === '\\') i++
      else if (ch === quote) quote = null
      continue
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      quote = ch
      continue
    }
    if (openChar === '<' && ch === '=' && text[i + 1] === '>') {
      i++
      continue
    }
    if (ch === openChar) depth++
    else if (ch === closeChar) {
      depth--
      if (depth === 0) return i
    }
  }
  return -1
}

/** 按顶层分隔符切分（忽略 {} [] () <> 与字符串内部；忽略 => 箭头）。 */
function splitTopLevel(text, separators = ',') {
  const parts = []
  let depth = 0
  let angle = 0
  let quote = null
  let start = 0
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    const next = text[i + 1]
    if (quote) {
      if (ch === '\\') i++
      else if (ch === quote) quote = null
      continue
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      quote = ch
      continue
    }
    if (ch === '=' && next === '>') {
      i++
      continue
    }
    if (ch === '(' || ch === '[' || ch === '{') depth++
    else if (ch === ')' || ch === ']' || ch === '}') depth = Math.max(0, depth - 1)
    else if (ch === '<') angle++
    else if (ch === '>') angle = Math.max(0, angle - 1)
    else if (depth === 0 && angle === 0 && separators.includes(ch)) {
      parts.push(text.slice(start, i))
      start = i + 1
    }
  }
  parts.push(text.slice(start))
  return parts.map((part) => part.trim()).filter(Boolean)
}

/** 跳过空白与注释，返回下一个有效字符索引。 */
function nextSignificantIndex(text, start) {
  let i = start
  for (;;) {
    while (i < text.length && /\s/.test(text[i])) i++
    if (text[i] === '/' && text[i + 1] === '*') {
      const end = text.indexOf('*/', i + 2)
      i = end < 0 ? text.length : end + 2
      continue
    }
    if (text[i] === '/' && text[i + 1] === '/') {
      while (i < text.length && text[i] !== '\n') i++
      continue
    }
    return i
  }
}

/** 对象类型字面量内换行分隔的成员补 `; `，避免空白归一后成员粘连。 */
function joinTypeLines(text) {
  let out = ''
  let braceDepth = 0
  let quote = null
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    const next = text[i + 1]
    if (quote) {
      out += ch
      if (ch === '\\') {
        out += next ?? ''
        i++
      } else if (ch === quote) {
        quote = null
      }
      continue
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      quote = ch
      out += ch
      continue
    }
    if (ch === '{') {
      braceDepth++
      out += ch
      continue
    }
    if (ch === '}') {
      braceDepth = Math.max(0, braceDepth - 1)
      out += ch
      continue
    }
    if (ch === '\n' || ch === '\r') {
      let j = i
      while (j < text.length && /\s/.test(text[j])) j++
      const nextCh = text[j]
      const prev = out.trimEnd()
      const lastCh = prev[prev.length - 1]
      if (
        braceDepth > 0 &&
        lastCh !== '{' &&
        lastCh !== ';' &&
        lastCh !== ',' &&
        lastCh !== ':' &&
        lastCh !== '|' &&
        lastCh !== '&' &&
        lastCh !== '(' &&
        lastCh !== '=' &&
        !prev.endsWith('=>') &&
        nextCh !== '|' &&
        nextCh !== '&' &&
        nextCh !== '?' &&
        nextCh !== ':' &&
        nextCh !== ',' &&
        nextCh !== ')' &&
        nextCh !== '}' &&
        nextCh !== '=' &&
        nextCh !== '.'
      ) {
        out += '; '
      } else {
        out += ' '
      }
      i = j - 1
      continue
    }
    out += ch
  }
  return out
}

/** 归一化类型字符串：去注释、对象类型成员补分隔符、空白归一、规范操作符间距。 */
export function normalizeType(text) {
  return joinTypeLines(maskComments(String(text ?? '')))
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\s*\|\s*/g, ' | ')
    .replace(/\s*&\s*/g, ' & ')
    .replace(/\s*,\s*/g, ', ')
    .replace(/\s*=>\s*/g, ' => ')
    .replace(/^export\s+(?:declare\s+)?/, '')
}

function normalizeExpr(text) {
  return maskComments(String(text ?? ''))
    .replace(/\s+/g, ' ')
    .trim()
}

/** 解析类型体成员（属性 / 方法 / 调用签名），保留前导 JSDoc 以便提取默认值。 */
function parseTypeMembers(rawBody) {
  const members = []
  let current = ''
  let pendingDoc = ''
  let depthParen = 0
  let depthBrace = 0
  let depthBracket = 0
  let depthAngle = 0
  let quote = null
  const finish = () => {
    const text = current.trim()
    if (text) members.push({ text, doc: pendingDoc.trim() })
    current = ''
    pendingDoc = ''
  }
  for (let i = 0; i < rawBody.length; i++) {
    const ch = rawBody[i]
    const next = rawBody[i + 1]
    if (quote) {
      current += ch
      if (ch === '\\') {
        current += next ?? ''
        i++
      } else if (ch === quote) {
        quote = null
      }
      continue
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      quote = ch
      current += ch
      continue
    }
    if (ch === '/' && next === '/') {
      while (i < rawBody.length && rawBody[i] !== '\n') i++
      i--
      continue
    }
    if (ch === '/' && next === '*') {
      const isDoc = rawBody[i + 2] === '*' && rawBody[i + 3] !== '/'
      const end = rawBody.indexOf('*/', i + 2)
      const stop = end < 0 ? rawBody.length : end + 2
      if (isDoc && !current.trim()) pendingDoc += `${rawBody.slice(i, stop)}\n`
      i = stop - 1
      continue
    }
    if (ch === '(') depthParen++
    else if (ch === ')') depthParen = Math.max(0, depthParen - 1)
    else if (ch === '{') depthBrace++
    else if (ch === '}') depthBrace = Math.max(0, depthBrace - 1)
    else if (ch === '[') depthBracket++
    else if (ch === ']') depthBracket = Math.max(0, depthBracket - 1)
    else if (ch === '=' && next === '>') {
      current += '=>'
      i++
      continue
    } else if (ch === '<') depthAngle++
    else if (ch === '>') depthAngle = Math.max(0, depthAngle - 1)
    const atTop = depthParen === 0 && depthBrace === 0 && depthBracket === 0 && depthAngle === 0
    if (atTop && ch === ';') {
      finish()
      continue
    }
    if (atTop && ch === '\n') {
      const trimmed = current.trim()
      if (trimmed) {
        const j = nextSignificantIndex(rawBody, i + 1)
        const nextCh = rawBody[j]
        const lastCh = trimmed[trimmed.length - 1]
        const continues =
          nextCh === '|' ||
          nextCh === '&' ||
          nextCh === '?' ||
          nextCh === ':' ||
          nextCh === ',' ||
          nextCh === '.' ||
          nextCh === '=' ||
          lastCh === '|' ||
          lastCh === '&' ||
          lastCh === '(' ||
          lastCh === ',' ||
          lastCh === ':' ||
          lastCh === '<' ||
          lastCh === '=' ||
          trimmed.endsWith('=>') ||
          trimmed.endsWith('extends') ||
          trimmed.endsWith('keyof')
        if (!continues) {
          finish()
          continue
        }
      }
      current += '\n'
      continue
    }
    current += ch
  }
  finish()
  return members
}

function extractDocDefault(doc) {
  if (!doc) return null
  const text = doc
    .replace(/\/\*\*?|\*\//g, ' ')
    .replace(/^\s*\*/gm, ' ')
    .replace(/\s+/g, ' ')
  const match = text.match(
    /默认\s*(?:`([^`]+)`|('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|「[^」]*」|\[[^\]]*\]|\{[^}]*\}|[A-Za-z-]+\([^)]*\)|-?[A-Za-z0-9_.$+-]+))/,
  )
  if (!match) return null
  const token = (match[1] ?? match[2] ?? '').trim()
  if (!token) return null
  if (/^(boolean|string|number|object|function|array|symbol)$/.test(token)) return null
  return token
}

function parsePropertyMember(member) {
  const text = member.text.trim()
  if (text.startsWith('(') || text.startsWith('<')) return null
  const match = text.match(
    /^(?:readonly\s+)?(?:'([^']+)'|"([^"]+)"|([A-Za-z_$][\w$]*))(\?)?\s*:\s*([\s\S]+)$/,
  )
  if (!match) return null
  const name = match[1] ?? match[2] ?? match[3]
  const optional = match[4] === '?'
  return {
    name,
    type: normalizeType(match[5]),
    optional,
    docDefault: extractDocDefault(member.doc),
  }
}

function findTypeAliasEnd(masked, startIdx) {
  let depth = 0
  let angle = 0
  let quote = null
  for (let i = startIdx; i < masked.length; i++) {
    const ch = masked[i]
    const next = masked[i + 1]
    if (quote) {
      if (ch === '\\') i++
      else if (ch === quote) quote = null
      continue
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      quote = ch
      continue
    }
    if (ch === '=' && next === '>') {
      i++
      continue
    }
    if (ch === '(' || ch === '[' || ch === '{') depth++
    else if (ch === ')' || ch === ']' || ch === '}') depth = Math.max(0, depth - 1)
    else if (ch === '<') angle++
    else if (ch === '>') angle = Math.max(0, angle - 1)
    if (depth === 0 && angle === 0) {
      if (ch === ';') return i
      if (ch === '\n') {
        const j = nextSignificantIndex(masked, i + 1)
        const nextCh = masked[j]
        const trimmed = masked.slice(startIdx, i).trimEnd()
        const lastCh = trimmed[trimmed.length - 1]
        const continues =
          nextCh === '|' ||
          nextCh === '&' ||
          nextCh === '?' ||
          nextCh === ':' ||
          nextCh === '.' ||
          lastCh === '|' ||
          lastCh === '&' ||
          lastCh === '=' ||
          trimmed.endsWith('=>') ||
          trimmed.endsWith('extends') ||
          trimmed.endsWith('keyof')
        if (!continues) return i
      }
    }
  }
  return masked.length
}

/** 解析同文件内 interface / 类型别名（含 extends 与别名指向）的顶层属性成员。 */
function parseInterfaceMembers(source, name, seen = new Set()) {
  if (!source || seen.has(name)) return null
  seen.add(name)
  const masked = maskComments(source)
  const interfaceMatch = new RegExp(`export\\s+interface\\s+${name}\\b`).exec(masked)
  if (interfaceMatch) {
    let pos = skipWhitespace(masked, interfaceMatch.index + interfaceMatch[0].length)
    if (masked[pos] === '<') {
      const closeAngle = findMatching(masked, pos, '<', '>')
      if (closeAngle >= 0) pos = closeAngle + 1
    }
    const braceIdx = masked.indexOf('{', pos)
    if (braceIdx < 0) return null
    const closeIdx = findMatching(masked, braceIdx, '{', '}')
    if (closeIdx < 0) return null
    const header = masked.slice(pos, braceIdx)
    const body = source.slice(braceIdx + 1, closeIdx)
    const members = []
    const extendsMatch = header.match(/extends\s+([\s\S]+)$/)
    if (extendsMatch) {
      for (const parent of splitTopLevel(extendsMatch[1], ',')) {
        const parentName = parent.replace(/<[\s\S]*$/, '').trim()
        const parentMembers = parseInterfaceMembers(source, parentName, seen)
        if (parentMembers) members.push(...parentMembers)
      }
    }
    for (const rawMember of parseTypeMembers(body)) {
      const parsed = parsePropertyMember(rawMember)
      if (parsed) members.push(parsed)
    }
    return members
  }
  const aliasMatch = new RegExp(`export\\s+type\\s+${name}\\b`).exec(masked)
  if (aliasMatch) {
    let pos = skipWhitespace(masked, aliasMatch.index + aliasMatch[0].length)
    if (masked[pos] === '<') {
      const closeAngle = findMatching(masked, pos, '<', '>')
      if (closeAngle >= 0) pos = closeAngle + 1
    }
    pos = skipWhitespace(masked, pos)
    if (masked[pos] !== '=') return null
    const end = findTypeAliasEnd(masked, pos)
    const aliasText = masked.slice(pos + 1, end).trim()
    const targetMatch = aliasText.match(/^([A-Za-z_$][\w$]*)\s*(?:<[\s\S]*>)?$/)
    if (targetMatch) return parseInterfaceMembers(source, targetMatch[1], seen)
    if (aliasText.startsWith('{') && aliasText.endsWith('}')) {
      const members = []
      for (const rawMember of parseTypeMembers(aliasText.slice(1, -1))) {
        const parsed = parsePropertyMember(rawMember)
        if (parsed) members.push(parsed)
      }
      return members
    }
  }
  return null
}

function resolveModuleFile(baseDir, spec) {
  if (!spec || !spec.startsWith('.')) return null
  const base = resolve(baseDir, spec)
  if (base.endsWith('.vue')) return existsSync(base) ? base : null
  if (existsSync(base)) {
    const stat = statSync(base)
    if (stat.isFile()) return base
    if (stat.isDirectory()) {
      const indexFile = join(base, 'index.ts')
      if (existsSync(indexFile)) return indexFile
    }
  }
  for (const candidate of [`${base}.ts`, `${base}.tsx`, join(base, 'index.ts')]) {
    if (existsSync(candidate)) return candidate
  }
  return null
}

function resolveTypesSource(script, sfcPath, typeName) {
  const dir = dirname(sfcPath)
  const candidates = []
  for (const match of script.matchAll(
    /import\s+(?:type\s+)?(?:\{([\s\S]*?)\}|[\w$]+|\*\s+as\s+[\w$]+)\s+from\s+['"]([^'"]+)['"]/g,
  )) {
    const names = match[1]
    if (!names) continue
    const matched = splitTopLevel(names, ',').some((raw) => {
      const cleaned = raw.replace(/^type\s+/, '').trim()
      const parts = cleaned.split(/\s+as\s+/)
      return (parts[1] ?? parts[0] ?? '').trim() === typeName
    })
    if (!matched) continue
    const file = resolveModuleFile(dir, match[2])
    if (file && existsSync(file)) candidates.push(file)
  }
  const local = join(dir, 'types.ts')
  if (existsSync(local)) candidates.push(local)
  const declarationRe = new RegExp(`export\\s+(?:interface|type)\\s+${typeName}\\b`)
  for (const file of candidates) {
    const source = readFileSync(file, 'utf-8')
    if (declarationRe.test(maskComments(source))) return source
  }
  return ''
}

function parseDefineProps(maskedScript, sfcPath) {
  const match = /\bdefineProps\s*</.exec(maskedScript)
  if (!match) return { members: [], defaults: {}, fallbackDefaults: {} }
  const lt = maskedScript.indexOf('<', match.index)
  const gt = findMatching(maskedScript, lt, '<', '>')
  let members = []
  if (gt > lt) {
    const generic = maskedScript.slice(lt + 1, gt).trim()
    if (generic.startsWith('{') && generic.endsWith('}')) {
      members = parseTypeMembers(generic.slice(1, -1))
        .map((member) => parsePropertyMember(member))
        .filter(Boolean)
    } else if (/^[A-Za-z_$][\w$]*$/.test(generic)) {
      const typesSource = resolveTypesSource(maskedScript, sfcPath, generic)
      const parsed = parseInterfaceMembers(typesSource, generic)
      if (parsed) members = parsed
    }
  }
  const defaults = {}
  const prefix = maskedScript.slice(0, match.index)
  const constIdx = prefix.lastIndexOf('const ')
  if (constIdx >= 0) {
    const segment = prefix.slice(constIdx).trim()
    const destructure = segment.match(/^const\s*\{([\s\S]*)\}\s*=\s*$/)
    if (destructure) {
      for (const entry of splitTopLevel(destructure[1], ',')) {
        const entryMatch = entry.match(/^([\w$]+)\s*(?::\s*[\w$]+\s*)?(?:=\s*([\s\S]+))?$/)
        if (entryMatch && entryMatch[2] !== undefined) {
          defaults[entryMatch[1]] = normalizeExpr(entryMatch[2])
        }
      }
    }
  }
  const fallbackDefaults = {}
  for (const fallback of maskedScript.matchAll(
    /props\.([\w$]+)\s*\?\?\s*(\[\]|\{\}|'[^']*'|"[^"]*"|true|false|-?\d+(?:\.\d+)?)/g,
  )) {
    if (!Object.prototype.hasOwnProperty.call(fallbackDefaults, fallback[1])) {
      fallbackDefaults[fallback[1]] = normalizeExpr(fallback[2])
    }
  }
  return { members, defaults, fallbackDefaults }
}

function parseDefineModels(script) {
  const models = []
  const re = /\bdefineModel\b/g
  let match
  while ((match = re.exec(script))) {
    let pos = skipWhitespace(script, match.index + match[0].length)
    let type = 'any'
    if (script[pos] === '<') {
      const closeAngle = findMatching(script, pos, '<', '>')
      if (closeAngle > pos) {
        type = normalizeType(script.slice(pos + 1, closeAngle))
        pos = closeAngle + 1
      }
    }
    pos = skipWhitespace(script, pos)
    if (script[pos] !== '(') continue
    const closeParen = findMatching(script, pos, '(', ')')
    if (closeParen < 0) continue
    const args = splitTopLevel(script.slice(pos + 1, closeParen), ',')
    let name = 'modelValue'
    if (args[0]) {
      const nameMatch = args[0].match(/^(['"])([^'"]+)\1$/)
      if (nameMatch) name = nameMatch[2]
    }
    let defaultValue = null
    let required = false
    if (args[1] && args[1].startsWith('{') && args[1].endsWith('}')) {
      for (const option of splitTopLevel(args[1].slice(1, -1), ',')) {
        const defaultMatch = option.match(/^default\s*:\s*([\s\S]+)$/)
        if (defaultMatch) defaultValue = normalizeExpr(defaultMatch[1])
        const requiredMatch = option.match(/^required\s*:\s*(true|false)$/)
        if (requiredMatch) required = requiredMatch[1] === 'true'
      }
    }
    models.push({ name, type, required, default: defaultValue })
    re.lastIndex = closeParen + 1
  }
  return models
}

function parseInlineEmits(generic) {
  const inner = generic.trim().replace(/^\{/, '').replace(/\}$/, '')
  const events = []
  for (const member of parseTypeMembers(inner)) {
    const match = member.text.trim().match(/^(?:'([^']+)'|"([^"]+)"|([\w$-]+))\s*:\s*([\s\S]+)$/)
    if (!match) continue
    const name = match[1] ?? match[2] ?? match[3]
    const rawType = match[4].trim()
    let payload = ''
    if (rawType.startsWith('[') && rawType.endsWith(']')) {
      payload = splitTopLevel(rawType.slice(1, -1), ',')
        .map((param) => normalizeType(param))
        .join(', ')
    } else {
      payload = normalizeType(rawType)
    }
    events.push({ name, payload })
  }
  return events
}

function parseEmitsInterface(source, name) {
  if (!source) return null
  const masked = maskComments(source)
  const match = new RegExp(`export\\s+interface\\s+${name}\\b`).exec(masked)
  if (!match) return null
  let pos = skipWhitespace(masked, match.index + match[0].length)
  if (masked[pos] === '<') {
    const closeAngle = findMatching(masked, pos, '<', '>')
    if (closeAngle >= 0) pos = closeAngle + 1
  }
  const braceIdx = masked.indexOf('{', pos)
  if (braceIdx < 0) return null
  const closeIdx = findMatching(masked, braceIdx, '{', '}')
  if (closeIdx < 0) return null
  const body = source.slice(braceIdx + 1, closeIdx)
  const events = []
  for (const member of parseTypeMembers(body)) {
    const text = member.text.trim()
    if (!text.startsWith('(')) continue
    const closeParen = findMatching(text, 0, '(', ')')
    if (closeParen < 0) continue
    const params = splitTopLevel(text.slice(1, closeParen), ',')
    if (params.length === 0) continue
    const eventMatch = params[0].match(/^(?:e\s*:\s*)?(['"])([^'"]+)\1$/)
    if (!eventMatch) continue
    const payload = params
      .slice(1)
      .map((param) => normalizeType(param))
      .join(', ')
    events.push({ name: eventMatch[2], payload })
  }
  return events
}

function parseDefineEmits(script, sfcPath) {
  const match = /\bdefineEmits\s*</.exec(script)
  if (!match) return []
  const lt = script.indexOf('<', match.index)
  const gt = findMatching(script, lt, '<', '>')
  if (gt < 0) return []
  const generic = script.slice(lt + 1, gt).trim()
  if (generic.startsWith('{')) return parseInlineEmits(generic)
  if (!/^[A-Za-z_$][\w$]*$/.test(generic)) return []
  const typesSource = resolveTypesSource(script, sfcPath, generic)
  return parseEmitsInterface(typesSource, generic) ?? []
}

function parseSlotAttrs(attrText) {
  const attrs = []
  let i = 0
  while (i < attrText.length) {
    while (i < attrText.length && /\s/.test(attrText[i])) i++
    if (i >= attrText.length) break
    if (attrText[i] === '/') {
      i++
      continue
    }
    let name = ''
    while (i < attrText.length && !/[\s=/>]/.test(attrText[i])) {
      name += attrText[i]
      i++
    }
    while (i < attrText.length && /\s/.test(attrText[i])) i++
    let value = null
    if (attrText[i] === '=') {
      i++
      while (i < attrText.length && /\s/.test(attrText[i])) i++
      const quote = attrText[i]
      if (quote === '"' || quote === "'") {
        i++
        let inner = ''
        while (i < attrText.length && attrText[i] !== quote) {
          inner += attrText[i]
          i++
        }
        i++
        value = inner
      } else {
        let inner = ''
        while (i < attrText.length && !/\s/.test(attrText[i])) {
          inner += attrText[i]
          i++
        }
        value = inner
      }
    }
    if (name) attrs.push({ name, value })
  }
  return attrs
}

function parseDefineSlots(script) {
  const match = /\bdefineSlots\s*</.exec(script)
  if (!match) return null
  const lt = script.indexOf('<', match.index)
  const gt = findMatching(script, lt, '<', '>')
  if (gt < 0) return null
  const generic = script.slice(lt + 1, gt).trim()
  if (!generic.startsWith('{') || !generic.endsWith('}')) return null
  const slots = new Map()
  for (const member of parseTypeMembers(generic.slice(1, -1))) {
    const matchSlot = member.text
      .trim()
      .match(/^(?:'([^']+)'|"([^"]+)"|([\w$-]+))\s*\??\s*:\s*([\s\S]+)$/)
    if (!matchSlot) continue
    const name = matchSlot[1] ?? matchSlot[2] ?? matchSlot[3]
    const props = []
    const propsMatch = matchSlot[4].match(/\(\s*(?:props\s*:\s*)?\{/)
    if (propsMatch) {
      const braceIdx = matchSlot[4].indexOf('{', propsMatch.index)
      const closeIdx = findMatching(matchSlot[4], braceIdx, '{', '}')
      if (closeIdx > braceIdx) {
        for (const propMember of parseTypeMembers(matchSlot[4].slice(braceIdx + 1, closeIdx))) {
          const prop = parsePropertyMember(propMember)
          if (prop) props.push(prop.name)
        }
      }
    }
    slots.set(name, props.sort(compareNames))
  }
  return slots
}

function parseSlots(template, script) {
  const clean = template.replace(/<!--[\s\S]*?-->/g, '')
  const slots = new Map()
  const addSlot = (name, props = []) => {
    const existing = new Set(slots.get(name) ?? [])
    for (const prop of props) existing.add(prop)
    slots.set(name, existing)
  }
  const declared = parseDefineSlots(script)
  if (declared) {
    for (const [name, props] of declared) addSlot(name, props)
  }
  let pos = 0
  while (pos < clean.length) {
    const idx = clean.indexOf('<slot', pos)
    if (idx < 0) break
    const after = clean[idx + 5]
    if (!after || !/[\s/>]/.test(after)) {
      pos = idx + 5
      continue
    }
    let i = idx + 5
    let quote = null
    let close = -1
    for (; i < clean.length; i++) {
      const ch = clean[i]
      if (quote) {
        if (ch === '\\') i++
        else if (ch === quote) quote = null
        continue
      }
      if (ch === '"' || ch === "'") {
        quote = ch
        continue
      }
      if (ch === '>') {
        close = i
        break
      }
    }
    if (close < 0) break
    const attrs = parseSlotAttrs(clean.slice(idx + 5, close))
    let dynamic = false
    let staticName = null
    const props = []
    for (const attr of attrs) {
      const rawName = attr.name
      if (rawName === 'name') {
        if (attr.value) staticName = attr.value
        continue
      }
      if (rawName === ':name' || rawName === 'v-bind:name') {
        dynamic = true
        continue
      }
      if (rawName.startsWith(':') && rawName.length > 1) {
        const propName = rawName.slice(1).split('.')[0]
        if (propName && propName !== 'name') props.push(propName)
        continue
      }
      if (rawName.startsWith('v-bind:') && rawName.length > 7) {
        const propName = rawName.slice(7).split('.')[0]
        if (propName && propName !== 'name') props.push(propName)
      }
    }
    addSlot(dynamic ? '<dynamic>' : (staticName ?? 'default'), props)
    pos = close + 1
  }
  for (const match of script.matchAll(/\bslots\.([\w$]+)/g)) {
    addSlot(match[1])
  }
  return [...slots.entries()]
    .map(([name, props]) => ({ name, props: [...props].sort(compareNames).join(', ') }))
    .sort((a, b) => compareNames(a.name, b.name))
}

function findTopLevelArrow(text) {
  let depth = 0
  let angle = 0
  let quote = null
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    const next = text[i + 1]
    if (quote) {
      if (ch === '\\') i++
      else if (ch === quote) quote = null
      continue
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      quote = ch
      continue
    }
    if (ch === '=' && next === '>') {
      if (depth === 0 && angle === 0) return i
      i++
      continue
    }
    if (ch === '(' || ch === '[' || ch === '{') depth++
    else if (ch === ')' || ch === ']' || ch === '}') depth = Math.max(0, depth - 1)
    else if (ch === '<') angle++
    else if (ch === '>') angle = Math.max(0, angle - 1)
  }
  return -1
}

function parseArrowSignature(text) {
  let body = text.trim()
  let isAsync = false
  if (/^async\s+/.test(body)) {
    isAsync = true
    body = body.replace(/^async\s+/, '')
  }
  let params = ''
  let returnType = null
  if (body.startsWith('(')) {
    const close = findMatching(body, 0, '(', ')')
    if (close < 0) return null
    params = body.slice(1, close)
    const after = body.slice(close + 1).trim()
    if (after.startsWith(':')) {
      const arrowIdx = findTopLevelArrow(after)
      if (arrowIdx < 0) return null
      returnType = after.slice(1, arrowIdx).trim()
    } else if (!after.startsWith('=>')) {
      return null
    }
  } else {
    const single = body.match(/^([A-Za-z_$][\w$]*(?:\s*:\s*[^=]+?)?)\s*=>/)
    if (!single) return null
    params = single[1]
  }
  const normalized = normalizeType(params)
  if (returnType) return `(${normalized}) => ${normalizeType(returnType)}`
  return `${isAsync ? 'async ' : ''}(${normalized}) => ...`
}

function resolveLocalSignature(name, script) {
  const fnMatch = new RegExp(
    `(?:^|[^\\w$])(?:async\\s+)?function\\s+${name}\\s*(?:<[^>]*>)?\\s*\\(`,
  ).exec(script)
  if (fnMatch) {
    const openParen = fnMatch.index + fnMatch[0].length - 1
    const closeParen = findMatching(script, openParen, '(', ')')
    if (closeParen >= 0) {
      const params = script.slice(openParen + 1, closeParen)
      const after = script.slice(closeParen + 1)
      const returnMatch = after.match(/^\s*:\s*([\s\S]*?)\s*\{/)
      const returnType = returnMatch ? normalizeType(returnMatch[1]) : null
      return `(${normalizeType(params)}) => ${returnType ?? '...'}`
    }
  }
  const computedMatch = new RegExp(
    `(?:const|let|var)\\s+${name}\\s*=\\s*computed\\s*(?:<([^>]*)>)?\\s*\\(`,
  ).exec(script)
  if (computedMatch) {
    return computedMatch[1] ? `ComputedRef<${normalizeType(computedMatch[1])}>` : 'computed(...)'
  }
  const varMatch = new RegExp(`(?:const|let|var)\\s+${name}\\s*(?::[^=]+)?=\\s*`).exec(script)
  if (varMatch) {
    const arrow = parseArrowSignature(script.slice(varMatch.index + varMatch[0].length))
    if (arrow) return arrow
  }
  return null
}

function buildExposeSignature(name, value, script) {
  const trimmed = value.trim()
  if (trimmed === name) return resolveLocalSignature(name, script) ?? name
  const arrow = parseArrowSignature(trimmed)
  if (arrow) return arrow
  const ident = trimmed.match(/^([A-Za-z_$][\w$]*)$/)
  if (ident) return resolveLocalSignature(ident[1], script) ?? ident[1]
  return normalizeType(trimmed)
}

function parseExposes(script) {
  const idx = script.indexOf('defineExpose')
  if (idx < 0) return []
  const paren = script.indexOf('(', idx)
  if (paren < 0) return []
  const close = findMatching(script, paren, '(', ')')
  if (close < 0) return []
  let content = script.slice(paren + 1, close).trim()
  if (content.startsWith('{') && content.endsWith('}')) content = content.slice(1, -1)
  const exposes = []
  for (const entry of splitTopLevel(content, ',')) {
    const prop = entry.match(/^([\w$]+)\s*:\s*([\s\S]+)$/)
    const shorthand = entry.match(/^([\w$]+)$/)
    if (prop) {
      exposes.push({
        name: prop[1],
        signature: buildExposeSignature(prop[1], prop[2].trim(), script),
      })
    } else if (shorthand) {
      exposes.push({
        name: shorthand[1],
        signature: buildExposeSignature(shorthand[1], shorthand[1], script),
      })
    }
  }
  return exposes.sort((a, b) => compareNames(a.name, b.name))
}

function resolveDefaultExpr(expr, script) {
  if (!/^[A-Za-z_$][\w$]*$/.test(expr)) return expr
  const match = new RegExp(`(?:const|let|var)\\s+${expr}\\s*(?::[^=]+)?=\\s*([^\\n;]+)`).exec(
    script,
  )
  if (!match) return expr
  return normalizeExpr(match[1])
}

function buildComponentApi(sfcPath, subpath) {
  const source = readFileSync(sfcPath, 'utf-8')
  const scripts = [...source.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)]
    .map((match) => match[1])
    .join('\n')
  const maskedScript = maskComments(scripts)
  let template = ''
  const templateStart = source.indexOf('<template')
  if (templateStart >= 0) {
    const openEnd = source.indexOf('>', templateStart)
    const templateEnd = source.lastIndexOf('</template>')
    if (openEnd >= 0 && templateEnd > openEnd) template = source.slice(openEnd + 1, templateEnd)
  }
  const { members, defaults, fallbackDefaults } = parseDefineProps(maskedScript, sfcPath)
  const models = parseDefineModels(maskedScript)
  const propMap = new Map()
  for (const member of members) {
    let defaultValue = null
    if (Object.prototype.hasOwnProperty.call(defaults, member.name)) {
      defaultValue = resolveDefaultExpr(defaults[member.name], maskedScript)
    } else if (Object.prototype.hasOwnProperty.call(fallbackDefaults, member.name)) {
      defaultValue = fallbackDefaults[member.name]
    } else if (member.docDefault !== null) {
      defaultValue = member.docDefault
    }
    propMap.set(member.name, {
      name: member.name,
      type: member.type,
      required: !member.optional,
      default: defaultValue,
    })
  }
  for (const model of models) {
    propMap.set(model.name, {
      name: model.name,
      type: model.type,
      required: model.required,
      default: model.default,
    })
  }
  const eventMap = new Map()
  for (const event of parseDefineEmits(maskedScript, sfcPath))
    eventMap.set(event.name, event.payload)
  for (const model of models) {
    const name = `update:${model.name}`
    if (!eventMap.has(name)) eventMap.set(name, `value: ${model.type}`)
  }
  return {
    subpath,
    props: [...propMap.values()].sort((a, b) => compareNames(a.name, b.name)),
    events: [...eventMap.entries()]
      .map(([name, payload]) => ({ name, payload }))
      .sort((a, b) => compareNames(a.name, b.name)),
    slots: parseSlots(template, maskedScript),
    exposes: parseExposes(maskedScript),
  }
}

function resolveComponentExport(baseDir, spec, importedName, seen) {
  if (spec.endsWith('.vue')) {
    if (importedName !== 'default') return null
    const file = resolve(baseDir, spec)
    return existsSync(file) ? file : null
  }
  const moduleFile = resolveModuleFile(baseDir, spec)
  if (!moduleFile) return null
  if (seen.has(moduleFile)) return null
  seen.add(moduleFile)
  try {
    if (moduleFile.endsWith('.vue')) return importedName === 'default' ? moduleFile : null
    const source = readFileSync(moduleFile, 'utf-8')
    const masked = maskComments(source)
    const dir = dirname(moduleFile)
    for (const match of masked.matchAll(/export\s*\{([\s\S]*?)\}\s*from\s*['"]([^'"]+)['"]/g)) {
      for (const raw of splitTopLevel(match[1], ',')) {
        const cleaned = raw.replace(/^type\s+/, '').trim()
        const pm = cleaned.match(/^([\w$]+)(?:\s+as\s+([\w$]+))?$/)
        if (!pm) continue
        const inner = pm[1]
        const exported = pm[2] ?? inner
        if (exported !== importedName) continue
        const found = resolveComponentExport(dir, match[2], inner, seen)
        if (found) return found
      }
    }
    return null
  } finally {
    seen.delete(moduleFile)
  }
}

function collectComponentsFromIndex(indexPath) {
  const source = readFileSync(indexPath, 'utf-8')
  const masked = maskComments(source)
  const dir = dirname(indexPath)
  const components = []
  const seen = new Set()
  for (const match of masked.matchAll(/export\s*\{([\s\S]*?)\}\s*from\s*['"]([^'"]+)['"]/g)) {
    for (const raw of splitTopLevel(match[1], ',')) {
      const cleaned = raw.replace(/^type\s+/, '').trim()
      if (/^type\s/.test(raw.trim())) continue
      const pm = cleaned.match(/^([\w$]+)(?:\s+as\s+([\w$]+))?$/)
      if (!pm) continue
      const imported = pm[1]
      const exported = pm[2] ?? imported
      if (exported === 'default') continue
      const sfc = resolveComponentExport(dir, match[2], imported, seen)
      if (sfc) components.push({ name: exported, sfcPath: sfc })
    }
  }
  return components
}

function memberSortKey(text) {
  const trimmed = text.trim()
  const callMatch = trimmed.match(/^\(\s*e\s*:\s*(['"])([^'"]+)\1/)
  if (callMatch) return callMatch[2]
  const propMatch = trimmed.match(/^(?:readonly\s+)?(?:'([^']+)'|"([^"]+)"|([A-Za-z_$][\w$]*))/)
  return propMatch ? (propMatch[1] ?? propMatch[2] ?? propMatch[3]) : trimmed
}

function canonicalInterfaceDeclaration(headerRaw, bodyRaw) {
  const header = normalizeType(headerRaw)
  const members = parseTypeMembers(bodyRaw)
    .map((member) => ({ key: memberSortKey(member.text), text: normalizeType(member.text) }))
    .filter((member) => member.text)
    .sort((a, b) => compareNames(a.key, b.key) || compareNames(a.text, b.text))
  if (members.length === 0) return `${header} {}`
  return `${header} { ${members.map((member) => member.text).join('; ')} }`
}

function extractTypeDeclaration(source, masked, matchIndex, kind, name) {
  if (kind === 'interface') {
    let pos = skipWhitespace(masked, matchIndex + `export interface ${name}`.length)
    if (masked[pos] === '<') {
      const closeAngle = findMatching(masked, pos, '<', '>')
      if (closeAngle >= 0) pos = closeAngle + 1
    }
    const braceIdx = masked.indexOf('{', pos)
    if (braceIdx < 0) return null
    const closeIdx = findMatching(masked, braceIdx, '{', '}')
    if (closeIdx < 0) return null
    return canonicalInterfaceDeclaration(
      source.slice(matchIndex, braceIdx),
      source.slice(braceIdx + 1, closeIdx),
    )
  }
  let pos = skipWhitespace(masked, matchIndex + `export type ${name}`.length)
  if (masked[pos] === '<') {
    const closeAngle = findMatching(masked, pos, '<', '>')
    if (closeAngle >= 0) pos = closeAngle + 1
  }
  pos = skipWhitespace(masked, pos)
  if (masked[pos] !== '=') return null
  const end = findTypeAliasEnd(masked, pos)
  return normalizeType(source.slice(matchIndex, end))
}

function parseImportMap(masked) {
  const map = new Map()
  for (const match of masked.matchAll(
    /import\s+(?:type\s+)?(?:\{([\s\S]*?)\}|[\w$]+|\*\s+as\s+[\w$]+)\s+from\s+['"]([^'"]+)['"]/g,
  )) {
    const names = match[1]
    if (!names) continue
    for (const raw of splitTopLevel(names, ',')) {
      const cleaned = raw.replace(/^type\s+/, '').trim()
      const pm = cleaned.match(/^([\w$]+)(?:\s+as\s+([\w$]+))?$/)
      if (!pm) continue
      map.set(pm[2] ?? pm[1], { imported: pm[1], source: match[2] })
    }
  }
  return map
}

function collectModuleTypeExports(filePath, cache = new Map(), stack = new Set()) {
  const abs = resolve(filePath)
  if (cache.has(abs)) return cache.get(abs)
  if (stack.has(abs) || !existsSync(abs)) return {}
  stack.add(abs)
  const source = readFileSync(abs, 'utf-8')
  const masked = maskComments(source)
  const dir = dirname(abs)
  const result = {}
  const resolveTarget = (spec, name) => {
    const target = resolveModuleFile(dir, spec)
    if (!target) return null
    const map = collectModuleTypeExports(target, cache, stack)
    return map[name] ?? null
  }
  for (const match of masked.matchAll(/export\s+(?:declare\s+)?(interface|type)\s+([\w$]+)/g)) {
    const kind = match[1]
    const name = match[2]
    const declaration = extractTypeDeclaration(source, masked, match.index, kind, name)
    if (declaration) result[name] = declaration
  }
  for (const match of masked.matchAll(/export\s+type\s+\*\s+from\s+['"]([^'"]+)['"]/g)) {
    const target = resolveModuleFile(dir, match[1])
    if (!target) continue
    Object.assign(result, collectModuleTypeExports(target, cache, stack))
  }
  for (const match of masked.matchAll(/export\s+\*\s+from\s+['"]([^'"]+)['"]/g)) {
    const target = resolveModuleFile(dir, match[1])
    if (!target) continue
    Object.assign(result, collectModuleTypeExports(target, cache, stack))
  }
  for (const match of masked.matchAll(
    /export\s+type\s*\{([\s\S]*?)\}\s*from\s*['"]([^'"]+)['"]/g,
  )) {
    for (const raw of splitTopLevel(match[1], ',')) {
      const cleaned = raw.replace(/^type\s+/, '').trim()
      const pm = cleaned.match(/^([\w$]+)(?:\s+as\s+([\w$]+))?$/)
      if (!pm) continue
      const declaration = resolveTarget(match[2], pm[1])
      if (declaration) result[pm[2] ?? pm[1]] = declaration
    }
  }
  for (const match of masked.matchAll(/export\s*\{([\s\S]*?)\}\s*from\s*['"]([^'"]+)['"]/g)) {
    for (const raw of splitTopLevel(match[1], ',')) {
      const trimmed = raw.trim()
      if (!/^type\s/.test(trimmed)) continue
      const cleaned = trimmed.replace(/^type\s+/, '')
      const pm = cleaned.match(/^([\w$]+)(?:\s+as\s+([\w$]+))?$/)
      if (!pm) continue
      const declaration = resolveTarget(match[2], pm[1])
      if (declaration) result[pm[2] ?? pm[1]] = declaration
    }
  }
  const importMap = parseImportMap(masked)
  for (const match of masked.matchAll(/export\s+type\s*\{([\s\S]*?)\}(?!\s*from)/g)) {
    for (const raw of splitTopLevel(match[1], ',')) {
      const cleaned = raw.replace(/^type\s+/, '').trim()
      const pm = cleaned.match(/^([\w$]+)(?:\s+as\s+([\w$]+))?$/)
      if (!pm) continue
      const local = importMap.get(pm[1])
      if (!local) continue
      const declaration = resolveTarget(local.source, local.imported)
      if (declaration) result[pm[2] ?? pm[1]] = declaration
    }
  }
  for (const match of masked.matchAll(/export\s*\{([\s\S]*?)\}(?!\s*from)/g)) {
    for (const raw of splitTopLevel(match[1], ',')) {
      const trimmed = raw.trim()
      if (!/^type\s/.test(trimmed)) continue
      const cleaned = trimmed.replace(/^type\s+/, '')
      const pm = cleaned.match(/^([\w$]+)(?:\s+as\s+([\w$]+))?$/)
      if (!pm) continue
      const local = importMap.get(pm[1])
      if (!local) continue
      const declaration = resolveTarget(local.source, local.imported)
      if (declaration) result[pm[2] ?? pm[1]] = declaration
    }
  }
  stack.delete(abs)
  cache.set(abs, result)
  return result
}

function collectModuleValueExports(filePath, cache = new Map(), stack = new Set()) {
  const abs = resolve(filePath)
  if (cache.has(abs)) return cache.get(abs)
  if (stack.has(abs) || !existsSync(abs)) return new Set()
  stack.add(abs)
  const source = readFileSync(abs, 'utf-8')
  const masked = maskComments(source)
  const values = new Set()
  for (const match of masked.matchAll(
    /export\s+(?:async\s+)?(?:function|const|let|var|class|enum)\s+([\w$]+)/g,
  )) {
    values.add(match[1])
  }
  for (const match of masked.matchAll(/export\s*\{([\s\S]*?)\}\s*(?:from\s*['"]([^'"]+)['"])?/g)) {
    for (const raw of splitTopLevel(match[1], ',')) {
      const trimmed = raw.trim()
      if (!trimmed || /^type\s/.test(trimmed)) continue
      const pm = trimmed.match(/^([\w$]+)(?:\s+as\s+([\w$]+))?$/)
      if (!pm) continue
      const exported = pm[2] ?? pm[1]
      if (exported !== 'default') values.add(exported)
    }
  }
  for (const match of masked.matchAll(/export\s+\*\s+from\s+['"]([^'"]+)['"]/g)) {
    const target = resolveModuleFile(dirname(abs), match[1])
    if (target) {
      for (const name of collectModuleValueExports(target, cache, stack)) values.add(name)
    }
  }
  stack.delete(abs)
  cache.set(abs, values)
  return values
}

export function buildFreezeSnapshot(root) {
  const packages = {}
  for (const spec of PACKAGE_SPECS) {
    const pkgRoot = resolve(root, 'packages', spec.kind)
    const pkgJson = JSON.parse(readFileSync(resolve(pkgRoot, 'package.json'), 'utf-8'))
    const srcRoot = resolve(pkgRoot, 'src')
    const manifest = JSON.parse(
      readFileSync(resolve(srcRoot, 'generated', 'manifest.json'), 'utf-8'),
    )
    const typeCache = new Map()
    const valueCache = new Map()
    const typeDefinitions = {}
    const values = new Set()
    const entryModules = [
      resolve(srcRoot, 'index.ts'),
      resolve(srcRoot, 'full.ts'),
      resolve(srcRoot, 'resolver/index.ts'),
      resolve(srcRoot, 'vite/index.ts'),
      ...manifest.components.map((entry) => resolve(srcRoot, entry.dir, 'index.ts')),
    ]
    for (const file of entryModules) {
      if (!existsSync(file)) continue
      Object.assign(typeDefinitions, collectModuleTypeExports(file, typeCache))
      for (const name of collectModuleValueExports(file, valueCache)) values.add(name)
    }
    const components = {}
    for (const entry of manifest.components) {
      const indexPath = resolve(srcRoot, entry.dir, 'index.ts')
      if (!existsSync(indexPath)) continue
      for (const { name, sfcPath } of collectComponentsFromIndex(indexPath)) {
        if (!components[name]) components[name] = buildComponentApi(sfcPath, `./${entry.dir}`)
      }
    }
    const typeNames = Object.keys(typeDefinitions).sort(compareNames)
    const sortedTypeDefinitions = {}
    for (const name of typeNames) sortedTypeDefinitions[name] = typeDefinitions[name]
    const sortedComponents = {}
    for (const name of Object.keys(components).sort(compareNames)) {
      sortedComponents[name] = components[name]
    }
    packages[spec.name] = {
      version: pkgJson.version,
      exports: Object.keys(pkgJson.exports ?? {}).sort(compareNames),
      values: [...values].sort(compareNames),
      types: typeNames,
      typeDefinitions: sortedTypeDefinitions,
      components: sortedComponents,
    }
  }
  const sortedPackages = {}
  for (const name of Object.keys(packages).sort(compareNames)) sortedPackages[name] = packages[name]
  return { schemaVersion: SCHEMA_VERSION, packages: sortedPackages }
}

export function serializeFreeze(snapshot) {
  return `${JSON.stringify(snapshot, null, 2)}\n`
}

function formatDefault(value) {
  return value === null || value === undefined ? '（无默认值）' : String(value)
}

function shortText(text, limit = 160) {
  const value = String(text ?? '')
  return value.length > limit ? `${value.slice(0, limit - 1)}…` : value
}

function compareNamedCollection(pkgName, componentName, kind, baseItems, curItems, push) {
  const baseMap = new Map((baseItems ?? []).map((item) => [item.name, item]))
  const curMap = new Map((curItems ?? []).map((item) => [item.name, item]))
  const labels = {
    props: {
      added: '新增 prop',
      removed: '删除 prop',
      addedKind: 'prop-added',
      removedKind: 'prop-removed',
    },
    events: {
      added: '新增事件',
      removed: '删除事件',
      addedKind: 'event-added',
      removedKind: 'event-removed',
    },
    slots: {
      added: '新增插槽',
      removed: '删除插槽',
      addedKind: 'slot-added',
      removedKind: 'slot-removed',
    },
    exposes: {
      added: '新增 expose',
      removed: '删除 expose',
      addedKind: 'expose-added',
      removedKind: 'expose-removed',
    },
  }[kind]
  for (const name of [...curMap.keys()].sort(compareNames)) {
    if (baseMap.has(name)) continue
    const item = curMap.get(name)
    const detail =
      kind === 'props'
        ? `: ${item.type}`
        : kind === 'events'
          ? `（载荷：${item.payload || '无'}）`
          : kind === 'slots'
            ? `（props：${item.props || '无'}）`
            : `: ${item.signature}`
    push(
      labels.addedKind,
      componentName,
      name,
      `${pkgName} ${componentName} ${labels.added} ${name}${detail}`,
    )
  }
  for (const name of [...baseMap.keys()].sort(compareNames)) {
    if (curMap.has(name)) continue
    push(
      labels.removedKind,
      componentName,
      name,
      `${pkgName} ${componentName} ${labels.removed} ${name}`,
    )
  }
  for (const name of [...baseMap.keys()].sort(compareNames)) {
    if (!curMap.has(name)) continue
    const baseItem = baseMap.get(name)
    const curItem = curMap.get(name)
    if (kind === 'props') {
      if (baseItem.type !== curItem.type) {
        push(
          'prop-type',
          componentName,
          name,
          `${pkgName} ${componentName}.${name} 类型变化: ${baseItem.type} → ${curItem.type}`,
        )
      }
      if (baseItem.required !== curItem.required) {
        push(
          'prop-required',
          componentName,
          name,
          `${pkgName} ${componentName}.${name} 必填变化: ${baseItem.required} → ${curItem.required}`,
        )
      }
      if (baseItem.default !== curItem.default) {
        push(
          'prop-default',
          componentName,
          name,
          `${pkgName} ${componentName}.${name} 默认值变化: ${formatDefault(baseItem.default)} → ${formatDefault(curItem.default)}`,
        )
      }
    } else if (kind === 'events') {
      if (baseItem.payload !== curItem.payload) {
        push(
          'event-payload',
          componentName,
          name,
          `${pkgName} ${componentName}.${name} 事件载荷变化: ${baseItem.payload || '无'} → ${curItem.payload || '无'}`,
        )
      }
    } else if (kind === 'slots') {
      if (baseItem.props !== curItem.props) {
        push(
          'slot-props',
          componentName,
          name,
          `${pkgName} ${componentName}.${name} 插槽 props 变化: ${baseItem.props || '无'} → ${curItem.props || '无'}`,
        )
      }
    } else if (baseItem.signature !== curItem.signature) {
      push(
        'expose-signature',
        componentName,
        name,
        `${pkgName} ${componentName}.${name} expose 签名变化: ${baseItem.signature} → ${curItem.signature}`,
      )
    }
  }
}

export function compareFreeze(baseline, current) {
  const diffs = []
  const push = (kind, pkgName, component, member, message) => {
    diffs.push({ kind, package: pkgName, component, member, message })
  }
  if ((baseline?.schemaVersion ?? null) !== (current?.schemaVersion ?? null)) {
    push(
      'schema',
      '*',
      null,
      'schemaVersion',
      `[schema] schemaVersion 变化: ${baseline?.schemaVersion} → ${current?.schemaVersion}`,
    )
  }
  const basePackages = baseline?.packages ?? {}
  const curPackages = current?.packages ?? {}
  const packageNames = [
    ...new Set([...Object.keys(basePackages), ...Object.keys(curPackages)]),
  ].sort(compareNames)
  for (const pkgName of packageNames) {
    const basePkg = basePackages[pkgName]
    const curPkg = curPackages[pkgName]
    if (!basePkg) {
      push('package-added', pkgName, null, null, `[package-added] ${pkgName} 新增公开包`)
      continue
    }
    if (!curPkg) {
      push('package-removed', pkgName, null, null, `[package-removed] ${pkgName} 删除公开包`)
      continue
    }
    const diffSet = (addedKind, removedKind, label, baseList, curList) => {
      const baseSet = new Set(baseList ?? [])
      const curSet = new Set(curList ?? [])
      for (const item of [...curSet].sort(compareNames)) {
        if (!baseSet.has(item)) {
          push(addedKind, pkgName, null, item, `[${addedKind}] ${pkgName} 新增${label} ${item}`)
        }
      }
      for (const item of [...baseSet].sort(compareNames)) {
        if (!curSet.has(item)) {
          push(removedKind, pkgName, null, item, `[${removedKind}] ${pkgName} 删除${label} ${item}`)
        }
      }
    }
    diffSet('exports-added', 'exports-removed', '包级导出', basePkg.exports, curPkg.exports)
    diffSet('values-added', 'values-removed', '公开值导出', basePkg.values, curPkg.values)
    diffSet('types-added', 'types-removed', '公开类型', basePkg.types, curPkg.types)
    const baseDefs = basePkg.typeDefinitions ?? {}
    const curDefs = curPkg.typeDefinitions ?? {}
    for (const name of Object.keys(baseDefs).sort(compareNames)) {
      if (!Object.prototype.hasOwnProperty.call(curDefs, name)) continue
      if (baseDefs[name] === curDefs[name]) continue
      push(
        'type-definition',
        pkgName,
        null,
        name,
        `[type-definition] ${pkgName} 公开类型 ${name} 定义变化: ${shortText(baseDefs[name])} → ${shortText(curDefs[name])}`,
      )
    }
    const baseComponents = basePkg.components ?? {}
    const curComponents = curPkg.components ?? {}
    const removedNames = Object.keys(baseComponents)
      .filter((name) => !Object.prototype.hasOwnProperty.call(curComponents, name))
      .sort(compareNames)
    const addedNames = Object.keys(curComponents)
      .filter((name) => !Object.prototype.hasOwnProperty.call(baseComponents, name))
      .sort(compareNames)
    const usedAdded = new Set()
    for (const oldName of removedNames) {
      const oldComponent = baseComponents[oldName]
      const renamedTo = addedNames.find((newName) => {
        if (usedAdded.has(newName)) return false
        return curComponents[newName]?.subpath === oldComponent?.subpath
      })
      if (renamedTo) {
        usedAdded.add(renamedTo)
        push(
          'component-renamed',
          pkgName,
          renamedTo,
          null,
          `[component-renamed] ${pkgName} 组件改名 ${oldName} → ${renamedTo}（子路径 ${oldComponent?.subpath}）`,
        )
      } else {
        push(
          'component-removed',
          pkgName,
          oldName,
          null,
          `[component-removed] ${pkgName} 删除组件 ${oldName}（子路径 ${oldComponent?.subpath}）`,
        )
      }
    }
    for (const newName of addedNames) {
      if (usedAdded.has(newName)) continue
      const component = curComponents[newName]
      push(
        'component-added',
        pkgName,
        newName,
        null,
        `[component-added] ${pkgName} 新增组件 ${newName}（子路径 ${component?.subpath}）`,
      )
    }
    for (const name of Object.keys(baseComponents).sort(compareNames)) {
      if (!Object.prototype.hasOwnProperty.call(curComponents, name)) continue
      const baseComponent = baseComponents[name]
      const curComponent = curComponents[name]
      if (baseComponent.subpath !== curComponent.subpath) {
        push(
          'component-subpath',
          pkgName,
          name,
          null,
          `[component-subpath] ${pkgName} ${name} 子路径变化: ${baseComponent.subpath} → ${curComponent.subpath}`,
        )
      }
      const componentPush = (kind, component, member, message) =>
        push(kind, pkgName, component, member, message)
      for (const kind of ['props', 'events', 'slots', 'exposes']) {
        compareNamedCollection(
          pkgName,
          name,
          kind,
          baseComponent[kind],
          curComponent[kind],
          componentPush,
        )
      }
    }
  }
  return { ok: diffs.length === 0, diffs }
}

export function formatDiffs(diffs) {
  return (diffs ?? []).map((diff) => diff.message).join('\n')
}

export function summarizeFreeze(snapshot) {
  const parts = []
  for (const [name, pkg] of Object.entries(snapshot?.packages ?? {})) {
    const componentCount = Object.keys(pkg.components ?? {}).length
    parts.push(
      `${name}（${componentCount} 组件 / ${pkg.types?.length ?? 0} 类型 / ${pkg.exports?.length ?? 0} 导出子路径 / ${pkg.values?.length ?? 0} 公开值）`,
    )
  }
  return parts.join('；')
}

export function main(argv = process.argv.slice(2), options = {}) {
  const logger = options.logger ?? console
  let write = false
  let root = options.root ?? resolve(dirname(fileURLToPath(import.meta.url)), '..')
  for (const arg of argv) {
    if (arg === '--write') write = true
    else if (arg === '--help' || arg === '-h') {
      logger.log('用法：node scripts/check-api-freeze.mjs [--write] [--root=<仓库根>]')
      logger.log(
        '默认对比当前源码与 docs/superpowers/api/public-api-freeze.json；--write 重建冻结基线（仅供 Lead）。',
      )
      return 0
    } else if (arg.startsWith('--root=')) {
      root = resolve(arg.slice('--root='.length))
    } else {
      logger.error(`[api-freeze] 未知参数：${arg}`)
      return 1
    }
  }
  const baselinePath = resolve(root, FREEZE_RELATIVE_PATH)
  if (!write && !existsSync(baselinePath)) {
    logger.error(
      `[api-freeze] 冻结基线不存在：${FREEZE_RELATIVE_PATH}（请由 Lead 使用 --write 生成）`,
    )
    return 1
  }
  let current
  try {
    current = buildFreezeSnapshot(root)
  } catch (error) {
    logger.error(
      `[api-freeze] 读取源码失败：${error instanceof Error ? error.message : String(error)}`,
    )
    return 1
  }
  if (write) {
    mkdirSync(dirname(baselinePath), { recursive: true })
    writeFileSync(baselinePath, serializeFreeze(current), 'utf-8')
    logger.log(`[api-freeze] 已重建冻结基线 ${FREEZE_RELATIVE_PATH}：${summarizeFreeze(current)}`)
    return 0
  }
  let baseline
  try {
    baseline = JSON.parse(readFileSync(baselinePath, 'utf-8'))
  } catch (error) {
    logger.error(
      `[api-freeze] 冻结基线解析失败：${error instanceof Error ? error.message : String(error)}`,
    )
    return 1
  }
  const result = compareFreeze(baseline, current)
  if (result.ok) {
    logger.log(`[api-freeze] 公开 API 冻结基线一致（差异 0 条）：${summarizeFreeze(current)}`)
    return 0
  }
  logger.error(
    `[api-freeze] 检测到 ${result.diffs.length} 处公开 API 变化（基线 ${FREEZE_RELATIVE_PATH}）：`,
  )
  logger.error(formatDiffs(result.diffs))
  return 1
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main()
}
