// E02 公共工具独立行覆盖率检查：解析 coverage/lcov.info，计算 packages/shared/src/** 行覆盖率，
// 断言达到阈值（默认 95%，后续目标 98%）。禁止通过扩大 vitest 排除范围提高覆盖率。
import { existsSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

export const DEFAULT_LCOV_PATH = 'coverage/lcov.info'
export const DEFAULT_INCLUDE_PREFIX = 'packages/shared/src/'
export const DEFAULT_THRESHOLD = 95
export const TARGET_THRESHOLD = 98

/** 归一化 lcov 中的文件路径（Windows 反斜杠 → 正斜杠，去掉前导 ./）。 */
export function normalizeLcovPath(file) {
  return file.replaceAll('\\', '/').replace(/^\.\//, '')
}

/** 解析 lcov.info 文本为记录数组（行/分支/函数计数）。 */
export function parseLcov(text) {
  const records = []
  let current = null
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (line.startsWith('SF:')) {
      current = {
        file: normalizeLcovPath(line.slice(3)),
        linesFound: 0,
        linesHit: 0,
        branchesFound: 0,
        branchesHit: 0,
        functionsFound: 0,
        functionsHit: 0,
      }
      continue
    }
    if (!current) continue
    if (line.startsWith('LF:')) current.linesFound = Number(line.slice(3))
    else if (line.startsWith('LH:')) current.linesHit = Number(line.slice(3))
    else if (line.startsWith('BRF:')) current.branchesFound = Number(line.slice(4))
    else if (line.startsWith('BRH:')) current.branchesHit = Number(line.slice(4))
    else if (line.startsWith('FNF:')) current.functionsFound = Number(line.slice(4))
    else if (line.startsWith('FNH:')) current.functionsHit = Number(line.slice(4))
    else if (line === 'end_of_record') {
      records.push(current)
      current = null
    }
  }
  if (current) records.push(current)
  return records
}

/** 按路径前缀筛选记录并汇总行覆盖率（仅统计有可执行行的文件）。 */
export function computeToolsCoverage(records, options = {}) {
  const includePrefix = options.includePrefix ?? DEFAULT_INCLUDE_PREFIX
  const files = records.filter(
    (record) => record.file.startsWith(includePrefix) && record.linesFound > 0,
  )
  const linesFound = files.reduce((sum, record) => sum + record.linesFound, 0)
  const linesHit = files.reduce((sum, record) => sum + record.linesHit, 0)
  const percent = linesFound === 0 ? 0 : (linesHit / linesFound) * 100
  return { files, linesFound, linesHit, percent }
}

/** 计算并判定公共工具行覆盖率是否达到阈值（无匹配文件视为不通过）。 */
export function evaluateToolsCoverage(records, options = {}) {
  const threshold = options.threshold ?? DEFAULT_THRESHOLD
  const result = computeToolsCoverage(records, options)
  const ok = result.files.length > 0 && result.percent >= threshold
  return { ...result, threshold, ok }
}

/** 生成人类可读的公共工具覆盖率报告。 */
export function formatToolsCoverageReport(result) {
  const lines = [
    `[coverage:tools] 公共工具行覆盖率（${result.files.length} 个文件）`,
    ...result.files.map(
      (record) =>
        `  ${record.file}: ${record.linesHit}/${record.linesFound} (${(
          (record.linesHit / record.linesFound) *
          100
        ).toFixed(2)}%)`,
    ),
    `  合计: ${result.linesHit}/${result.linesFound} (${result.percent.toFixed(2)}%)`,
    `  阈值: ${result.threshold}%（后续目标 ${TARGET_THRESHOLD}%）`,
    `  结果: ${result.ok ? 'PASS' : 'FAIL'}`,
  ]
  return lines.join('\n')
}

function parseArgs(argv) {
  const options = {
    lcov: DEFAULT_LCOV_PATH,
    threshold: DEFAULT_THRESHOLD,
    includePrefix: DEFAULT_INCLUDE_PREFIX,
    help: false,
  }
  for (const arg of argv) {
    if (arg === '--help' || arg === '-h') options.help = true
    else if (arg.startsWith('--lcov=')) options.lcov = arg.slice('--lcov='.length)
    else if (arg.startsWith('--threshold=')) {
      const value = Number(arg.slice('--threshold='.length))
      if (!Number.isFinite(value) || value <= 0 || value > 100) {
        return { error: `非法阈值：${arg.slice('--threshold='.length)}（应为 0-100 的数字）` }
      }
      options.threshold = value
    } else if (arg.startsWith('--include=')) options.includePrefix = arg.slice('--include='.length)
    else return { error: `未知参数：${arg}` }
  }
  return { options }
}

/** CLI 入口：读取 lcov、输出报告并返回退出码（通过 0，失败 1）。 */
export function main(argv = process.argv.slice(2), options = {}) {
  const parsed = parseArgs(argv)
  if (parsed.error) {
    console.error(`[coverage:tools] ${parsed.error}`)
    return 1
  }
  const { lcov, threshold, includePrefix, help } = parsed.options
  if (help) {
    console.log(
      [
        '用法：node scripts/coverage-tools.mjs [--lcov=coverage/lcov.info] [--threshold=95] [--include=packages/shared/src/]',
        '解析 lcov.info 计算公共工具（packages/shared/src/**）行覆盖率并断言达到阈值。',
      ].join('\n'),
    )
    return 0
  }
  const lcovPath = resolve(options.root ?? root, lcov)
  if (!existsSync(lcovPath)) {
    console.error(`[coverage:tools] 未找到 lcov 文件：${lcovPath}（请先运行 pnpm test:coverage）`)
    return 1
  }
  const records = parseLcov(readFileSync(lcovPath, 'utf-8'))
  const result = evaluateToolsCoverage(records, { threshold, includePrefix })
  const logger = options.logger ?? console
  logger.log(formatToolsCoverageReport(result))
  if (result.files.length === 0) {
    logger.error(`[coverage:tools] 未找到匹配 ${includePrefix} 的覆盖率记录`)
    return 1
  }
  if (!result.ok) {
    logger.error(
      `[coverage:tools] 公共工具行覆盖率 ${result.percent.toFixed(2)}% 低于阈值 ${threshold}%`,
    )
    return 1
  }
  return 0
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  process.exit(main())
}
