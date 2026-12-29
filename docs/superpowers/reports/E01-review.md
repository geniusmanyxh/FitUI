# E01 评审报告 — 优化 CI 持续集成

- 评审人：Lead（Captain FitUI）
- 评审日期：2026-12-27
- 被评审分支：`fit2/e01-ci`（tip `5628e50`，代码 `9a64669`，测试 `1a89195`，报告 `5628e50`，基准 `15f30b0`）
- 合并提交：`d8c9785`（`--no-ff` 合并入 `fit2/e00-integration`）
- 结论：**ACCEPTED**（需求符合性 + 工程质量两轮通过；Lead 在 `.worktrees/e01` 复跑 18 项检查全部通过，YAML 解析由 Lead 复核通过）

## 一、需求符合性评审

| 任务卡 E01 / ADR-008 §3 E01 要求 | 判定 | 证据 |
|---|---|---|
| 五类流程：PR 检查（lint/format/typecheck/unit/coverage/build/consumer/关键浏览器冒烟） | ✅ | `fit2-ci.yml` `pr-check` + `scripts/ci.mjs` `FLOWS.pr`（11 步，含 `test:coverage`、`test:package`、`test:consumer`、`test:e2e:smoke`、`docs:build`） |
| 集成分支检查（完整包检查、Tree Shaking、文档构建、浏览器回归） | ✅ | `fit2-ci.yml` `integration-check` + `FLOWS.integration`（16 步，含 `test:package`、`test:treeshake`、`test:consumer`、`docs:check:api`、`docs:check:coverage`、`test:e2e:chromium`） |
| 夜间检查（三浏览器、四视口、视觉、无障碍、全部示例） | ✅ | `fit2-nightly.yml`（schedule `0 18 * * *` UTC + dispatch）+ `FLOWS.nightly`（`test:e2e`、`test:visual`、`test:a11y`、`test:consumer:examples`） |
| 固定设备性能检查（8 现有 + 新增专项场景） | ✅ | `fit2-perf.yml`（push `dev-vite8` + schedule + dispatch；`runs-on: ${{ vars.FIT_PERF_RUNNER || 'fitui-perf' }}`）+ `FLOWS.perf`（`test:perf` + 可选 `test:perf:scenarios` 钩子） |
| 发布候选检查（`verify:release` 全部） | ✅ | `fit2-release.yml`（tags `v*`/`@geniusmanyxh/fit-ui@*`/`@geniusmanyxh/fit-ai@*` + dispatch 可选 ref）+ `FLOWS.release`（`verify:release` 19 步） |
| 触发覆盖 `dev-vite8`、`fit2/**` 和相关 PR | ✅ | `fit2-ci.yml` push/pull_request branches `dev-vite8`、`fit2/**` + `workflow_dispatch`；Lead 本地 YAML 解析确认 |
| 变更检测纳入根测试配置、构建配置、Changesets 配置、工作区配置 | ✅ | `scripts/ci-changes.mjs` `CHANGE_PATTERNS.full` 显式覆盖 `vitest.config.ts`、`playwright.config.ts`、`tests/**/vitest.config.ts`、`internal/testing/**`、`internal/build/**`、`internal/generators/**`、`internal/config/**`、`tsconfig.json`、`packages/*/tsconfig*.json`、`apps/*/vite.config.*`、`apps/docs/.vitepress/**`、`.changeset/**`、`pnpm-workspace.yaml`、`pnpm-lock.yaml`、`package.json`、`packages|apps|internal|tests/fixtures/*/package.json`、`.github/workflows/**`、`scripts/**`、lint/format/commitlint 配置；`tests/fixtures/**` 纳入 `consumer` |
| 冻结版本 Playwright 1.66.1 安装浏览器与系统依赖 | ✅ | `scripts/ci-playwright.mjs` 校验 catalog 与已安装版本均为 1.66.1；4 个 workflow 显式 `--with-deps`；`--check` 本地通过 |
| Changesets `baseBranch` → `dev-vite8` | ✅ | `.changeset/config.json` 仅此一行改动 |
| 保留 `pnpm verify` 全量验收能力 | ✅ | `scripts/verify.mjs` 仍为 14 步串行，新增可选 `--steps=`；`verify:release` 19 步保留 |
| 共享消费夹具串行、禁止并发覆盖构建目录 | ✅ | 单 job 串行步骤、无 matrix；`runSteps` 串行 fail-fast；消费 vitest 保持 `maxWorkers: 1` / `fileParallelism: false`（单测断言） |
| 失败保留测试报告、截图、trace、实际退出码 | ✅ | `step-runner.mjs` 保留失败步骤实际退出码并写 `gate-logs/<label>-summary.log`；`ci-job-status.mjs` 写 `ci-<job>-status.log`；workflow `upload-artifact@v4`（`if: always()`、`include-hidden-files: true`）上传 `test-results/`、`playwright-report/`、`coverage/`、`gate-logs/`、`apps/benchmark/results/`、消费截图目录 |

## 二、工程质量评审

- 改动范围：25 文件（4 workflow、`scripts/` 新增 5 脚本 + 4 `.d.mts`、`verify.mjs`/`verify-release.mjs`、`.changeset/config.json`、`package.json` 仅新增 5 个 scripts、`tests/unit/ci/` 6 文件 40 用例、报告），全部在任务卡 allowed paths 内；`pnpm-lock.yaml`、`pnpm-workspace.yaml`、`packages/**`、`apps/**`、`internal/**`、`tests/perf/baseline.json`、`playwright.config.ts`、`vitest.config.ts` 零 diff。
- TDD：红证据 `gate-logs/e01-red-tests.log`（6 文件失败 / 9 用例失败，exit 1）→ 绿 40/40（exit 0）。
- 两轮自评审发现并修复：`tests/fixtures/**` 纳入 consumer 变更检测；Windows 汇总文件名冒号（NTFS ADS）安全化；workflow 显式 `--with-deps`；`parseChangesEnv('{}')` 空对象回退全量；`--base` 缺省 `head=HEAD`；`ci-playwright.mjs` 缺失文件不抛未捕获异常；`ci-job-status.mjs` 空字符串回退 `unknown`。
- 遗留说明（接受，不阻塞）：
  1. 本地无法真实触发 GitHub Actions：YAML 经 `yaml@2.9.1` 解析、脚本真实执行、静态断言；GitHub 表达式（`toJSON(needs.changes.outputs)`、`toJSON(steps)`、`vars.FIT_PERF_RUNNER`、`inputs.ref`、`upload-artifact@v4`）待首次推送后观察。
  2. `fit2-perf.yml` 默认 `runs-on: fitui-perf`（self-hosted 固定设备）；仓库未配置该标签 runner 时可用仓库变量 `FIT_PERF_RUNNER`（如 `ubuntu-latest`）覆盖。本地无远程仓库，无法验证 runner 配置。
  3. `test:perf` 本机两次失败为环境噪声（8 场景整体 2–3 倍于基线，含未改动组件；baseline 未改），与 Alpha.2 结论一致。
  4. 全量 12 项目 e2e / visual / a11y 未本地执行（无 firefox/webkit，约 1.8h），由夜间/发布候选 workflow 覆盖。
  5. e2e 失败自动截图需改 `internal/testing/src/playwright/config.ts`（Lead 所有），不在 E01 范围，留待后续评估。
  6. `verify:release` 默认端口由 U05 的 5133/5385/5395 对齐为 E01 任务卡 5134/5386/5396（环境变量覆盖保留）。

## 三、Lead 复跑验证（.worktrees/e01，合并前）

日志：`gate-logs/e01-lead-verify.log`（2026-12-27 13:44–14:02 +08:00）

| 检查 | 结果 |
|---|---|
| `pnpm lint` / `pnpm format:check` / `pnpm typecheck` | PASS（exit 0） |
| `pnpm exec vitest run tests/unit/ci` | PASS（6 文件 / 40 用例） |
| `pnpm test:unit` | PASS（77 文件 / 1058 用例） |
| `pnpm build` | PASS |
| `pnpm test:package` | PASS（10 文件 / 89 用例） |
| `pnpm test:treeshake` | PASS（6 文件 / 37 用例） |
| `pnpm test:consumer` | PASS（types 9 / styles 14 / examples 4 / size-audit 8） |
| `pnpm docs:build` | PASS |
| `docs check:api` / `check:coverage` | PASS（35 组件，缺页 0，差异 0；35 covered / 0 pending / 0 missing） |
| `node scripts/ci-changes.mjs --full --json` | PASS（全部类别 true） |
| `node scripts/ci-playwright.mjs --check` | PASS（1.66.1，catalog 1.66.1） |
| `node scripts/verify.mjs --steps=lint,format:check,typecheck` | PASS（3 步） |
| `node scripts/verify-release.mjs --steps=lint,format:check,typecheck` | PASS（3 步） |
| `node scripts/ci.mjs --flow=pr --steps=lint,format:check,typecheck` | PASS（3 步） |
| `node scripts/ci.mjs --flow=pr --steps=test:e2e:smoke` | PASS（1 passed，27.1s） |
| 4 个 workflow YAML 本地解析（Lead 复核） | PASS（`fit2-ci`: push,pull_request,workflow_dispatch / changes,pr-check,integration-check；`fit2-nightly`: schedule,workflow_dispatch / nightly；`fit2-perf`: push,schedule,workflow_dispatch / perf；`fit2-release`: workflow_dispatch,push / release-candidate） |

说明：Lead 复跑脚本中的 `yaml-parse` 首次 exit 1 系 Lead 内联命令的模块解析路径问题（未走 pnpm 符号链接），改用与单测相同的 `require.resolve('@changesets/cli/package.json')` 方式后 4 文件全部解析通过；非交付缺陷。

## 四、结论

ACCEPTED。合并提交 `d8c9785`；E01 状态 ACCEPTED。下一任务 E02（提高测试覆盖质量）从 `d8c9785` 创建 worktree `.worktrees/e02` 分支 `fit2/e02-coverage`。
