// D03 API 文档一致性检查：解析组件 md 的 Props/Events/Slots/Exposes 表，
// 与 packages/ui/src/<dir>/types.ts + SFC 实现对照（名称集合 / 必填 / 默认值）。
// 纯函数导出供 tests/unit/docs-api-check 单测；CLI 直接运行时输出差异清单并非零退出。
// 不接入 docs:build 门禁（Lead 验收期手动跑）。所有文件读写显式 utf-8。
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

/** 去除 // 与块注释（尊重字符串字面量），用于 SFC / types 源码扫描。 */
function stripComments(code) {
  let out = ''
  let quote = null
  for (let i = 0; i < code.length; i++) {
    const ch = code[i]
    const next = code[i + 1]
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
    if (ch === '/' && next === '/') {
      while (i < code.length && code[i] !== '\n') i++
      out += '\n'
      continue
    }
    if (ch === '/' && next === '*') {
      i += 2
      while (i < code.length && !(code[i] === '*' && code[i + 1] === '/')) i++
      i++
      continue
    }
    out += ch
  }
  return out
}

/** 从 openIdx（必须指向 '{'）提取配平大括号内的内容。 */
function extractBalanced(text, openIdx) {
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
    if (ch === '{') depth++
    else if (ch === '}') {
      depth--
      if (depth === 0) return text.slice(openIdx + 1, i)
    }
  }
  return text.slice(openIdx + 1)
}

/** 按顶层分隔符切分（忽略 {} [] () 与字符串内部）。 */
function splitTopLevel(text, separators) {
  const parts = []
  let depth = 0
  let quote = null
  let start = 0
  for (let i = 0; i < text.length; i++) {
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
    if (ch === '{' || ch === '[' || ch === '(') depth++
    else if (ch === '}' || ch === ']' || ch === ')') depth--
    else if (depth === 0 && separators.includes(ch)) {
      parts.push(text.slice(start, i))
      start = i + 1
    }
  }
  parts.push(text.slice(start))
  return parts.map((part) => part.trim()).filter(Boolean)
}

/**
 * 归一化默认值单元格 / 默认值表达式：
 * 字面量（引号字符串 / 布尔 / 数字 / [] / {}）→ 去引号的值；— / 空 / undefined → null；
 * 其余（继承说明等散文）→ prose=true，比较阶段跳过严格对照。
 */
export function normalizeDefault(raw) {
  const s = String(raw ?? '').trim()
  if (!s || s.startsWith('—') || s === '-') return { value: null, prose: false }
  const backtick = s.match(/^`([^`]*)`/)
  const token = backtick ? backtick[1] : s.split(/[\s（(，,]/)[0]
  if (/^'[^']*'$/.test(token)) return { value: token.slice(1, -1), prose: false }
  if (/^"[^"]*"$/.test(token)) return { value: token.slice(1, -1), prose: false }
  if (token === 'undefined') return { value: null, prose: false }
  if (/^(true|false|null|-?\d+(?:\.\d+)?|\[\]|\{\})$/.test(token)) {
    return { value: token, prose: false }
  }
  return { value: null, prose: true }
}

function cleanCell(cell) {
  return cell.replace(/`/g, '').trim()
}

function splitRow(line) {
  return line
    .replace(/^\|/, '')
    .replace(/\|\s*$/, '')
    .split(/(?<!\\)\|/)
    .map((cell) => cell.trim())
}

/**
 * 解析组件 md 的 API 表。componentNames[0] 为主组件（共享节默认归属），
 * 支持：### 子节、标题内嵌组件名（FitX Props / Props（FitX）/ FitA / FitB Events）、
 * 首列「组件」的按行归属表、散文「FitX：无 / 仅 `x` / 同名事件 / FitX 无事件」。
 */
export function parseMdApi(md, componentNames) {
  const known = new Set(componentNames)
  const main = componentNames[0]
  const api = {}
  for (const name of componentNames) {
    api[name] = { props: {}, events: [], slots: [], exposes: [] }
  }

  let kind = null
  let current = [main]
  let sectionTableNames = []
  let inFence = false
  let tableBuffer = []

  const flushTable = () => {
    const buffer = tableBuffer
    tableBuffer = []
    if (!kind || buffer.length < 3) return
    const rows = buffer.map(splitRow)
    const componentCol = rows[0][0] === '组件'
    for (const row of rows.slice(2)) {
      let comps = current
      let cells = row
      if (componentCol) {
        comps = known.has(row[0]) ? [row[0]] : []
        cells = row.slice(1)
      }
      if (comps.length === 0 || cells.length === 0) continue
      const rawName = cleanCell(cells[0])
      if (!rawName) continue
      if (kind === 'props') {
        const desc = cells[1] ?? ''
        const defaultCell = cells[cells.length - 1] ?? ''
        const required = /（必填[），]/.test(desc) || /必填/.test(defaultCell)
        const normalized = normalizeDefault(defaultCell)
        for (const comp of comps) {
          api[comp].props[rawName] = {
            required,
            default: normalized.value,
            prose: normalized.prose,
          }
        }
      } else {
        const name = kind === 'exposes' ? rawName.replace(/\(.*\)$/, '') : rawName
        for (const comp of comps) {
          if (!api[comp][kind].includes(name)) api[comp][kind].push(name)
        }
        sectionTableNames.push(name)
      }
    }
  }

  for (const line of md.split(/\r?\n/)) {
    if (line.startsWith('```')) {
      flushTable()
      inFence = !inFence
      continue
    }
    if (inFence) continue
    if (/^##\s/.test(line)) {
      flushTable()
      const heading = line.slice(3)
      kind = /实时|调试/.test(heading)
        ? null
        : /Props/.test(heading)
          ? 'props'
          : /Events/.test(heading)
            ? 'events'
            : /Slots/.test(heading)
              ? 'slots'
              : /Exposes/.test(heading)
                ? 'exposes'
                : null
      const tokens = (heading.match(/Fit[A-Za-z]+/g) ?? []).filter((name) => known.has(name))
      current = tokens.length > 0 ? tokens : [main]
      sectionTableNames = []
      continue
    }
    if (/^###\s/.test(line)) {
      flushTable()
      current = (line.match(/Fit[A-Za-z]+/g) ?? []).filter((name) => known.has(name))
      continue
    }
    if (line.startsWith('|')) {
      tableBuffer.push(line)
      continue
    }
    flushTable()
    if (!kind) continue

    let match = line.match(/^((?:Fit[A-Za-z]+)(?:\s*\/\s*Fit[A-Za-z]+)*)\s*(?:：|:)\s*仅\s*(.+)$/)
    if (match) {
      const comps = (match[1].match(/Fit[A-Za-z]+/g) ?? []).filter((name) => known.has(name))
      const items = (match[2].match(/`([^`]+)`/g) ?? []).map(cleanCell)
      for (const comp of comps) api[comp][kind] = [...items]
      continue
    }
    match = line.match(/^((?:Fit[A-Za-z]+)(?:\s*\/\s*Fit[A-Za-z]+)*)\s*(?:：|:)\s*无/)
    if (match) {
      const comps = (match[1].match(/Fit[A-Za-z]+/g) ?? []).filter((name) => known.has(name))
      for (const comp of comps) api[comp][kind] = []
      continue
    }
    match = line.match(/^(Fit[A-Za-z]+)\s+无/)
    if (match && known.has(match[1])) {
      api[match[1]][kind] = []
      continue
    }
    match = line.match(/^(Fit[A-Za-z]+)\s*同名(?:事件|插槽)/)
    if (match && known.has(match[1])) {
      api[match[1]][kind] = [...sectionTableNames]
      continue
    }
    if (line.startsWith('无')) {
      // 仅清除当前节归属组件；正文提及的其他组件（如「经父级 FitX 回传」）不受影响
      const tokens = (line.match(/Fit[A-Za-z]+/g) ?? []).filter((name) => current.includes(name))
      const comps = tokens.length > 0 ? tokens : current
      for (const comp of comps) api[comp][kind] = []
    }
  }
  flushTable()
  return api
}

/** 从接口头部（泛型参数之后）提取 extends 子句，忽略泛型参数内部的 extends/逗号。 */
function extractExtendsClause(header) {
  let depth = 0
  for (let i = 0; i < header.length; i++) {
    const ch = header[i]
    if (ch === '<') depth++
    else if (ch === '>') depth = Math.max(0, depth - 1)
    else if (
      depth === 0 &&
      header.startsWith('extends', i) &&
      /\s/.test(header[i - 1] ?? ' ') &&
      /\s/.test(header[i + 7] ?? ' ')
    ) {
      return header.slice(i + 7).trim()
    }
  }
  return ''
}

/** 解析 types.ts 中 Props 接口：可选性（?）、JSDoc「默认 X」与 extends 继承（含泛型参数）。 */
export function parsePropsInterface(source, name, seen = new Set()) {
  if (seen.has(name)) return null
  seen.add(name)
  const re = new RegExp(`export interface ${name}\\b([^{]*)\\{`)
  const match = re.exec(source)
  if (!match) return null
  const body = extractBalanced(source, match.index + match[0].length - 1)
  const out = {}
  const parents = extractExtendsClause(match[1] ?? '')
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
  for (const parent of parents) {
    const parentName = parent.replace(/<.*$/, '').trim()
    const parentProps = parsePropsInterface(source, parentName, seen)
    if (parentProps) Object.assign(out, parentProps)
  }
  let doc = []
  let inDoc = false
  let depth = 0
  for (const line of body.split(/\r?\n/)) {
    const trimmed = line.trim()
    if (trimmed.startsWith('/**')) {
      doc = [trimmed]
      inDoc = !trimmed.includes('*/')
      continue
    }
    if (inDoc) {
      doc.push(trimmed)
      if (trimmed.includes('*/')) inDoc = false
      continue
    }
    // 仅顶层成员；多行函数参数对象（如 spanMethod 的 { row, column }）内部行不算 prop
    if (depth === 0) {
      const member = trimmed.match(/^([\w$]+)(\?)?\s*:/)
      if (member) {
        let defaultValue = null
        // 「默认 X」仅认字面量 token；排除「默认插槽」等名词与「默认 boolean」等类型词
        const docMatch = doc.join(' ').match(/默认\s*('[^']*'|"[^"]*"|「[^」]*」|[A-Za-z0-9_.-]+)/)
        if (docMatch) {
          const token = docMatch[1].replace(/^['"`「]|['"`」]$/g, '')
          if (
            !/^(boolean|string|number|object|function|array|symbol|undefined|null)$/.test(token)
          ) {
            defaultValue = token
          }
        }
        out[member[1]] = { optional: member[2] === '?', default: defaultValue }
        doc = []
      }
    }
    for (const ch of trimmed) {
      if (ch === '{' || ch === '[' || ch === '(') depth++
      else if (ch === '}' || ch === ']' || ch === ')') depth--
    }
  }
  return out
}

/** 解析 types.ts 中 Emits 接口（调用签名风格）。 */
export function parseEmitsInterface(source, name) {
  const re = new RegExp(`export interface ${name}\\b[^{]*\\{`)
  const match = re.exec(source)
  if (!match) return null
  const body = extractBalanced(source, match.index + match[0].length - 1)
  // 调用签名可能换行书写（如 FitTableEmits 的 cell-click 多行参数），( 与 e: 间允许空白。
  return [...body.matchAll(/\(\s*e:\s*'([^']+)'/g)].map((m) => m[1])
}

/** 解析 SFC：defineProps 解构默认值 / defineModel / defineEmits / defineExpose / 插槽。 */
export function parseSfc(source) {
  const clean = stripComments(source)
  const result = {
    propsInterface: null,
    propDefaults: {},
    fallbackDefaults: {},
    models: {},
    emitsInline: null,
    emitsInterface: null,
    exposes: [],
    slots: [],
    dynamicSlots: false,
  }

  const propsMatch = clean.match(/defineProps\s*<\s*([\w$]+)\s*>/)
  if (propsMatch) {
    result.propsInterface = propsMatch[1]
    const prefix = clean.slice(0, propsMatch.index)
    const constIdx = prefix.lastIndexOf('const ')
    if (constIdx >= 0) {
      const seg = prefix.slice(constIdx)
      const braceIdx = seg.indexOf('{')
      if (
        braceIdx >= 0 &&
        seg.slice(braceIdx).trim().length > 0 &&
        /=\s*$/.test(seg.slice(0, braceIdx)) === false
      ) {
        // 解构形式：const { a = x, b: local = y } = defineProps<...>()
        const absIdx = constIdx + braceIdx
        const between = clean.slice(absIdx, propsMatch.index)
        if (/\}\s*=\s*$/.test(between)) {
          const content = extractBalanced(clean, absIdx)
          for (const entry of splitTopLevel(content, ',')) {
            const m = entry.match(/^([\w$]+)\s*(?::\s*[\w$]+\s*)?(?:=\s*([\s\S]+))?$/)
            if (m && m[2] !== undefined) result.propDefaults[m[1]] = m[2].trim()
          }
        }
      }
    }
  }

  for (const m of clean.matchAll(
    /defineModel\s*<[^>]*>\s*\(\s*'([^']+)'(?:\s*,\s*\{([^}]*)\})?\s*\)/g,
  )) {
    const defMatch = (m[2] ?? '').match(/default:\s*([^,}]+)/)
    result.models[m[1]] = { default: defMatch ? defMatch[1].trim() : null }
  }

  const emitsInlineIdx = clean.search(/defineEmits\s*<\s*\{/)
  if (emitsInlineIdx >= 0) {
    const braceIdx = clean.indexOf('{', emitsInlineIdx)
    const content = extractBalanced(clean, braceIdx)
    result.emitsInline = []
    for (const entry of splitTopLevel(content, ';\n,')) {
      const m = entry.match(/^(?:'([^']+)'|"([^"]+)"|([\w:-]+))\s*:/)
      if (m) result.emitsInline.push(m[1] ?? m[2] ?? m[3])
    }
  } else {
    const m = clean.match(/defineEmits\s*<\s*([\w$]+)\s*>/)
    if (m) result.emitsInterface = m[1]
  }

  const exposeIdx = clean.indexOf('defineExpose(')
  if (exposeIdx >= 0) {
    const braceIdx = clean.indexOf('{', exposeIdx)
    if (braceIdx >= 0) {
      const content = extractBalanced(clean, braceIdx)
      for (const entry of splitTopLevel(content, ',')) {
        const m = entry.match(/^([\w$]+)\s*:/) ?? entry.match(/^([\w$]+)$/)
        if (m) result.exposes.push(m[1])
      }
    }
  }

  // 生效默认值兜底：props.X ?? 字面量（如 checkbox-group 的 modelValue ?? []）
  for (const m of clean.matchAll(
    /props\.([\w$]+)\s*\?\?\s*(\[\]|\{\}|'[^']*'|"[^"]*"|true|false|-?\d+(?:\.\d+)?)/g,
  )) {
    result.fallbackDefaults[m[1]] = m[2]
  }

  // 已知局限（评审 minor-3，观察级）：插槽扫描用原文 source 而非 stripComments 产物——
  // stripComments 只处理 JS 注释，不处理模板 <!-- -->，注释内出现 <slot 会被计入。
  // 当前代码库无此写法；后续出现时再补 HTML 注释剥离与单测，现在不改行为。
  const slotNames = new Set()
  for (const m of source.matchAll(/<slot\b([^>]*?)\/?>/g)) {
    const attrs = m[1]
    if (/(:name=|v-bind:name=)/.test(attrs)) {
      result.dynamicSlots = true
      continue
    }
    const named = attrs.match(/(?:^|\s)name\s*=\s*"([^"]+)"/)
    slotNames.add(named ? named[1] : 'default')
  }
  // 脚本侧插槽消费（useSlots() 后 slots.x 引用，如 breadcrumb 的 separator）
  for (const m of clean.matchAll(/\bslots\.([\w$]+)/g)) {
    slotNames.add(m[1])
  }
  result.slots = [...slotNames]
  return result
}

/** 合成实现侧 API：types 接口（可选性/JSDoc 默认）+ SFC 解构默认值 + defineModel。 */
export function buildImplApi(componentName, { typesSource, sfcSource }) {
  const sfc = parseSfc(sfcSource)
  const iface = sfc.propsInterface ? parsePropsInterface(typesSource, sfc.propsInterface) : null
  const props = {}
  if (iface) {
    for (const [name, info] of Object.entries(iface)) {
      let defaultValue = info.default
      let prose = false
      const raw = sfc.propDefaults[name]
      if (raw === 'undefined') {
        // 显式 default: undefined 为继承语义（FormItem/分组/全局），生效默认运行时决定 → 跳过严格对照
        prose = true
      } else if (raw !== undefined) {
        const normalized = normalizeDefault(raw)
        defaultValue = normalized.value
        prose = normalized.prose
      } else if (sfc.fallbackDefaults[name] !== undefined) {
        defaultValue = normalizeDefault(sfc.fallbackDefaults[name]).value
      }
      props[name] = { required: !info.optional, default: defaultValue, prose }
    }
  }
  for (const [name, model] of Object.entries(sfc.models)) {
    props[name] = {
      required: false,
      default: model.default === null ? null : normalizeDefault(model.default).value,
      prose: false,
    }
  }
  const events = new Set(
    sfc.emitsInline ??
      (sfc.emitsInterface ? (parseEmitsInterface(typesSource, sfc.emitsInterface) ?? []) : []),
  )
  for (const name of Object.keys(sfc.models)) events.add(`update:${name}`)
  return {
    props,
    events: [...events],
    slots: sfc.slots,
    exposes: sfc.exposes,
    dynamicSlots: sfc.dynamicSlots,
  }
}

/** 对照单组件文档与实现，输出差异清单（名称集合 / 必填 / 默认值）。 */
export function compareComponent(component, doc, impl) {
  const diffs = []
  const document = doc ?? { props: {}, events: [], slots: [], exposes: [] }
  const push = (kind, item, docValue, implValue, message) =>
    diffs.push({ component, kind, item, doc: docValue, impl: implValue, message })

  const propNames = new Set([...Object.keys(document.props), ...Object.keys(impl.props)])
  for (const name of propNames) {
    const docProp = document.props[name]
    const implProp = impl.props[name]
    if (!implProp) {
      push('props', name, '有', null, '文档多出实现不存在的 prop')
      continue
    }
    if (!docProp) {
      push('props', name, null, '有', '文档缺失实现存在的 prop')
      continue
    }
    if (docProp.required !== implProp.required) {
      push(
        'required',
        name,
        docProp.required ? '必填' : '可选',
        implProp.required ? '必填' : '可选',
        '必填标记与 types 不一致',
      )
    }
    if (!docProp.prose && !implProp.prose && docProp.default !== implProp.default) {
      push('default', name, docProp.default ?? '—', implProp.default ?? '—', '默认值与实现不一致')
    }
  }

  // 已知局限（评审 minor-3，观察级）：未消费 impl.dynamicSlots，文档动态插槽仅按
  // 名称含 `[` 跳过对照；若文档以不含 `[` 的具体名书写动态插槽会误报「文档多出」。
  // 当前代码库无此写法；后续出现时再补分支与单测，现在不改行为。
  for (const kind of ['events', 'slots', 'exposes']) {
    const docItems = document[kind].filter((item) => !(kind === 'slots' && item.includes('[')))
    const implItems = impl[kind]
    for (const item of docItems) {
      if (!implItems.includes(item)) push(kind, item, '有', null, `文档多出实现不存在的 ${kind}`)
    }
    for (const item of implItems) {
      if (!docItems.includes(item)) push(kind, item, null, '有', `文档缺失实现存在的 ${kind}`)
    }
  }
  return diffs
}

function kebabName(componentName) {
  return componentName
    .replace(/^Fit/, '')
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .toLowerCase()
}

/** CLI 入口：遍历生成 manifest，逐组件对照并输出差异清单。 */
export function main() {
  const scriptDir = dirname(fileURLToPath(import.meta.url))
  const docsRoot = join(scriptDir, '..')
  const repoRoot = join(scriptDir, '..', '..', '..')
  const manifest = JSON.parse(
    readFileSync(join(repoRoot, 'packages', 'ui', 'src', 'generated', 'manifest.json'), 'utf-8'),
  )
  const allDiffs = []
  const missingPages = []
  for (const entry of manifest.components) {
    const mdFile = join(docsRoot, `${entry.docs}.md`)
    if (!existsSync(mdFile)) {
      missingPages.push(entry.dir)
      console.log(`[缺页] ${entry.dir}: ${entry.docs}.md 不存在`)
      continue
    }
    const md = readFileSync(mdFile, 'utf-8')
    const srcDir = join(repoRoot, 'packages', 'ui', 'src', entry.dir)
    const names = entry.exports.filter(
      (name) => /^Fit[A-Z]/.test(name) && existsSync(join(srcDir, `${kebabName(name)}.vue`)),
    )
    const doc = parseMdApi(md, names)
    const typesFile = join(srcDir, 'types.ts')
    const typesSource = existsSync(typesFile) ? readFileSync(typesFile, 'utf-8') : ''
    for (const name of names) {
      const sfcSource = readFileSync(join(srcDir, `${kebabName(name)}.vue`), 'utf-8')
      const impl = buildImplApi(name, { typesSource, sfcSource })
      allDiffs.push(...compareComponent(name, doc[name], impl))
    }
  }
  for (const diff of allDiffs) {
    console.log(
      `[${diff.kind}] ${diff.component}.${diff.item}: 文档=${diff.doc ?? '（无）'} 实现=${diff.impl ?? '（无）'} — ${diff.message}`,
    )
  }
  console.log(
    `\n合计：${manifest.components.length} 组件，缺页 ${missingPages.length}，差异 ${allDiffs.length} 条。`,
  )
  if (allDiffs.length > 0 || missingPages.length > 0) process.exitCode = 1
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main()
}
