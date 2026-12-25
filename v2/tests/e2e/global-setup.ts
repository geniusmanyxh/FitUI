import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import type { FullConfig } from '@playwright/test'

// Q01 全局前置：docs 产物一次构建，供 docs.spec 与 integration/docs-sync.spec 共享，
// 消除各 spec beforeAll 重复 build。仅当本次选中了 e2e 项目（chromium-/firefox-/webkit-）
// 时才构建；a11y-chromium / visual-chromium 单独运行不触发，避免无谓回归。
// 注意：config.projects 恒为全量项目（不受 --project 过滤），必须用 filteredProjects
// 判断本次实际选中的项目（Playwright 1.66 FullConfig 公开字段）。
const repoRoot = fileURLToPath(new URL('../..', import.meta.url))

export default async function globalSetup(config: FullConfig): Promise<void> {
  const needsDocs = config.filteredProjects.some((project) =>
    /^(chromium|firefox|webkit)-/.test(project.name),
  )
  if (!needsDocs) {
    console.error('[global-setup] 未选中 e2e 项目，跳过 docs 构建')
    return
  }
  const started = Date.now()
  const build = spawnSync('pnpm', ['--filter', '@fit-apps/docs', 'build'], {
    cwd: repoRoot,
    shell: true,
    encoding: 'utf-8',
    env: { ...process.env, LANG: 'en_US.UTF-8', LC_ALL: 'en_US.UTF-8' },
  })
  if (build.status !== 0) {
    throw new Error(
      `docs build 失败（exit ${build.status}）：\n${build.stdout ?? ''}\n${build.stderr ?? ''}`,
    )
  }
  console.error(`[global-setup] docs 构建完成，用时 ${((Date.now() - started) / 1000).toFixed(1)}s`)
}
