#!/usr/bin/env node
// 用法: node internal/build/bin/build.mjs <ui|ai> [--root <dir>]
// 在仓库根工作区内执行；先跑生成器再构建，--root 用于夹具包验证。
import { resolve } from 'node:path'
import { generatePackage } from '@fit-internal/generators'
import { buildPackage } from '../src/index.ts'

const [kind, ...rest] = process.argv.slice(2)
if (kind !== 'ui' && kind !== 'ai') {
  console.error('用法: node internal/build/bin/build.mjs <ui|ai> [--root <dir>]')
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

const generated = await generatePackage({ root, kind })
console.log(`[build] ${generated.packageName}: 生成 ${generated.components.length} 个组件入口`)
const result = await buildPackage({ root })
console.log(`[build] ${generated.packageName}: 构建完成（${result.components} 个组件）`)
