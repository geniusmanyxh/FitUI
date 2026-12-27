# E03 交付报告 — 性能基准制度化

## 1. 任务信息

| 项 | 值 |
| --- | --- |
| 任务编号 | E03（Alpha.3） |
| 分支 | `fit2/e03-perf` |
| Worktree | `F:/CodeSpace/FitUI/.worktrees/e03` |
| Base SHA | `61bab50`（`fit2/e00-integration` tip，含 E01 CI 与 E02 覆盖率） |
| 最终代码 SHA | `ff930e3`（提交 `30ef320` / `9955247` / `ff930e3`；报告提交紧随其后） |
| 状态 | `READY_FOR_REVIEW` |

## 2. 原始问题与复现

Q03 评审遗留三项（`docs/superpowers/reports/Q03-review.md` §9 M1/M2/M3）与新增六类专项场景需求：

1. **M1 场景自检不对称**：v2 侧 `button-mount`、`table-render`、`table-sort`、`dialog-cycle` 仅计时、无执行后负载断言；组件静默失效时可能空转计时。legacy 对应场景已有自检。
2. **M2 统计口径未统一**：中位数/P95 公式内联在 `run.mjs` 与 `run-table.mjs`，未抽共享模块，输出 JSON 的 `methodology` 未显式记录口径（上中位数、n=10 P95=最大值）。
3. **M3 消费夹具失败恢复缺口**：`tests/package/consumer-fixture.ts` 安装失败清理仅删 `node_modules` / `pnpm-lock.yaml` / marker，未清理 pnpm 调试日志；清理抛错会掩盖原始安装错误；安装返回但未生成 `node_modules` 仍写 marker。
4. **新增场景缺失**：Table 大数据（1000/5000/10000 行渲染+排序）、Table 批量操作（多选/全选/刷新/跨页）、Select 大列表（1000/10000 项筛选+键盘导航）、Form 100 字段校验与局部更新、AI Markdown 长文本/代码块/表格流式、AI BubbleList 100/500/1000 条历史消息均无基准页面、运行器、基线与守卫。

**复现（TDD 红证据）**：先写 `tests/perf/{methodology,guard,consumer-fixture,scenario-assertions}.test.ts`，执行：

```bash
pnpm exec vitest run --config tests/perf/vitest.config.ts
# EXIT=1：5 failed / 2 passed
# - guard.test.ts / methodology.test.ts / scenario-assertions.test.ts：Cannot find module（guard / methodology.mjs / assertions）
# - consumer-fixture.test.ts：3 failed（pnpm-debug.log 未清理；清理失败掩盖安装错误；未生成 node_modules 未判失败）
# - regression.test.ts：2 failed（尚无 latest.json，既有守卫按预期显式失败）
```

红证据日志：`~/.capy/work/e03/red-1.log`。

## 3. 根因

- **M1**：场景函数只返回 `performance.now()` 差值，未在计时后校验 DOM 行数/列数/排序结果/弹层 body 挂载卸载；缺少统一断言辅助与「每个场景必须断言」的守卫。
- **M2**：`run.mjs` 与 `run-table.mjs` 各自复制 `WARMUP=3`、`RUNS=10` 与 `sorted[floor(n/2)]` / `sorted[ceil(n*0.95)-1]` 公式；n=10 时上中位与 P95=max 的语义未写入输出 JSON。
- **M3**：`clean()` 产物清单不完整；`catch` 中 `clean()` 抛错直接覆盖安装错误；安装成功判定只看 `runInstall` 是否抛错，未校验 `node_modules` 实际生成。
- **新场景**：缺少对应页面/入口/场景模块/运行器/基线/守卫；Table 10 列 × 10000 行排序暴露 FitTable 排序重建性能问题（见 §8 PERF-02）；本机共享设备负载波动导致绝对阈值不稳定（见 §6 稳定性数据）。

## 4. 改动范围

### apps/benchmark/

- 新增 `methodology.mjs` + `methodology.d.mts`：统一 `WARMUP=3`、`RUNS=10`、`upperMedian`、`nearestRankP95`、`summarizeSamples`、`METHODOLOGY`（含 median/p95 定义）。
- 新增 `runner-lib.mjs` + `runner-lib.d.mts`：工具解析、Vite 基准服务、Playwright 测量循环、环境快照、结果落盘与 oxfmt 格式化。
- `run.mjs`：改用共享库与统一口径；输出 `methodology` 显式记录定义；保持 8 场景与 `--legacy` 逻辑；不写 `tests/perf/baseline.json`。
- `run-table.mjs`：改用共享库与统一口径；输出新增 `methodology` 与内存字段（附加字段）。
- 新增 `scenarios-list.mjs` + `.d.mts`：20 个专项场景 ID/URL 单一来源。
- 新增 `run-scenarios.mjs`：专项场景运行器，结果写 `apps/benchmark/results/scenarios-<时间戳>.json` 与 `scenarios-latest.json`（不写基线文件）。
- 新增 6 个页面/入口：`table-large.html`、`table-batch.html`、`select-large.html`、`form.html`、`markdown.html`、`bubble-list-scale.html` 及对应 `src/*-entry.ts`。
- 新增 3 个组件：`table-batch-view.vue`、`form-view.vue`、`markdown-view.vue`。
- 新增场景模块：`assertions.ts`、`table-large.ts`、`table-batch-state.ts`、`table-batch.ts`、`select-large.ts`、`form-state.ts`、`form.ts`、`markdown.ts`、`bubble-list-scale.ts`；`data.ts` 增加 Select 选项与 Markdown 混合文档生成；`state.ts` 增加 `markdownContent`。
- 既有 8 场景（`button-mount`、`button-update`、`input-update`、`table-render`、`table-sort`、`bubble-list`、`streaming`、`dialog-cycle`）全部接入 `assertions.ts` 后置负载断言。

### tests/perf/

- 新增 `methodology.test.ts`（6 用例）、`guard.ts` + `guard.test.ts`（9 用例）、`scenario-assertions.test.ts`（4 用例，含「每个场景必须调用断言」静态守卫）、`consumer-fixture.test.ts`（4 用例）、`baseline-integrity.test.ts`（3 用例，防自动覆盖）。
- `regression.test.ts`：改用共享 `guard.ts`，保留既有 3 个断言与 10% 绝对中位数口径。
- `vitest.config.ts`：include 收窄为 `tests/perf/*.test.ts`（既有 8 场景守卫与单测）；新增 `vitest.scenarios.config.ts`（专项守卫隔离）。
- 新增 `scenarios-baseline.json`：20 场景真实基线（source/date/environment/methodology/threshold/thresholdRationale/stability/scenarios，含样本数组、数据规模、逐场景门槛与 minDeltaMs）。
- 新增 `scenarios/regression.test.ts`：专项场景回归守卫（缺失基线/结果显式失败；负载因子归一化相对判定 + 逐场景门槛 + 微基准绝对下限）。

### tests/package/consumer-fixture.ts

- 清理产物扩展为 `node_modules`、`pnpm-lock.yaml`、`.install-marker`、`pnpm-debug.log`、`.pnpm-debug.log`。
- 清理失败不再掩盖原始安装错误：聚合为含安装错误与清理失败明细的错误（`cause` 保留原始错误）；预清理失败显式抛错。
- 安装返回后校验 `node_modules` 存在，否则视为失败并清理；下一次调用可干净重装。
- `ConsumerFixtureOptions` 新增可选 `removePath` 测试注入（仅测试用，不影响既有调用方）。

### package.json

- 仅新增 `test:perf:scenarios` 脚本；`test:perf` 保持不变；未改依赖/版本/锁文件。

### 未修改

- `tests/perf/baseline.json`（零 diff，见 §6）。
- `packages/**`（组件源码零改动；性能缺陷只立案）。
- `pnpm-lock.yaml`、`pnpm-workspace.yaml`、`.github/workflows/**`、`scripts/**`（E01 `fit2-perf.yml` 经 `scripts/ci.mjs` 可选钩子自动纳入新脚本，无需改 workflow）。
- `tests/consumer/fixture.test.ts`（既有断言零改动，回归通过）。

## 5. 公共 API / 兼容影响

- **发布包**：无公共 API、组件源码、样式或依赖变更；构建体积无变化。
- **消费夹具**：`ConsumerFixtureOptions` 新增可选 `removePath`；安装失败清理更严格（新增调试日志清理、错误聚合、`node_modules` 存在性校验）。既有 `tests/consumer/fixture.test.ts` 6 用例与 `pnpm test:package` 93 用例全部通过。
- **基准输出**：`run.mjs` / `run-scenarios.mjs` / `run-table.mjs` 的 `methodology` 新增 `median` / `p95` 定义字符串（附加字段）；`latest.json` 仍为 8 场景，`scenarios-latest.json` 为 20 场景；既有守卫读取字段不变。
- **根脚本**：新增 `test:perf:scenarios`；`test:perf` 行为不变；`scripts/ci.mjs` 的 `perf` 流程现在解析为 `['test:perf', 'test:perf:scenarios']`（`skipped=[]`）。
- **测试配置**：`tests/perf/vitest.config.ts` 仅收顶层用例；专项守卫由 `vitest.scenarios.config.ts` 单独运行，避免 `test:perf` 误跑专项守卫。

## 6. 测试命令 + 结果 + 退出码

### 6.1 TDD 红 → 绿

| 命令 | 结果 | 退出码 | 证据 |
| --- | --- | --- | --- |
| `pnpm exec vitest run --config tests/perf/vitest.config.ts`（实现前） | 5 failed / 2 passed；3 套件缺模块；M3 3 失败 | 1 | `~/.capy/work/e03/red-1.log` |
| `pnpm exec vitest run --config tests/perf/vitest.config.ts tests/perf/{methodology,guard,consumer-fixture,scenario-assertions}.test.ts`（实现后） | 4 文件 / 19 用例通过 | 0 | `~/.capy/work/e03/green-unit.log` |
| `pnpm exec vitest run --config tests/consumer/vitest.config.ts tests/consumer/fixture.test.ts` | 6 用例通过（既有 M3 断言零改动） | 0 | 终端输出 |

### 6.2 M1 / M2 / M3 专项证据

- **M1 断言覆盖**：`scenario-assertions.test.ts` 静态检查所有含 `export async function run*` 的场景模块均导入 `assertions` 并调用 `assert*`；8 个既有场景 + 20 个新场景全部通过。
- **M1 负向注入**：临时将 `table-render.ts` 行数期望改为 999，执行单场景测量：

  ```text
  page.evaluate: Error: Table 渲染行数 自检失败：实际 1000（期望 999）
  M1_INJECT_EXIT=1
  ```

  恢复后通过；日志 `~/.capy/work/e03/m1-inject.log`。
- **M2 口径**：`methodology.test.ts` 6 用例覆盖上中位数（n=10 第 6 个）、nearest-rank P95（n=10 最大值）、样本顺序保留、空样本/非有限值抛错、`METHODOLOGY` 定义；`latest.json` 与 `scenarios-latest.json` 的 `methodology` 均含 `median`/`p95` 定义（已核对）。
- **M3 清理/重装**：`consumer-fixture.test.ts` 4 用例覆盖「失败 → 清理半残缓存（含 pnpm 调试日志）→ 下一次调用干净重装成功」「连续两次失败 → 第三次成功」「清理失败不掩盖原始错误 → 下一次重试成功」「安装未生成 node_modules 视为失败 → 下一次重装」；全部通过。

### 6.3 守卫与注入验证

| 命令 | 结果 | 退出码 | 证据 |
| --- | --- | --- | --- |
| `pnpm exec vitest run --config tests/perf/vitest.scenarios.config.ts`（注入 `table-large-render-1000` 中位数 ×2） | FAIL：`原始退化 149.8%，负载归一化后退化 121.5%（>25%，负载因子 1.13）` | 1 | `~/.capy/work/e03/guard-inject.log` |
| 恢复 `scenarios-latest.json` 后同上 | 3 用例通过 | 0 | 终端输出 |
| `node -e "import('./scripts/ci.mjs').then(m => m.resolveFlowSteps('perf'))"` | active `['test:perf','test:perf:scenarios']`，skipped `[]` | 0 | 终端输出 |

### 6.4 根脚本与门禁

| 命令 | 结果 | 退出码 | 证据 |
| --- | --- | --- | --- |
| `FIT_PLAYGROUND_PORT=5136 pnpm test:perf` | 8 场景运行成功；6 文件 / 29 用例通过 | 0 | `~/.capy/work/e03/test-perf-final2.log` |
| `FIT_PLAYGROUND_PORT=5136 pnpm test:perf:scenarios` | 20 场景运行成功；1 文件 / 3 用例通过 | 0 | `~/.capy/work/e03/test-perf-scenarios-final.log` |
| `FIT_PLAYGROUND_PORT=5136 node apps/benchmark/run-table.mjs` | render 44.3/51.5ms，sort 65.2/184.1ms；输出含 methodology | 0 | `~/.capy/work/e03/run-table.log` |
| `pnpm test:coverage` | 84 文件 / 1231 用例通过；All files 99.18% stmts / 95.43% branch / 99.32% funcs / 99.84% lines；公共工具 13/13 = 100% PASS | 0 | `~/.capy/work/e03/gate-coverage.log` |
| `pnpm test:package` | 11 文件 / 93 用例通过（真实消费夹具安装路径） | 0 | `~/.capy/work/e03/gate-package.log` |
| `pnpm lint` | 0 warnings / 0 errors（771 文件） | 0 | `~/.capy/work/e03/gate-lint-final.log` |
| `pnpm format:check` | 947 文件全部通过 | 0 | `~/.capy/work/e03/gate-format-final.log` |
| `pnpm typecheck` | 0 错误 | 0 | `~/.capy/work/e03/gate-typecheck-final.log` |
| `git diff --check` | 无输出 | 0 | 终端输出 |

**未运行项（如实记录）**：

- `node apps/benchmark/run.mjs --legacy`：退出 1，提示「未找到 1.x 预构建产物 packages/fit-ui/dist/es」；主工作区当前无 1.x dist，属环境限制。legacy 别名逻辑仅重构进 `runner-lib.mjs`，口径未改。
- 全量 `pnpm test:consumer`（约 2–7 分钟）：未跑；已跑 `pnpm test:package`（93 用例）与 `tests/consumer/fixture.test.ts`（6 用例）覆盖消费夹具真实安装/清理路径。
- `pnpm test:treeshake`：未跑；本次未改 `packages/**`、依赖或构建配置，无体积/摇树影响。

### 6.5 既有 8 场景 baseline 零 diff 核对

```text
git diff 61bab50 -- tests/perf/baseline.json | wc -l  => 0
sha256(tests/perf/baseline.json)                        => 86babe381cc996e139ba852b10a6a642b277c7bd2d0dcc449277c711fcf347cf
git show 61bab50:tests/perf/baseline.json | sha256sum   => 86babe381cc996e139ba852b10a6a642b277c7bd2d0dcc449277c711fcf347cf
```

`baseline-integrity.test.ts` 另断言既有基线保持 8 场景 + `threshold: 0.1`、与专项基线场景集合互不重叠、运行器源码不写入基线文件。

**既有 8 场景最终运行（本机，低负载）**：

| 场景 | 基线中位数（Ryzen） | 本机最终中位数 | 本机 P95 |
| --- | ---: | ---: | ---: |
| button-mount | 14.0 | 9.0 | 11.7 |
| button-update | 15.3 | 6.8 | 12.5 |
| input-update | 7.9 | 3.2 | 3.6 |
| table-render | 68.5 | 45.0 | 51.5 |
| table-sort | 110.7 | 56.6 | 222.5 |
| bubble-list | 46.9 | 28.9 | 33.7 |
| streaming | 42.5 | 23.5 | 24.8 |
| dialog-cycle | 4.4 | 2.4 | 2.8 |

本机（Intel i9-14900HX）最终运行全部低于 Ryzen 基线，守卫通过；E01 曾记录本机高负载下 8 场景整体超阈值（环境噪声），本次未修改 `baseline.json`。

### 6.6 新场景实测数据与门槛依据

**环境**：Intel(R) Core(TM) i9-14900HX / 32 逻辑核 / 63.74GB / node v24.11.1 / win32 10.0.26300 / Chromium 161.0.8219.4（Playwright 无头）/ vue 3.6.0-rc.20。基线来源：`apps/benchmark/results/scenarios-2026-12-27T07-42-16-647Z.json`（warmup 3 + runs 10，样本数组见 `tests/perf/scenarios-baseline.json`）。

| 场景 | 数据规模 | 基线中位数 ms | 基线 P95 ms | 最终运行中位数 ms | 最终 P95 ms | 门槛 | minDeltaMs |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| table-large-render-1000 | 1000 行 × 5 列渲染 | 20.1 | 34.4 | 24.1 | 39.1 | 25% | — |
| table-large-render-5000 | 5000 行 × 5 列渲染 | 112.7 | 186.9 | 123.4 | 208.4 | 25% | — |
| table-large-render-10000 | 10000 行 × 5 列渲染 | 192.6 | 399.4 | 219.8 | 507.0 | 25% | — |
| table-large-sort-1000 | 1000 行 × 5 列排序（c3 升序） | 16.8 | 18.5 | 18.5 | 20.1 | 25% | — |
| table-large-sort-5000 | 5000 行 × 5 列排序（c3 升序） | 269.9 | 582.4 | 300.3 | 650.5 | 45% | — |
| table-large-sort-10000 | 10000 行 × 5 列排序（c3 升序） | 2832.9 | 3360.6 | 2978.6 | 3676.2 | 25% | — |
| table-batch-select | 200 行/页，逐行多选 100 行 | 24.9 | 28.7 | 32.9 | 37.4 | 25% | — |
| table-batch-select-all | 200 行/页，表头全选 | 1.6 | 1.7 | 1.9 | 2.1 | 25% | 1 |
| table-batch-refresh | 200 行/页，选中 50 行后替换数据数组刷新 | 3.1 | 7.4 | 3.6 | 7.6 | 25% | 1 |
| table-batch-cross-page | 2 页 × 200 行，全选→翻页→全选→返回首页 | 22.4 | 24.7 | 25.9 | 29.2 | 25% | — |
| select-filter-1000 | 1000 项，查询「选项 99」筛选 | 0.9 | 1.1 | 1.2 | 1.3 | 70% | 1 |
| select-filter-10000 | 10000 项，查询「选项 99」筛选 | 7.0 | 7.4 | 7.5 | 8.6 | 25% | — |
| select-keyboard-1000 | 1000 项，ArrowDown 打开 + 50 次键盘导航 | 39.1 | 49.6 | 38.8 | 43.6 | 25% | — |
| select-keyboard-10000 | 10000 项，ArrowDown 打开 + 50 次键盘导航 | 415.2 | 727.3 | 451.1 | 670.6 | 25% | — |
| form-validate-100 | 100 字段，50 个必填错误校验 | 0.7 | 0.9 | 0.9 | 1.0 | 25% | 0.5 |
| form-update-100 | 100 字段，单字段局部更新 | 0.1 | 0.1 | 0.1 | 0.2 | 25% | 0.5 |
| ai-markdown-streaming | 3690 字符混合文档（24 段 + 40 行代码块 + 24 行表格），64 字符/片段共 58 次增量 | 4.6 | 5.4 | 4.8 | 5.4 | 25% | — |
| ai-bubble-list-100 | 100 条历史消息 | 5.1 | 5.9 | 5.1 | 6.1 | 75% | 5 |
| ai-bubble-list-500 | 500 条历史消息 | 22.2 | 26.7 | 22.9 | 27.2 | 65% | 20 |
| ai-bubble-list-1000 | 1000 条历史消息 | 43.2 | 46.9 | 47.0 | 51.7 | 25% | — |

**稳定性与门槛依据**：

- 本机共 6 次完整运行（warmup 3 + runs 10），相对基线（run2）的负载因子（全部 20 场景原始退化比的上中位数）依次为 `1.00 / 1.06 / 1.14 / 1.10 / 6.00 / 5.94`；第 5/6 次（08:39 / 08:58）整机约 5.9–6.0 倍慢（同时段后台进程/系统负载高，运行耗时 354–408s，正常约 70–77s）。
- 绝对阈值下第 5/6 次全场景误报（如 `table-batch-cross-page` 28.7ms vs 22.4ms = +28.1%）；据此专项守卫采用**负载因子归一化相对判定**：`normalized = (run - base × loadFactor) / (base × loadFactor)`，`loadFactor = upperMedian(run/base)`。归一化后第 5/6 次各场景退化比回到 0.71–1.16 区间，单场景回归仍可检出（注入验证见 §6.3）。
- 默认门槛 0.25（25%）；逐场景门槛按归一化后观测波动 × 1.5 向上取整到 0.05：`table-large-sort-5000` 38% → 0.45；`select-filter-1000` 65% → 0.70；`ai-bubble-list-100` 72% → 0.75；`ai-bubble-list-500` 62% → 0.65。
- 微基准（<10ms 或 0.1ms 计时量化）设置 `minDeltaMs` 绝对下限：`table-batch-select-all` 1ms、`table-batch-refresh` 1ms、`select-filter-1000` 1ms、`form-validate-100` 0.5ms、`form-update-100` 0.5ms、`ai-bubble-list-100` 5ms、`ai-bubble-list-500` 20ms。
- 既有 8 场景守卫保持绝对 10% 中位数口径不变；专项场景使用独立基线文件与上述门槛。

## 7. 浏览器验证 + 截图

- 真实 Chromium（Playwright 无头）经 `run-scenarios.mjs` 执行全部 20 个专项场景，每个场景 3 次预热 + 10 次正式运行，执行后断言全部通过；M1 负向注入验证断言失败会抛错并使运行器退出 1。
- 截图由临时 showcase 页面（复用同一批组件与确定性数据，截图后已删除，不提交）在 Chromium 中渲染并截取，保存于 `~/.capy/artifacts/captain-fitui/renders/E03/`：
  - `table-large.png`：1000 行 × 5 列表格（c3 可排序表头）。
  - `table-batch.png`：选择列 + 多选 3 行（表头半选态）。
  - `select-large.png`：1000 项 Select 输入「选项 99」后筛选出 11 项下拉列表。
  - `form.png`：100 字段表单校验后显示必填错误（`field0 必填` 等）。
  - `markdown.png`：长文本 + 代码块 + 表格混合 Markdown 渲染。
  - `bubble-list.png`：100 条历史消息 BubbleList（自动落底）。
  - `overview.png`：六类场景总览。

## 8. 性能 / 体积变化

- **发布包体积**：无变化（未改 `packages/**`、依赖、构建配置；未新增依赖/未改锁文件）。
- **基准套件耗时**：`test:perf` 约 10s；`test:perf:scenarios` 正常负载约 70–77s（20 场景 × 13 次运行）；整机高负载时约 354–408s（5.9–6.0 倍慢，相对守卫可归一化）。
- **新场景性能观察**：
  - Table 大数据 5 列：渲染 1000/5000/10000 行约 20/113/193ms；排序约 17/270/2833ms。
  - **PERF-02（立案，交 Lead/Owner）**：10 列 × 10000 行排序首轮实测中位数 14.5s、P95 38.3s（5 列同规模 2.6–2.8s），疑似 Vapor keyed diff / 行重建路径；组件源码未改，仅立案。
  - Select 大列表：筛选 1000/10000 项约 0.9/7.0ms；键盘导航（打开 + 50 次 ArrowDown）约 39/415ms。
  - Form 100 字段：校验（50 个必填错误）约 0.7ms；单字段局部更新约 0.1ms。
  - AI Markdown：58 次流式增量约 4.6ms（代码块使用 `text` 语言避免 shiki 异步 chunk 污染；shiki 体积/高亮见 Q03 OBS-03）。
  - AI BubbleList：100/500/1000 条约 5/22/43ms。

## 9. 两轮评审发现与修复

### 第一轮：需求符合性

1. **Table 大数据 10 列 × 10000 行排序 14.5s / P95 38.3s**，导致专项套件 282s 且极不稳定。修复：列数改为 5（行规模为主变量，仍覆盖 1000/5000/10000 行渲染与排序），套件降至约 70s；10 列数据作为 PERF-02 立案写入报告与场景注释。
2. **绝对阈值在本机负载尖峰下误报**（第 5/6 次整机 5.9–6.0 倍慢；`table-batch-cross-page` +28.1% > 25%）。修复：专项守卫引入负载因子归一化相对判定 + 逐场景门槛 + 微基准 `minDeltaMs`，依据 6 次运行数据；既有 8 场景保持绝对 10% 口径。
3. **`test:perf` 与专项守卫隔离**：原 `tests/perf/vitest.config.ts` 的 `**/*.test.ts` 会让 `test:perf` 误跑专项守卫（缺 `scenarios-latest.json` 时失败）。修复：顶层 include + 新增 `vitest.scenarios.config.ts`。
4. **M3 清理不完整/掩盖错误/未校验安装产物**：补齐 pnpm 调试日志清理、错误聚合（保留 `cause`）、安装后 `node_modules` 校验；单测覆盖失败→清理→重试成功与连续失败路径。

### 第二轮：工程质量

1. **相对守卫浮点边界**：`(110/100) - 1 = 0.10000000000000009 > 0.1` 导致恰好 10% 边界误判。修复：绝对模式用 `(run - base) / base`，相对模式用 `(run - base × loadFactor) / (base × loadFactor)`；`guard.test.ts` 覆盖。
2. **`table-batch-refresh` 断言过宽**：原 `textContent` 包含 `'1000'` 可能命中其他单元格。修复：精确校验首行 c0 单元格 `'1000'` 与行数 200；移除未使用 import。
3. **`runner-lib.d.mts` 类型依赖**：原计划引用 `@playwright/test` 类型（根不可解析）。修复：改为结构化 `BenchPage` / `BenchBrowser` 接口，避免依赖内部测试包类型。
4. **运行器重复逻辑**：`run.mjs` / `run-table.mjs` / `run-scenarios.mjs` 重复测量与落盘。修复：抽取 `methodology.mjs` + `runner-lib.mjs` 统一复用；验证 `run-table.mjs` 输出含 `methodology`。
5. **基线防自动覆盖**：新增 `baseline-integrity.test.ts`（既有基线 8 场景 + 0.1、专项基线 20 场景、场景集合不重叠、运行器源码不写基线文件）；`scenarios-baseline.json` 同步记录 6 次稳定性运行、负载因子与门槛公式。

## 10. 剩余风险

1. **共享设备负载波动**：本机 6 次运行中出现 2 次整机 5.9–6.0 倍慢；相对守卫可抵消整机波动，但若负载只影响单个场景（GC/后台干扰）仍可能误报。建议在 E01 固定设备 `fitui-perf` runner 上复跑确认。
2. **跨设备基线**：新场景基线来自 Intel i9-14900HX；固定设备 runner 若硬件不同，首次运行可能整体偏移（相对守卫可抵消整机差异，逐场景门槛需在固定设备复核/由 Lead 决定是否重新入库）。既有 8 场景基线来自 AMD Ryzen AI 9 365，本次未改。
3. **PERF-02**：Table 10 列 × 10000 行排序 14.5s / P95 38.3s（5 列 2.6–2.8s），疑似 Vapor keyed diff / 行重建；组件源码未改，交 Lead/Owner 归因。
4. **微基准灵敏度**：`form-update-100`（0.1ms）、`form-validate-100`（0.7ms）、`select-filter-1000`（0.9ms）受 0.1ms 计时量化影响，使用 `minDeltaMs` 绝对下限，回归检出灵敏度有限。
5. **AI Markdown 高亮口径**：场景使用 `text` 代码块避免 shiki 异步 chunk 污染流式计时；shiki 高亮性能/体积未纳入本场景（Q03 OBS-03 已立案）。
6. **未运行项**：`run.mjs --legacy`（主工作区无 1.x dist）、全量 `test:consumer`、`test:treeshake` 未跑；已用 `test:package`（93 用例）、`tests/consumer/fixture.test.ts`（6 用例）、`test:coverage`（1231 用例）覆盖受影响路径。

## 11. 提交列表

| SHA | 提交 |
| --- | --- |
| `30ef320` | `feat(benchmark): 统一性能测量口径并补齐场景负载自检` |
| `9955247` | `fix(consumer): 加固消费夹具安装失败清理与重装` |
| `ff930e3` | `feat(benchmark): 新增六类专项性能场景与基线守卫` |
| （报告提交） | `docs(reports): 添加 E03 性能基准制度化交付报告` |

## 12. 状态

`READY_FOR_REVIEW`
