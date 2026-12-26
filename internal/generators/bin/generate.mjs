#!/usr/bin/env node
// 用法: node internal/generators/bin/generate.mjs <ui|ai> [--root <dir>]
// 在仓库根工作区内执行；--root 用于夹具包验证。
import { resolve } from 'node:path'
import { generatePackage } from '../src/index.ts'

const [kind, ...rest] = process.argv.slice(2)
if (kind !== 'ui' && kind !== 'ai') {
  console.error('用法: node internal/generators/bin/generate.mjs <ui|ai> [--root <dir>]')
  process.exit(1)
}

let root = resolve(import.meta.dirname, '../../../packages', kind)
const rootIndex = rest.indexOf('--root')
if (rootIndex >= 0) {
  const value = rest[rootIndex + 1]
  if (!value) {
    console.error('--root 缺少目录参数')
    process.exit(1)
  }
  root = resolve(process.cwd(), value)
}

const result = await generatePackage({ root, kind })
console.log(`[generate] ${result.packageName} (${kind}): ${result.components.length} 个组件`)
