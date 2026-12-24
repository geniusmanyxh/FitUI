// D03 文档覆盖率检查：迁移清单 34 目录 + config-provider 均须有 md 且进生成 docs-nav
// （侧边栏由 nav 驱动，见 .vitepress/config.ts）。缺失即非零退出。
// --pending=select,code-block 显式豁免并行任务未合并目录；合并后去掉参数全量严格。
// 所有文件读写显式 utf-8。
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

/** 从迁移清单 md 表格提取「新目录」列（编号行 + 「新增」行）。 */
export function parseInventoryDirs(md) {
  const dirs = []
  for (const line of md.split(/\r?\n/)) {
    if (!/^\|\s*(\d+|新增)\s*\|/.test(line)) continue
    const cells = line.split('|').map((cell) => cell.trim())
    if (cells[3]) dirs.push(cells[3])
  }
  return dirs
}

/**
 * 覆盖率判定：md 存在且进生成 nav → covered；
 * pending 列表内且未齐备 → pending（豁免）；其余未齐备 → missing。
 */
export function checkCoverage(dirs, nav, existingDocs, pending) {
  const navDirs = new Set()
  for (const entries of Object.values(nav.categories)) {
    for (const entry of entries) navDirs.add(entry.dir)
  }
  const mdSet = new Set(existingDocs)
  const pendingSet = new Set(pending)
  const covered = []
  const pendingDirs = []
  const missing = []
  for (const dir of dirs) {
    if (mdSet.has(dir) && navDirs.has(dir)) covered.push(dir)
    else if (pendingSet.has(dir)) pendingDirs.push(dir)
    else missing.push(dir)
  }
  return { covered, pending: pendingDirs, missing }
}

/** CLI 入口：读迁移清单 / 生成 nav / 文档目录，输出逐目录状态。 */
export function main() {
  const scriptDir = dirname(fileURLToPath(import.meta.url))
  const docsRoot = join(scriptDir, '..')
  const repoRoot = join(scriptDir, '..', '..', '..')
  const workspaceRoot = join(repoRoot, '..')
  const inventory = readFileSync(
    join(workspaceRoot, 'docs', 'superpowers', 'specs', 'migration-inventory.md'),
    'utf-8',
  )
  const nav = JSON.parse(
    readFileSync(join(repoRoot, 'packages', 'ui', 'src', 'generated', 'docs-nav.json'), 'utf-8'),
  )
  const dirs = parseInventoryDirs(inventory)
  const existingDocs = dirs.filter((dir) => existsSync(join(docsRoot, 'components', `${dir}.md`)))
  const pendingArg = process.argv.find((arg) => arg.startsWith('--pending='))
  const pending = pendingArg ? pendingArg.slice('--pending='.length).split(',').filter(Boolean) : []
  const result = checkCoverage(dirs, nav, existingDocs, pending)
  for (const dir of dirs) {
    const status = result.covered.includes(dir)
      ? 'covered'
      : result.pending.includes(dir)
        ? 'pending'
        : 'MISSING'
    console.log(`${status.padEnd(8)} ${dir}`)
  }
  console.log(
    `\n合计 ${dirs.length} 目录：covered ${result.covered.length} / pending ${result.pending.length} / missing ${result.missing.length}`,
  )
  if (result.missing.length > 0) process.exitCode = 1
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main()
}
