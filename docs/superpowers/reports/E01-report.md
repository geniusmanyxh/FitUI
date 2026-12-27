# E01 交付报告 — 优化 CI 持续集成

## 一、任务信息

| 项目     | 内容                                                                 |
| -------- | -------------------------------------------------------------------- |
| 任务编号 | E01（FitUI 2.0 Alpha.3，CI/工程化工程师）                            |
| 分支     | `fit2/e01-ci`                                                        |
| worktree | `F:/CodeSpace/FitUI/.worktrees/e01`                                  |
| 基准 SHA | `15f30b0`（`fit2/e00-integration` 验收 tip，含 ADR-008 与任务卡）     |
| 代码提交 | `9a64669`（`ci(workflow): 建立五类 CI 流程与变更检测`）              |
| 测试提交 | `1a89195`（`test(ci): 补充 CI 脚本与工作流验收单测`）                |
| 报告提交 | 本文件所在提交（分支 tip；最终 SHA 见 `git log -1` 与 Captain 最终回复） |
| 依据     | `AGENTS.md`、ADR-008 §3 E01、`docs/superpowers/tasks/E01.md`、升级方案 546–571 行 |
| 状态     | `READY_FOR_REVIEW`                                                   |

## 二、原始问题与复现

E01 前的 CI 与验证脚本存在以下问题（基线 `15f30b0`）：

1. `.github/workflows/fit2-ci.yml` 的 `push` 分支仅限 `fit2/**`，未覆盖实际交付分支 `dev-vite8`；`pull_request` 无分支限定；只有一个 `verify` job 直接跑 `pnpm verify`。
2. 工作流没有 Playwright 浏览器与系统依赖安装步骤；PR 检查、集成分支检查、夜间检查、固定设备性能检查、发布候选检查五类流程没有分层。
3. 没有变更检测；根测试配置、构建配置、Changesets 配置、工作区配置变更无法驱动检查范围。
4. `.changeset/config.json` 的 `baseBranch` 仍为旧 `fit2/integration`。
5. 失败时没有统一上传测试报告、截图、trace 与实际退出码的配置；`verify.mjs` / `verify-release.mjs` 失败时统一 `exit 1`，不保留失败步骤的实际退出码。

TDD 红证据（先写 6 个测试文件，再实现）：

| 命令 | 结果 | 退出码 | 日志 |
| --- | --- | ---: | --- |
| `pnpm exec vitest run tests/unit/ci` | 6 个测试文件失败 / 9 个用例失败（`scripts/ci-changes.mjs`、`scripts/ci-playwright.mjs`、`scripts/ci.mjs`、`scripts/ci-job-status.mjs`、`scripts/lib/step-runner.mjs` 尚未实现；`fit2-nightly.yml` 等缺失；`package.json` 新脚本与 `.changeset/config.json` 未更新） | 1 | `gate-logs/e01-red-tests.log` |

## 三、根因

1. **CI 停留在阶段 1 单作业形态**：`fit2-ci.yml` 只有 `pnpm verify` 一个 job，未按 PR / 集成 / 夜间 / 性能 / 发布候选拆分，也没有触发分支与变更范围控制。
2. **浏览器环境准备缺失**：Playwright 1.66.1 由 `@fit-internal/testing` 依赖解析，工作流未安装浏览器与 Linux 系统依赖，浏览器相关 job 在干净 runner 上不可运行。
3. **验证脚本重复实现串行执行**：`verify.mjs` 与 `verify-release.mjs` 各自实现 `spawnSync` 循环，失败统一退出 1，缺少每步实际退出码、耗时与汇总日志；`verify-release.mjs` 默认端口仍为 U05 端口（5133/5385/5395），未对齐 E01 任务卡端口（5134/5386/5396）。
4. **Changesets 基准分支漂移**：`baseBranch` 仍指向已废弃的 `fit2/integration`，与交付分支 `dev-vite8` 不一致。

## 四、改动范围

| 文件 | 变更 |
| --- | --- |
| `.github/workflows/fit2-ci.yml` | 重写：触发 `push`/`pull_request` 覆盖 `dev-vite8`、`fit2/**`，支持 `workflow_dispatch`；`changes` 变更检测 job（输出 `any/code/docs/browser/consumer/perf/full`）；`pr-check`（lint/format/typecheck/unit/coverage/build/消费测试/关键浏览器冒烟/文档构建，消费与浏览器步骤按变更检测跳过）；`integration-check`（完整包检查、Tree Shaking、文档构建与 API/覆盖率检查、Chromium 浏览器回归）；Playwright 1.66.1 `--with-deps` 安装；`ci-job-status` 状态记录与 `upload-artifact@v4` 失败产物上传（`if: always()`、`include-hidden-files: true`、保留 14 天）。 |
| `.github/workflows/fit2-nightly.yml`（新增） | 夜间检查：`schedule`（`0 18 * * *` UTC，即 UTC+8 02:00）+ `workflow_dispatch`；单 job 串行执行 `test:e2e`（3 浏览器 × 4 视口）、`test:visual`、`test:a11y`、`test:consumer:examples`（全部示例）；安装 Chromium/Firefox/WebKit 与系统依赖；上传失败产物。 |
| `.github/workflows/fit2-perf.yml`（新增） | 固定设备性能检查：`push` `dev-vite8` + `schedule`（`0 19 * * *` UTC）+ `workflow_dispatch`；`runs-on: ${{ vars.FIT_PERF_RUNNER || 'fitui-perf' }}`（默认固定设备 self-hosted runner，可用仓库变量覆盖）；执行现有 8 场景与回归守卫，并在 `package.json` 定义 `test:perf:scenarios` 后自动纳入新增专项场景；上传基准结果与退出码日志。 |
| `.github/workflows/fit2-release.yml`（新增） | 发布候选检查：`workflow_dispatch`（可选 `ref` 输入）+ 标签 `v*`、`@geniusmanyxh/fit-ui@*`、`@geniusmanyxh/fit-ai@*`；安装三浏览器与系统依赖；执行 `verify:release` 全部 19 项；上传失败产物。 |
| `scripts/lib/step-runner.mjs`（新增，附 `.d.mts`） | 共享串行步骤执行器：`parseStepsArg`、`resolveExitCode`（保留失败步骤实际退出码）、`formatSummary`、`runSteps`（失败即停、汇总日志写 `gate-logs/<label>-summary.log`、label 文件名安全化避免 Windows 冒号 ADS）。 |
| `scripts/ci-changes.mjs`（新增，附 `.d.mts`） | 变更检测：`globToRegExp`、`classifyChanges`、`resolveChangedFiles`（`git diff base...head`，失败/零 SHA 回退 full）、`readGitHubEvent`（PR base/head、push before/after、dispatch/schedule 全量）、`writeGitHubOutput`；`full` 模式显式纳入根测试配置（`vitest.config.ts`、`playwright.config.ts`、`tests/**/vitest.config.ts`、`internal/testing/**`）、构建配置（`internal/build/**`、`internal/generators/**`、`internal/config/**`、`tsconfig.json`、`packages/*/tsconfig*.json`、`apps/*/vite.config.*`、`apps/docs/.vitepress/**`、`tests/fixtures/*/vite.config.*`、`tests/fixtures/*/tsconfig*.json`）、Changesets 配置（`.changeset/**`）、工作区配置（`pnpm-workspace.yaml`、`pnpm-lock.yaml`、`package.json`、`packages/*/package.json`、`apps/*/package.json`、`internal/*/package.json`、`tests/fixtures/*/package.json`）与 CI 自身（`.github/workflows/**`、`scripts/**`、根 lint/format 配置）。 |
| `scripts/ci-playwright.mjs`（新增，附 `.d.mts`） | 冻结版本校验（`FROZEN_PLAYWRIGHT_VERSION = '1.66.1'`，同时校验 `pnpm-workspace.yaml` catalog 与已安装 `@playwright/test` 版本）；`parseBrowserArg`、`buildInstallArgs`（`pnpm --filter @fit-internal/testing exec playwright install --with-deps ...`）；CLI `--check` / `--dry-run` / `--browsers=` / `--with-deps`；安装日志写 `gate-logs/ci-playwright.log`。 |
| `scripts/ci.mjs`（新增，附 `.d.mts`） | 五类流程定义 `FLOWS`（`pr` / `integration` / `nightly` / `perf` / `release`）；`resolveFlowSteps`（`test:perf:scenarios` 可选脚本钩子，E03 交付后自动启用）；`parseChangesEnv` / `shouldRunStep` / `selectFlowSteps`（PR 可选步骤按变更检测跳过，`full=true` 强制全量）；CLI `--flow=`、`--steps=`、`--changes=`；全部步骤经 `runSteps` 串行执行并写 `gate-logs/ci-<flow>-summary.log`。 |
| `scripts/ci-job-status.mjs`（新增，附 `.d.mts`） | 记录 `job=<name> status=<status>` 与各步骤 `outcome/conclusion` 到 `gate-logs/ci-<job>-status.log`，随失败产物上传。 |
| `scripts/verify.mjs` | 改用共享串行执行器；保留原有 14 步与 `pnpm verify` 全量验收能力；新增可选 `--steps=` 本地分步验收；汇总日志 `gate-logs/verify-summary.log`；失败以失败步骤实际退出码退出。 |
| `scripts/verify-release.mjs` | 改用共享串行执行器；保留原有 19 步与 `--steps=`；默认端口对齐 E01 任务卡（`FIT_PLAYGROUND_PORT=5134`、`FIT_TEST_PORT=5386`、`FIT_GALLERY_TEST_PORT=5396`、`FIT_CONSUMER_BROWSER_PORT=5386`，环境变量覆盖保留）；汇总日志 `gate-logs/verify-release-summary.log`；失败以实际退出码退出。 |
| `.changeset/config.json` | `baseBranch` 由 `fit2/integration` 改为 `dev-vite8`（仅此一行）。 |
| `package.json` | 仅新增 scripts：`test:e2e:smoke`、`test:e2e:chromium`、`ci:changes`、`ci:playwright`、`ci:flow`；未改依赖、版本、锁文件。 |
| `tests/unit/ci/`（新增 6 文件 40 用例） | `ci-changes.test.ts`（9）、`ci-playwright.test.ts`（5）、`ci-runner.test.ts`（6）、`ci-flows.test.ts`（7）、`ci-job-status.test.ts`（3）、`ci-workflows.test.ts`（10）：覆盖变更分类/CLI/git diff、冻结版本与安装参数、串行执行器与退出码、五类流程与变更检测跳过、作业状态、YAML 本地解析、触发分支/标签、失败产物、Changesets baseBranch、根命令与串行约束。 |
| `docs/superpowers/reports/E01-report.md` | 本报告。 |

未修改：`pnpm-lock.yaml`、`pnpm-workspace.yaml`、`packages/**`、`apps/**`、`internal/**`、`tests/perf/baseline.json`、既有测试断言、`playwright.config.ts`、`vitest.config.ts`、`.gitignore`。

## 五、公共 API / 兼容影响

- **无公开运行时 API 变更**：未修改 `packages/ui`、`packages/ai` 的源码、导出、样式、版本或依赖；发布包内容不变。
- **新增根命令**（仅开发/CI 脚本，不进入发布包）：
  - `pnpm test:e2e:smoke`：Chromium `desktop-1440` 关键浏览器冒烟（`tests/e2e/smoke.spec.ts`）。
  - `pnpm test:e2e:chromium`：Chromium 四视口 e2e 回归（`--project=chromium-*`）。
  - `pnpm ci:changes` / `pnpm ci:playwright` / `pnpm ci:flow`：对应 `scripts/ci-changes.mjs`、`scripts/ci-playwright.mjs`、`scripts/ci.mjs`。
- **`pnpm verify` 兼容**：默认仍串行执行原有 14 步；新增可选 `--steps=`；失败退出码由固定 1 改为失败步骤的实际退出码（仍为非零）；汇总日志新增每步 `exit=` 与耗时。
- **`pnpm verify:release` 兼容**：默认仍串行执行原有 19 步并支持 `--steps=`；默认端口由 U05 的 5133/5385/5395 更新为 E01 任务卡的 5134/5386/5396（环境变量覆盖不变）；失败退出码保留实际值。
- **CI 工作流拆分**：`fit2-ci.yml` 负责 PR 与集成分支检查；新增 `fit2-nightly.yml`、`fit2-perf.yml`、`fit2-release.yml` 分别承载夜间、固定设备性能、发布候选流程。触发分支覆盖 `dev-vite8`、`fit2/**` 与相关 PR；夜间/性能/发布候选分别使用 schedule、push `dev-vite8`/schedule、标签/workflow_dispatch。
- **Changesets**：`baseBranch` 统一为 `dev-vite8`。
- **E03 衔接契约**：固定设备性能流程在 `package.json` 存在 `test:perf:scenarios` 脚本时自动追加执行新增专项场景；当前未定义时在日志与汇总中明确跳过原因（`package.json 未定义 test:perf:scenarios（新增专项场景由 E03 交付）`），不影响现有 8 场景执行。

## 六、测试命令、结果与退出码

全部在 `F:/CodeSpace/FitUI/.worktrees/e01` 内执行；日志位于 `gate-logs/e01-*.log`（`*.log` 被 `.gitignore` 忽略，保留在工作树供审计，不提交）。

| 命令 | 结果 | 退出码 | 日志 |
| --- | --- | ---: | --- |
| `pnpm exec vitest run tests/unit/ci`（实现前红） | 6 文件失败 / 9 用例失败 | 1 | `gate-logs/e01-red-tests.log` |
| `pnpm exec vitest run tests/unit/ci`（实现后绿） | 6 文件 / 40 用例通过 | 0 | `gate-logs/e01-green-tests.log` |
| `pnpm lint` | 0 warnings / 0 errors（721 文件） | 0 | `gate-logs/e01-lint-final.log` |
| `pnpm format:check` | All matched files use the correct format（890 文件） | 0 | `gate-logs/e01-format-final.log` |
| `pnpm typecheck` | `vue-tsc --noEmit -p tsconfig.json` 通过 | 0 | `gate-logs/e01-typecheck-final.log` |
| `pnpm test:unit` | 77 文件 / 1058 用例通过（153.6s） | 0 | `gate-logs/e01-test-unit-final.log` |
| `pnpm test:coverage` | 77 文件 / 1058 用例通过；All files Statements 93.11% / Branches 85.97% / Functions 96.64% / Lines 93.49% | 0 | `gate-logs/e01-test-coverage.log` |
| `pnpm exec vitest run --config tests/consumer/vitest.config.ts tests/consumer/fixture.test.ts` | 6 用例通过（既有根命令与 `verify:release` 接线断言通过） | 0 | `gate-logs/e01-consumer-fixture.log` |
| `node scripts/ci-changes.mjs --json` / `--full --json` | 默认 `HEAD~1..HEAD` 分类输出；`--full` 全部类别 `true` | 0 | `gate-logs/e01-ci-changes.log` |
| `node scripts/ci-playwright.mjs --check` / `--dry-run --browsers=all --with-deps` | 冻结版本 1.66.1（catalog/已安装一致）；将执行 `pnpm --filter @fit-internal/testing exec playwright install --with-deps chromium firefox webkit` | 0 | `gate-logs/e01-ci-playwright.log` |
| `node scripts/ci-playwright.mjs --browsers=chromium` | 本机 Windows 已安装 Chromium，安装命令退出 0；日志记录 `version=1.66.1`、`exit=0` | 0 | `gate-logs/ci-playwright.log` |
| `node scripts/ci.mjs --help` | 列出五类流程与步骤 | 0 | `gate-logs/e01-ci-help.log` |
| `node scripts/ci.mjs --flow=pr --steps=lint,format:check,typecheck` | 3 步 PASS（汇总含 `exit=0` 与耗时） | 0 | `gate-logs/e01-ci-pr-static.log` |
| `node scripts/ci.mjs --flow=pr --steps=test:e2e:smoke` | 1 passed（30.6s，Chromium `desktop-1440`） | 0 | `gate-logs/e01-ci-pr-smoke.log` |
| `node scripts/ci.mjs --flow=pr --steps=test:consumer` | PASS（135.3s；types/styles/examples/size-audit 串行） | 0 | `gate-logs/e01-ci-pr-consumer.log` |
| `node scripts/ci.mjs --flow=integration --steps=docs:build,docs:check:api,docs:check:coverage` | 3 步 PASS（docs 构建 13.6s；API 差异 0；覆盖 35/35） | 0 | `gate-logs/e01-ci-integration-docs.log` |
| `node scripts/ci.mjs --flow=integration --steps=test:package,test:treeshake` | 2 步 PASS（138.5s / 93.6s；package 89 用例、treeshake 37 用例） | 0 | `gate-logs/e01-ci-integration-package-treeshake.log` |
| `node scripts/ci.mjs --flow=nightly --steps=test:consumer:examples` | PASS（74.2s；4 用例，自动发现 105 个示例全部独立构建 + 严格类型检查通过） | 0 | `gate-logs/e01-ci-nightly-examples.log` |
| `node scripts/ci.mjs --flow=perf`（两次） | FAIL：`test:perf` 退出 1（8 场景中位数均高于基线 70.9%–236.4%，环境噪声；`test:perf:scenarios` 按预期跳过并打印原因）；`ci.mjs` 以实际退出码 1 退出并写汇总 | 1 | `gate-logs/e01-ci-perf.log`、`gate-logs/e01-ci-perf-retry.log`、`gate-logs/ci-perf-summary.log` |
| `node scripts/verify.mjs --steps=lint,format:check,typecheck` | 3 步 PASS | 0 | `gate-logs/e01-verify-static.log` |
| `node scripts/verify-release.mjs --steps=lint,format:check,typecheck` | 3 步 PASS | 0 | `gate-logs/e01-verify-release-static.log` |
| `node scripts/verify.mjs --steps=unknown` | 报错 `未知或空的 --steps：unknown` | 1 | `gate-logs/e01-verify-unknown.log` |
| `node scripts/verify-release.mjs --steps=unknown` | 报错 `未知或空的 --steps：unknown` | 1 | `gate-logs/e01-verify-release-unknown.log` |
| `FIT_CI_CHANGES='{"any":"true","code":"true","docs":"false","browser":"false","consumer":"false","perf":"false","full":"false"}' node scripts/ci.mjs --flow=pr --steps=lint` | 跳过 `test:package`/`test:consumer`/`test:e2e:smoke`/`docs:build` 并打印原因；lint PASS | 0 | `gate-logs/e01-ci-pr-changes-skip.log` |
| 本地 YAML 解析（`yaml@2.9.1` 经 `@changesets/cli` 解析 4 个 workflow） | 4 个文件全部解析成功；`fit2-ci`（push,pull_request,workflow_dispatch；changes,pr-check,integration-check）、`fit2-nightly`（schedule,workflow_dispatch；nightly）、`fit2-perf`（push,schedule,workflow_dispatch；perf）、`fit2-release`（workflow_dispatch,push；release-candidate） | 0 | `gate-logs/e01-yaml-parse.log` |
| `pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --project=chromium-* --list` | 968 tests in 37 files（Chromium 四视口 e2e 可发现） | 0 | `gate-logs/e01-e2e-chromium-list.log` |
| `git diff --check` | 无空白错误 | 0 | — |

说明：

- 本地无法真实触发 GitHub Actions；以上为 YAML 本地解析、脚本真实执行、`pnpm verify` 关键步骤与静态门禁证据，不声称 CI 已在 GitHub 运行。
- `pnpm test:unit` / `pnpm test:coverage` 全量通过；新增跳过测试 0（新增测试无 `.skip/.todo/.only`）；未授权依赖升级 0（`pnpm-lock.yaml`、`pnpm-workspace.yaml`、两包 `package.json` 零 diff；根 `package.json` 仅新增 5 个 scripts）。
- `pnpm verify` 默认全量包含 `test:e2e`（12 项目）、`test:visual`、`test:a11y`，本机未安装 Firefox/WebKit 且全量 e2e 约 1.8h，未执行默认全量；已通过 `--steps=` 验证静态步骤，并单独执行 PR 冒烟、消费测试、集成包/Tree Shaking/文档、夜间示例等关键步骤（见上表）。

## 七、浏览器验证与截图

- **环境**：Playwright 1.66.1（`@fit-internal/testing` 依赖，catalog 与已安装版本一致）；本机 Chromium 161.0.8219.4（`chromium-1260` / `chromium_headless_shell-1260` / `ffmpeg-1013`）；本机未安装 Firefox/WebKit（与 NOTES 记录一致）。
- **关键浏览器冒烟**（`node scripts/ci.mjs --flow=pr --steps=test:e2e:smoke`，退出码 0，`gate-logs/e01-ci-pr-smoke.log`）：
  - `chromium-desktop-1440` `tests/e2e/smoke.spec.ts`：1 passed（30.6s）；playground 真实挂载（Vapor）并可经首页索引进入演示页；global-setup 构建 docs 用时 16.6s；端口 5386/5396 用后释放。
- **真实发布包消费浏览器验证**（包含在 `test:consumer` 中，退出码 0，`gate-logs/e01-ci-pr-consumer.log`）：
  - `tests/consumer/browser.test.ts`（2 用例）：真实 tarball 消费项目 UI/AI 交互、明暗主题计算样式、无页面错误；截图落盘 `node_modules/.cache/u05-consumer-browser/`：`ui-interactions-light.png`、`ui-interactions-dark.png`、`ui-dialog-open.png`、`ai-interactions-light.png`、`ai-interactions-dark.png`。
  - `tests/treeshake/style-browser.test.ts`（2 用例）：UI/AI 子路径样式计算值明暗主题验证；截图落盘 `node_modules/.cache/u02-style-browser/`：`ui-light.png`、`ui-dark.png`、`ai-light.png`、`ai-dark.png`，计算样式 JSON `computed-styles-ui.json`、`computed-styles-ai.json`。
  - 上述截图目录已纳入各 workflow 的 `upload-artifact@v4` 路径（`include-hidden-files: true`）。
- **Chromium 浏览器回归**：`test:e2e:chromium` 可发现 968 tests / 37 files（`--list` 验证）；全量 968 用例未在本地执行（时间原因），由集成分支检查 workflow 执行。
- **三浏览器 × 四视口 / 视觉 / 无障碍**：全量 `test:e2e`（12 项目）、`test:visual`、`test:a11y` 未在本地执行（本机无 Firefox/WebKit，且全量约 1.8h）；由 `fit2-nightly.yml` 与 `fit2-release.yml` 在安装三浏览器与系统依赖后执行。

## 八、性能 / 体积变化

- **产物与体积**：未修改组件源码、样式、构建配置或依赖，发布包内容与体积无变化；`test:treeshake`（37 用例）与 `test:consumer` 中 `size-audit`（8 用例）均通过。
- **性能流程本地验证**（`node scripts/ci.mjs --flow=perf`，两次均退出 1，`gate-logs/e01-ci-perf.log`、`gate-logs/e01-ci-perf-retry.log`）：
  - 环境：Intel i9-14900HX / 32 逻辑核 / 63.74GB / node v24.11.1 / Chromium 161.0.8219.4 / vue 3.6.0-rc.20；基线来自 AMD Ryzen AI 9 365 / node v24.12.0（`tests/perf/baseline.json` 未修改）。
  - 第一次中位数（ms）：button-mount 42.5（基线 14）、button-update 29.7（15.3）、input-update 14.1（7.9）、table-render 208.7（68.5）、table-sort 234.6（110.7）、bubble-list 121.6（46.9）、streaming 129.2（42.5）、dialog-cycle 13.4（4.4）；第二次同量级（47.1 / 32.6 / 13.5 / 225.7 / 255.3 / 134.6 / 139.3 / 14.5）。8 场景整体 2–3 倍于基线，符合 NOTES 记录的“高负载/跨设备环境噪声”特征（本机同时存在较多 Chrome/Node 进程），非本次改动引入（本次未改组件/构建/基准）。
  - 该次失败同时验证了失败路径：`ci.mjs` 以 `test:perf` 实际退出码 1 退出，汇总日志记录 `FAIL test:perf exit=1` 与 `overall exit=1`，并正确跳过未定义的 `test:perf:scenarios`（打印 E03 交付提示）。
  - 固定设备性能 workflow 默认使用 `fitui-perf` self-hosted runner（可用 `FIT_PERF_RUNNER` 覆盖），避免共享 runner 噪声；建议在固定设备/低负载环境复跑确认。
- **E03 衔接**：新增专项场景（Table 大数据/批量、Select 大列表、Form 100 字段、AI Markdown/BubbleList）由 E03 在 `package.json` 增加 `test:perf:scenarios` 脚本后自动纳入 `fit2-perf.yml`，无需改 workflow。

## 九、两轮评审发现与修复

### 第一轮（需求符合性评审）

对照任务卡 E01 验收标准、ADR-008 §3 E01、升级方案 546–571 行逐项核对，发现并修复：

1. **`tests/fixtures/**` 变更未纳入 `consumer` 变更检测**：修改 `tests/fixtures/build-probe/**` 等夹具时 `consumer=false`，PR 流程会跳过 `test:package`/`test:consumer`，可能漏检。修复：`CHANGE_PATTERNS.consumer` 增加 `tests/fixtures/**`，`ci-changes.test.ts` 增加断言。
2. **Windows 汇总文件名冒号问题**：`verify:release` 默认汇总文件 `verify:release-summary.log` 在 Windows 被解析为 NTFS 备用数据流，产生空文件 `gate-logs/verify`。修复：`step-runner.mjs` 对 label 做文件名安全化（`verify-release-summary.log`），新增单测并删除空文件。
3. **Playwright 安装步骤未显式声明系统依赖**：工作流仅传 `--browsers=`，依赖脚本按平台判断 `--with-deps`。修复：4 个 workflow 的安装步骤显式传 `--with-deps`，单测断言。
4. **`parseChangesEnv('{}')` 误跳过可选步骤**：空对象被当作有效变更信息，导致 PR 可选步骤全部跳过。修复：空对象视为无变更信息返回 `null`（全量执行），补单测。
5. **仅传 `--base` 时 `head` 为空回退 full**：修复为缺省 `base=HEAD~1`、`head=HEAD`。

### 第二轮（工程质量评审）

检查脚本健壮性、错误处理、YAML 语义、串行约束、失败产物与跨平台兼容，发现并修复：

1. **`ci-playwright.mjs` 缺失文件时抛未捕获异常**：`verifyFrozenVersion` 在缺少 `pnpm-workspace.yaml` 或未安装依赖时直接抛错。修复：try/catch 收集错误并返回 `ok: false`，补单测（缺失目录校验失败不崩溃）。
2. **`ci-job-status.mjs` 空字符串不回退**：`outcome`/`conclusion` 为空字符串时 `??` 不回退 `unknown`。修复为 `|| 'unknown'`。
3. **复核既有接线与串行约束**：`tests/consumer/fixture.test.ts` 6/6 通过（`verify:release` 19 步文本与根命令未破坏）；`ci.mjs` 五类流程均经 `runSteps` 串行、无 `Promise.all`；4 个 workflow 无 `strategy`/matrix；`tests/consumer/vitest.config.ts` 保持 `maxWorkers: 1`、`fileParallelism: false`；失败产物上传覆盖 `test-results/`、`playwright-report/`、`coverage/`、`gate-logs/`、`apps/benchmark/results/` 与消费截图目录。
4. **复核 YAML 与触发**：4 个 workflow 经 `yaml@2.9.1` 本地解析通过；`fit2-ci.yml` 覆盖 `dev-vite8`、`fit2/**`、PR 与 `workflow_dispatch`；夜间/性能/发布候选触发与流程对应；Playwright 1.66.1、Changesets `baseBranch=dev-vite8` 断言通过。
5. **复核退出码与失败路径**：`ci.mjs --flow=perf` 真实失败时以 1 退出并写汇总；`verify.mjs`/`verify-release.mjs`/`ci.mjs` 未知 `--steps` 均以 1 退出；`runSteps` 单测覆盖失败即停、实际退出码 3/7 保留、spawn 异常、Windows 安全文件名。

两轮评审后无未修复的高/中风险问题；剩余风险见下节。

## 十、剩余风险

1. **GitHub Actions 未真实触发**：本地仅完成 YAML 解析、脚本真实执行与静态断言；GitHub 表达式（`toJSON(needs.changes.outputs)`、`toJSON(steps)`、`vars.FIT_PERF_RUNNER`、`inputs.ref`、`upload-artifact@v4` 的 `include-hidden-files`）未在 GitHub 运行时验证，首次推送后需观察一次真实运行。
2. **固定设备性能 runner 依赖**：`fit2-perf.yml` 默认 `runs-on: fitui-perf`（self-hosted）；若仓库未配置该标签 runner，job 会排队；可设置仓库变量 `FIT_PERF_RUNNER`（如 `ubuntu-latest`）临时覆盖。
3. **新增专项性能场景待 E03 交付**：当前 `package.json` 未定义 `test:perf:scenarios`，`fit2-perf.yml` 仅运行现有 8 场景与回归守卫；E03 增加该脚本后自动纳入。
4. **本机性能回归失败为环境噪声**：两次本地 `test:perf` 均因机器负载/跨设备差异导致 8 场景整体 2–3 倍于基线；`tests/perf/baseline.json` 未修改，需在固定设备或低负载环境复跑确认。
5. **全量浏览器矩阵未本地执行**：本机无 Firefox/WebKit，全量 `test:e2e`（12 项目）、`test:visual`、`test:a11y` 未运行；由 `fit2-nightly.yml` / `fit2-release.yml` 覆盖；本地已通过 Chromium 冒烟与真实包消费浏览器测试。
6. **e2e 失败截图策略**：`playwright.config.ts` 已有 `trace: 'retain-on-failure'`，视觉差异图与消费截图随产物上传；e2e 失败自动截图（`screenshot: 'only-on-failure'`）需改 `internal/testing/src/playwright/config.ts`（Lead 所有，不在 E01 allowed paths），建议后续由 Lead 评估是否补充。
7. **`verify:release` 默认端口变更**：默认端口由 U05 的 5133/5385/5395 改为 E01 任务卡 5134/5386/5396；环境变量覆盖保留，U05 报告中的旧默认值描述不再适用。
8. **测试用 YAML 解析器来源**：`tests/unit/ci/ci-workflows.test.ts` 通过 `@changesets/cli` 解析已有 `yaml@2.9.1`（未新增依赖）；若未来 Changesets 依赖布局变化，测试辅助解析需调整。

## 十一、提交列表

| SHA | 提交信息 | 范围 |
| --- | --- | --- |
| `9a64669` | `ci(workflow): 建立五类 CI 流程与变更检测` | 4 个 workflow、`scripts/` 新增脚本与 `.d.mts`、`verify.mjs`/`verify-release.mjs`、`.changeset/config.json`、`package.json` scripts |
| `1a89195` | `test(ci): 补充 CI 脚本与工作流验收单测` | `tests/unit/ci/` 6 文件 40 用例 |
| 本报告提交（分支 tip） | `docs(reports): 添加 E01 CI 优化交付报告` | `docs/superpowers/reports/E01-report.md` |

## 十二、状态

`READY_FOR_REVIEW`
