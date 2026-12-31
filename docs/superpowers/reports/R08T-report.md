# R08T 交付报告 — 测试稳定性：为 api-freeze CLI/临时副本用例设置显式超时（RC.1）

## 一、任务信息

| 项目 | 内容 |
| --- | --- |
| 任务 ID | R08T（FITU-39，RC.1，P2，R07F 跟进） |
| 分支 | `fit2/r08t-api-freeze-timeout` |
| worktree | `.worktrees/r08t`（`F:/CodeSpace/FitUI/.worktrees/r08t`） |
| base SHA | `707c7ea`（`fit2/rc-integration` tip，含 Beta.3、R03、R04、R05、R07、R07F） |
| 代码提交 SHA | `c8b6fe1`（`c8b6fe11100b4959c73799350b576924532a6e46`）；文档与证据提交紧随其后，最终 HEAD 以 `git log -1` 为准 |
| 状态 | **READY_FOR_REVIEW** |

**任务目标**：`tests/unit/scripts/api-freeze.test.ts` 中会复制源码到临时目录并 spawn `scripts/check-api-freeze.mjs` 子进程（快照全部组件源码）的用例，在机器负载高或 coverage 插桩时会超过 vitest 默认 5,000ms 超时（R05、R07F Lead 复跑均出现）。仅在该测试文件内为这些用例设置显式超时上限（建议 30,000ms），断言、输入、期望零改动；不改 `vitest.config.ts` 全局默认超时、不改 `scripts/check-api-freeze.mjs`、不改任何基线。

## 二、问题复现（两次 Lead 复跑 flake 及日志）

### 2.1 R05 Lead 复跑（`gate-logs/r05-lead-verify.log`）

- `test:unit` 首跑（第 42 行）：`❯ |unit| tests/unit/scripts/api-freeze.test.ts (16 tests | 1 failed) 10884ms`；第 55 行：`× 临时副本修改默认值：快照检出 prop-default 且 CLI 非零退出 5641ms`。
- 失败详情（第 375–392 行）：`FAIL |unit| tests/unit/scripts/api-freeze.test.ts > CLI 与临时源码副本真实差异 > 临时副本修改默认值：快照检出 prop-default 且 CLI 非零退出`，`Error: Test timed out in 5000ms.`，指向 `tests/unit/scripts/api-freeze.test.ts:455:3`；汇总 `Test Files 1 failed | 154 passed (155)`、`Tests 1 failed | 2187 passed (2188)`，exit 1。
- 同日志后续 `test:coverage` 复跑通过（第 408–410 行：文件 2,952ms、该用例 1,418ms；第 711–712 行：155 files / 2188 passed）；`pnpm install --frozen-lockfile` 后的 `test-unit-rerun` 通过（第 2970–2971 行：文件 4,726ms、该用例 3,378ms）。说明断言与实现均正确，仅是默认超时过紧。

### 2.2 R07F Lead 复跑（`gate-logs/r07f-lead-verify.log`）

- `test:unit` 通过（第 42–43 行：文件 3,150ms、该用例 2,056ms）。
- `test:coverage` 首跑（第 365 行）：`❯ |unit| tests/unit/scripts/api-freeze.test.ts (16 tests | 1 failed) 11594ms`；第 378 行：`× 临时副本修改默认值：快照检出 prop-default 且 CLI 非零退出 5499ms`；第 719–734 行：`Error: Test timed out in 5000ms.`，`Test Files 1 failed | 154 passed (155)`、`Tests 1 failed | 2188 passed (2189)`，exit 1。
- 20:32:21 RERUN `test:coverage`（第 1280 行起，注明 `RERUN test-coverage after timeout flake (api-freeze CLI temp-copy test 5.5s > 5s default)`）：第 1290 行文件 13,286ms；第 1303 行该用例 `7071ms`；第 1642 行 `Error: Test timed out in 5000ms.`；第 1655–1656 行再次 `1 failed | 154 passed (155)` / `1 failed | 2188 passed (2189)`，仍失败。R07F 线程自身 coverage 通过（见 `R07F-report.md`）。

### 2.3 本线程修改前对照（`gate-logs/r08t-before-targeted.log`）

`pnpm exec vitest run tests/unit/scripts/api-freeze.test.ts --reporter=verbose`（修改前）：16 passed，文件 15.94s（tests 12.42s）；冷启动首跑 test 1 4,989ms、test 13 2,990ms、test 12 735ms、test 14 821ms、test 15 834ms、test 16 153ms；第二次运行 test 1 445ms、test 13 2,601ms。默认 5s 余量极小，coverage/负载下必然越界。

## 三、根因

- 该文件 `CLI 与临时源码副本真实差异` describe 的 `beforeAll` 把 `packages/{ui,ai}/src` 全量复制到临时目录；用例内调用 `buildFreezeSnapshot`（解析全部组件 SFC 与类型导出）、`runCli`（`tests/package/helpers.ts` 以 `spawnSync` 启动 `scripts/check-api-freeze.mjs` 子进程）、`main`（再次全量快照）以及 `--write` 重建基线。单次全量快照约 0.4–1.4s，叠加子进程启动与临时目录 IO，正常 2–3s。
- Vitest 默认 `testTimeout = 5000ms`（`vitest.config.ts` 未配置 `testTimeout`）。机器负载高或 v8 coverage 插桩时，同一用例实测 5,499–7,071ms（Lead 日志），超过默认值即被 vitest 中断并报 `Test timed out in 5000ms`。
- 断言与实现正确：R05/R07F 的 RERUN 或线程内运行均通过；问题仅在默认超时对"全量快照 + spawn 子进程"用例过紧。
- 补充观测：describe 1 首个用例「当前源码生成的快照与已提交基线完全一致（无变化通过）」虽不 spawn CLI、不写临时副本，但在进程内对仓库源码执行全量 `buildFreezeSnapshot(v2Root)`；本机修改前冷启动实测 4,989ms（距 5,000ms 仅 11ms），属于同一类超时风险。

## 四、改动范围

**修改（仅超时设置）**

- `tests/unit/scripts/api-freeze.test.ts`：
  - 新增 `const SNAPSHOT_CLI_TIMEOUT = 30_000` 与两行中文注释，说明全量快照/CLI 用例在高负载或 coverage 插桩下可能超过默认 5,000ms，显式放宽到 30,000ms，断言、输入与期望不变。
  - 采用 Vitest 4 选项语法 `it(name, { timeout: SNAPSHOT_CLI_TIMEOUT }, fn)`（对应 `TestCollectorCallable` 重载 `(name, options?: TestCollectorOptions, fn?)` 与 `TestOptions.timeout`；runner 解析 `options.timeout ?? runner.config.testTimeout`）。
  - 逐项核对全部 16 个 `it` 用例，为其中 6 个全量快照 / spawn CLI / 临时副本用例显式设置 30,000ms；其余 10 个纯内存基线对比/差异检测用例（cloneBaseline + compareFreeze，8–33ms）保持默认 5,000ms，未改。
  - `beforeAll`（复制源码到 tempRoot）与 `afterAll`（清理）未改：非测试用例，hook 默认 `hookTimeout = 10,000ms`，实测快速且日志中无 hook 超时。

| # | describe | 用例 | runCli / 临时副本 / 全量快照 | 耗时观测（本机与 Lead 日志） | 超时 |
| ---: | --- | --- | --- | --- | --- |
| 1 | 冻结基线结构与一致性 | 当前源码生成的快照与已提交基线完全一致（无变化通过） | 全量快照 `buildFreezeSnapshot(v2Root)`（进程内） | 445–710ms；冷启动 4,989ms | **30,000ms** |
| 2 | 冻结基线结构与一致性 | 覆盖 manifest 全部组件目录与公开组件名，包级导出与 package.json 一致 | 无（仅读文件） | 109–126ms | 默认 5,000ms |
| 3 | 冻结基线结构与一致性 | 组件成员与源码一致（props 类型/必填/默认值、events 载荷、slots、exposes） | 无 | 7–8ms | 默认 5,000ms |
| 4 | 冻结基线结构与一致性 | 冻结清单稳定排序、无时间戳、无本机绝对路径、UTF-8/LF | 无 | 123–147ms | 默认 5,000ms |
| 5 | 差异检测正反例 | 仅版本号变化不触发失败（R09 升版本兼容） | 无（内存） | 10–18ms | 默认 5,000ms |
| 6 | 差异检测正反例 | 新增 prop 被检出 | 无 | 10–18ms | 默认 5,000ms |
| 7 | 差异检测正反例 | 删除 prop / 删除 event 被检出 | 无 | 11–13ms | 默认 5,000ms |
| 8 | 差异检测正反例 | prop 类型 / 必填 / 默认值变化被检出 | 无 | 9–12ms | 默认 5,000ms |
| 9 | 差异检测正反例 | event 载荷变化 / slot 变化 / expose 变化被检出 | 无 | 12–15ms | 默认 5,000ms |
| 10 | 差异检测正反例 | 组件新增 / 删除 / 改名被检出（同子路径改名显式标注） | 无 | 29–33ms | 默认 5,000ms |
| 11 | 差异检测正反例 | 包级导出 / 公开类型 / 类型定义 / 公开值导出变化被检出 | 无 | 10–12ms | 默认 5,000ms |
| 12 | CLI 与临时源码副本真实差异 | 仓库当前源码通过 CLI 退出 0；--help 正常 | 2× `runCli`（spawn CLI 子进程） | 715–790ms | **30,000ms** |
| 13 | CLI 与临时源码副本真实差异 | 临时副本修改默认值：快照检出 prop-default 且 CLI 非零退出 | `withTempMutation` + `buildFreezeSnapshot(tempRoot)` + `runCli` + `main` | 1,418–4,461ms；Lead 日志 5,499 / 5,641 / 7,071ms 超时 | **30,000ms** |
| 14 | CLI 与临时源码副本真实差异 | 临时副本修改 prop 类型 / 新增 prop / 删除 event 均被检出 | 2× `withTempMutation` + 2× `buildFreezeSnapshot(tempRoot)` | 821–1,346ms | **30,000ms** |
| 15 | CLI 与临时源码副本真实差异 | 临时副本 --write 重建基线后对比通过，且不修改仓库基线 | `withTempMutation` + `main(['--write', ...])` + `buildFreezeSnapshot(tempRoot)` | 811–1,378ms | **30,000ms** |
| 16 | CLI 与临时源码副本真实差异 | 基线缺失时 CLI 非零退出并提示使用 --write | `mkdtempSync` + `runCli` | 142–170ms | **30,000ms** |

- 核对结论：`runCli` 仅出现在用例 12/13/16；临时副本写入（`withTempMutation` / `mkdtempSync`）出现在 13/14/15/16；`buildFreezeSnapshot` 出现在 1（仓库源码）与 13/14/15（临时副本）；`main` 出现在 13/15。该文件不存在其他调用 `runCli` 或写临时副本的用例。

**新增**

- `docs/superpowers/reports/R08T-report.md`（本报告，12 节）。
- `gate-logs/r08t-*.log`（9 个：`r08t-before-targeted.log`、`r08t-targeted.log`、`r08t-timeout-proof.log`、`r08t-unit.log`、`r08t-coverage.log`、`r08t-lint.log`、`r08t-format.log`、`r08t-typecheck.log`、`r08t-api-freeze.log`，`git add -f`）。

**未改动（逐项确认）**

- `vitest.config.ts`（全局默认超时保持 5,000ms）、`scripts/check-api-freeze.mjs`、`docs/superpowers/api/public-api-freeze.json`：未改。
- 其他测试文件、`packages/**`、`apps/**`、依赖 / `pnpm-lock.yaml` / `pnpm-workspace.yaml`、CI 配置与计数断言、既有视觉/性能基线：未改。
- 断言、输入、期望零改动：`git diff` 仅新增常量与 6 处 `{ timeout: SNAPSHOT_CLI_TIMEOUT }` 参数；oxfmt 对 4 个较长用例名自动展开为多行参数，属纯缩进变化，断言文本逐字未变；未删除/跳过/弱化任何断言。
- 主工作区 `F:/CodeSpace/FitUI`、`.worktrees/integration`、`.worktrees/beta3-integration` 及其他 worktree：未触碰。

## 五、公共 API 与兼容影响

- **无公共 API / 兼容影响**：仅测试文件超时参数与报告/日志；`pnpm check:api-freeze` 输出「公开 API 冻结基线一致（差异 0 条）：@geniusmanyxh/fit-ai（15 组件 / 37 类型 / 35 导出子路径 / 19 公开值）；@geniusmanyxh/fit-ui（55 组件 / 179 类型 / 89 导出子路径 / 80 公开值）」，exit 0。
- 无源码、构建产物、依赖、配置或文档契约变化；生产运行时与包体积零影响；测试断言语义与输入完全不变。

## 六、测试命令、结果与退出码

所有命令在工作树根 `F:/CodeSpace/FitUI/.worktrees/r08t` 执行；日志位于 `gate-logs/r08t-*.log`。

| # | 命令 | 结果 | exit | 日志 |
| ---: | --- | --- | ---: | --- |
| 1 | `pnpm exec vitest run tests/unit/scripts/api-freeze.test.ts --reporter=verbose`（修改前对照） | 16 passed（16）；文件 15.94s（tests 12.42s）；test 1 冷启动 4,989ms、test 13 2,990ms | 0 | `r08t-before-targeted.log` |
| 2 | `pnpm exec vitest run tests/unit/scripts/api-freeze.test.ts --reporter=verbose`（修改后） | **16 passed（16）**；文件 11.30s（tests 7.85s）；test 13 2,757ms、test 14 892ms、test 15 811ms、test 12 790ms、test 1 486ms | 0 | `r08t-targeted.log` |
| 3 | `pnpm exec vitest run tests/unit/scripts/api-freeze.test.ts --testTimeout=500 --reporter=verbose`（显式超时生效验证） | **16 passed（16）**；test 12 760ms、test 13 2,754ms、test 14 876ms、test 15 874ms 均超过收紧后的全局 500ms 仍通过，证明 30s 显式超时覆盖全局默认 | 0 | `r08t-timeout-proof.log` |
| 4 | `pnpm test:unit` | **155 files / 2189 passed（2189）**（与基线一致，未增删/跳过测试）；263.58s | 0 | `r08t-unit.log` |
| 5 | `pnpm test:coverage` | **155 files / 2189 passed**；All files **98.37 / 94.25 / 98.98 / 99.57**（与基线一致）；公共工具 `packages/shared/src/demo-protocol.ts` **13/13（100%）PASS**；api-freeze 文件 10,623ms（test 13 4,461ms、test 14 1,334ms、test 15 1,315ms、test 12 761ms、test 1 710ms）；322.33s | 0 | `r08t-coverage.log` |
| 6 | `pnpm lint` | 0 warnings / 0 errors（1138 files，96 rules） | 0 | `r08t-lint.log` |
| 7 | `pnpm format:check` | All matched files use the correct format（1367 files） | 0 | `r08t-format.log` |
| 8 | `pnpm typecheck` | vue-tsc 无错误 | 0 | `r08t-typecheck.log` |
| 9 | `pnpm check:api-freeze` | 差异 0 条（fit-ai 15/37/35/19；fit-ui 55/179/89/80） | 0 | `r08t-api-freeze.log` |

- 门禁基线核对：unit 155 文件 / 2189 测试、coverage 98.37 / 94.25 / 98.98 / 99.57、公共工具 13/13、check:api-freeze 差异 0 均与 R07F 基线一致且全部 exit 0。
- 超时生效机制核对：vitest 4.1.12 `@vitest/runner` 中 `const timeout = options.timeout ?? runner.config.testTimeout`，`it(name, { timeout }, fn)` 的 `options.timeout = 30_000` 优先于全局配置；`--testTimeout=500` 实测进一步确认（用例 12/13/14/15 分别耗时 760/2,754/876/874ms 仍通过）。
- 稳定性证据：修改后 coverage 运行中 test 13 耗时 4,461ms（距旧 5s 默认仅 539ms），若无显式 30s 超时在稍高负载下即会复现 R05/R07F 的超时；本次 2189/2189 全绿。

## 七、浏览器验证

- 不适用 / 未运行：任务卡明确本任务只跑单测/类型/lint，不需要启动 dev server 或 Playwright；未改任何 UI、样式、文档或 e2e 相关文件；未使用任务卡端口（5159/5451/5461/5400），无残留进程。

## 八、性能与体积

- 生产代码、构建产物、包体积、运行时性能：零改动。
- 测试：操作集合不变（全量快照 / spawn 子进程 / 临时副本次数未变），仅将 6 个用例超时上限由默认 5,000ms 放宽到 30,000ms；`pnpm test:unit` 263.58s、`pnpm test:coverage` 322.33s（本机 Windows，maxWorkers=2，含 coverage 插桩与并发负载），消除高负载/coverage 下的偶发超时噪音，提升 R09 验收稳定性。

## 九、两轮评审发现与修复

**第一轮（正确性 / 覆盖）**

- 逐项核对 16 个用例与 helper 调用：`runCli` 仅用例 12/13/16；临时副本（`withTempMutation` / `mkdtempSync`）用例 13/14/15/16；`buildFreezeSnapshot` 用例 1（仓库源码）与 13/14/15（临时副本）；`main` 用例 13/15。6 个全量快照 / CLI / 临时副本用例全部设置 30,000ms，其余 10 个仅内存操作保持默认。
- 语法核对：vitest 4.1.12 `TestCollectorCallable` 支持 `(name, options?: TestCollectorOptions, fn?)`，`TestOptions.timeout?: number`；runner 实现 `options.timeout ?? runner.config.testTimeout`；以 `--testTimeout=500` 实测 16/16 通过（760–2,754ms 用例通过），确认显式超时真实生效而非仅类型通过。
- 发现与修复 1：初稿使用位置参数 `it(name, fn, 30_000)`，oxfmt 将 4 个较长用例整块展开；改为 Vitest 4 选项对象 `{ timeout: SNAPSHOT_CLI_TIMEOUT }`，短用例名单行保留、diff 更小；4 个长用例名仍由 oxfmt 自动展开为多行（规范格式，纯缩进变化，断言文本不变）。
- 发现与修复 2：修改前冷启动实测 describe 1 首个用例「当前源码生成的快照与已提交基线完全一致」达 4,989ms（距默认 5s 仅 11ms）；虽非 CLI/临时副本但同样执行全量 `buildFreezeSnapshot(v2Root)`，属同一类超时风险，故一并设置 30,000ms 并在报告与注释中说明。
- 覆盖与断言核对：未改断言、输入、期望；未跳过/删除测试；`test:unit` 2189/2189、`test:coverage` 2189/2189 且覆盖率 98.37/94.25/98.98/99.57 与基线一致；无未解决正确性问题。

**第二轮（契约 / 可维护性）**

- 路径纪律：修改仅 `tests/unit/scripts/api-freeze.test.ts`（仅超时），新增本报告与 `gate-logs/r08t-*.log`；未碰 `vitest.config.ts`、`scripts/**`、`packages/**`、`apps/**`、依赖/锁文件、冻结基线、CI 配置与其他测试；未触碰主工作区与其他 worktree。
- 代码风格：常量 `SNAPSHOT_CLI_TIMEOUT` 命名清晰 + 中文注释说明根因与不变量；LF、2 空格、单引号、无分号；`pnpm exec oxfmt tests/unit/scripts/api-freeze.test.ts` 已格式化；`git diff --check` 干净；`pnpm lint` 0 warnings/0 errors（1138 files）；`pnpm format:check` 1367 files 通过；`pnpm typecheck` 通过。
- 兼容与契约：`pnpm check:api-freeze` 差异 0 条；无公共 API / 基线 / 文档契约变化；报告计数与日志逐项核对（unit 2189；coverage 98.37/94.25/98.98/99.57；公共工具 13/13；timeout-proof 16/16）。
- 提交纪律：Conventional Commits 中文（`test(api-freeze): ...` / `docs(report): ...`），subject 非大写字母开头；仅暂存本任务文件；未 amend/rebase/push/tag/发布/部署；pre-commit lint + format:check 通过。
- 发现与处理：评估过为 `beforeAll`（复制源码到临时目录）也设置显式超时，但任务卡限定"用例"且 hook 默认 10s、日志中无 hook 超时，保持最小改动并记录在剩余风险；无未解决项。

## 十、剩余风险

1. **同文件外慢用例**：`date-range-picker.test.ts` 等文件级耗时约 5–7s（单测通常 <1s）仍使用默认 5s 单测超时；不在本任务范围（任务卡禁止改 `vitest.config.ts` 与其他测试文件）。
2. **`beforeAll` hook 超时**：复制 `packages/{ui,ai}/src` 到临时目录的 `beforeAll` 仍使用默认 `hookTimeout = 10,000ms`；当前所有日志无 hook 超时且实测远低于阈值；若未来极端负载触发，可在后续任务为 hook 显式设置超时。
3. **30,000ms 为有限上限**：Lead 日志最坏观测 7,071ms（coverage + 高负载），约 4 倍余量；若 CI 或更慢机器、杀毒扫描导致单次 >30s，仍需评估。`runCli` 内部 `spawnSync` 自身 timeout 为 200s，不会先于测试超时中断。
4. **脚本成本未优化**：未改 `scripts/check-api-freeze.mjs`，用例仍多次全量快照 + spawn 子进程（coverage 下 test 13 为 4,461ms）；进一步优化脚本或跨用例复用快照不在本任务允许路径内。
5. **未运行的门禁**：本任务未运行浏览器/消费/构建/性能门禁（任务卡明确仅单测/类型/lint；无生产代码改动），由 Lead 在集成 worktree 复核。
6. **环境说明**：Windows Git Bash 无 `rg`，检索使用 `grep`；修改前对照日志 `/tmp/r08t-before.log` 已复制归档为 `gate-logs/r08t-before-targeted.log`。

## 十一、提交记录

1. `c8b6fe1` — `test(api-freeze): 为全量快照与 CLI 临时副本用例设置显式超时`（`tests/unit/scripts/api-freeze.test.ts`；语义改动为新增 `SNAPSHOT_CLI_TIMEOUT = 30_000` 常量与 6 处 `{ timeout: SNAPSHOT_CLI_TIMEOUT }`，其余为 oxfmt 展开缩进）
2. 文档与证据提交（紧随其后，SHA 见 `git log`）：`docs(report): 新增 R08T 测试稳定性报告与门禁证据`（`docs/superpowers/reports/R08T-report.md`、`gate-logs/r08t-*.log` 经 `git add -f`）

- 仅本地提交，停留在 `fit2/r08t-api-freeze-timeout`；未 push、未合并、未打 tag、未发布、未部署；未 amend/rebase 已有提交。

## 十二、状态

- **状态：READY_FOR_REVIEW**
- 失败项：0（所有必跑门禁 exit 0）。
- 需 Lead 决定事项：无阻塞决策。请 Lead 评审 diff 与证据并在集成 worktree 复核；若偏好严格仅对 5 个 CLI/临时副本用例设置超时，可指示移除 describe 1 首个用例的显式超时，但本机冷启动实测其 4,989ms 已逼近默认 5s，建议保留。
- 最终 HEAD 以 `git log -1` 为准（本报告与 `gate-logs/r08t-*.log` 的文档提交位于代码提交 `c8b6fe1` 之后）。
