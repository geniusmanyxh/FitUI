import type { Component } from 'vue'

// 演示注册表：glob 扫描 ui/ai 包 examples，路径映射演示 ID（core/<dir>/<name>、ai/<dir>/<name>）。
// 依赖冻结约束下经相对路径 glob 源码目录，Vite fs.allow 覆盖 v2 根。
const modules = import.meta.glob<{ default: Component }>([
  '../../../packages/ui/src/*/examples/*.vue',
  '../../../packages/ai/src/*/examples/*.vue',
])

const PATH_PATTERN = /packages\/(ui|ai)\/src\/([^/]+)\/examples\/([^/]+)\.vue$/

export type DemoGroup = 'core' | 'ai'

export interface DemoEntry {
  id: string
  group: DemoGroup
  load: () => Promise<{ default: Component }>
}

export const demos: DemoEntry[] = Object.entries(modules)
  .flatMap(([path, load]) => {
    const match = PATH_PATTERN.exec(path)
    if (!match) return []
    const group: DemoGroup = match[1] === 'ui' ? 'core' : 'ai'
    return [{ id: `${group}/${match[2]}/${match[3]}`, group, load }]
  })
  .sort((a, b) => a.id.localeCompare(b.id))

export function resolveDemo(id: string): DemoEntry | undefined {
  return demos.find((demo) => demo.id === id)
}
