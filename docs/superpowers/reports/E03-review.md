# E03 评审报告 — 性能基准制度化

- 评审人：Lead（Captain FitUI）
- 评审日期：2026-12-27
- 被评审分支：`fit2/e03-perf`（tip `6b1d5ca`，基准 `61bab50`；首轮 `30ef320`/`9955247`/`ff930e3`/`dfd18da`，第一轮修复 `8b80e1e`/`b34f3b1`/`08b1236`，第二轮修复 `cf05fc4`/`6b1d5ca`）
- 合并提交：`f944582`（`--no-ff` 合并入 `fit2/e00-integration`）
- 结论：**ACCEPTED**（需求符合性 + 工程质量两轮通过；Lead 三轮复跑：首轮 13/14（专项守卫 2 次失败）→ 第一轮修复 9/10（专项守卫 3 次中 1 次失败）→ 第二轮修复 9/9 全绿（含专项守卫连续 3 次通过））

## 一、需求符合性评审

| 任务卡 E03 / ADR-008 §3 E03 要求 | 判定 | 证据 |
|---|---|---|
| 保留原有 8 场景与 10% 中位数退化限制 | ✅ | `tests/perf/baseline.json` 零 diff（sha256 `86babe38…`，8 场景 + threshold 0.1）；`regression.test.ts` 绝对中位数口径不变；`test:perf` 8 场景 40 用例通过 |
| M1 后置负载断言 | ✅ | `apps/benchmark/src/scenarios/assertions.ts`；8 既有 + 20 新场景全部接入；`scenario-assertions.test.ts` 静态守卫；负向注入（期望 999 行）→ 运行器 exit 1 |
| M2 中位数/P95 口径统一 | ✅ | `apps/benchmark/methodology.mjs`（warmup 3 + runs 10、上中位数、nearest-rank P95、best-of-3、局部对照）；`run.mjs`/`run-table.mjs`/`run-scenarios.mjs` 统一复用；输出 JSON `methodology` 显式记录；`methodology.test.ts` |
| M3 消费安装失败缓存清理/重装 | ✅ | `tests/package/consumer-fixture.ts` 清理扩展（node_modules/pnpm-lock.yaml/.install-marker/pnpm-debug.log/.pnpm-debug.log）、错误聚合保留 cause、安装后校验 node_modules；`tests/perf/consumer-fixture.test.ts` 4 用例 + 既有 `tests/consumer/fixture.test.ts` 6 用例通过 |
| Table 大数据（1000/5000/10000 行渲染+排序） | ✅ | `table-large.ts`：渲染 5 列 1000/5000/10000；排序 1000/5000 行 5 列、10000 行 3 列（稳定性方案，见下）；20 专项场景之一 |
| Table 批量操作（多选/全选/刷新/跨页） | ✅ | `table-batch.ts` 4 场景（select/select-all/refresh/cross-page） |
| Select 大列表（1000/10000 项筛选+键盘） | ✅ | `select-large.ts` 4 场景（filter/keyboard × 1000/10000） |
| Form 100 字段校验+局部更新 | ✅ | `form.ts` 2 场景（validate-100/update-100） |
| AI Markdown 长文本/代码块/表格流式 | ✅ | `markdown.ts` 1 场景（3690 字符混合文档 58 次增量） |
| AI BubbleList 100/500/1000 条 | ✅ | `bubble-list-scale.ts` 3 场景 |
| 新场景先建真实基准（设备/浏览器/数据规模/样本）再定门槛 | ✅ | `tests/perf/scenarios-baseline.json`（source/date/environment/methodology/thresholdRationale/stability/scenarios，含样本数组、dataScale、逐场景门槛与 minDeltaMs、7 轮稳定性数据） |
| 禁止自动覆盖现有 baseline | ✅ | `baseline-integrity.test.ts`（既有基线 8 场景 + 0.1、专项基线 20 场景、场景集合不重叠、运行器源码不写基线文件）；`tests/perf/baseline.json` sha256 一致 |
| 新增 `test:perf:scenarios` 并接入 E01 perf 流程 | ✅ | `package.json` 仅新增该脚本；`resolveFlowSteps('perf')` = `['test:perf','test:perf:scenarios']`（skipped=[]） |

## 二、工程质量评审

- 改动范围：`apps/benchmark/**`、`tests/perf/**`、`tests/package/consumer-fixture.ts`、`package.json`（仅 1 行脚本）、`docs/superpowers/reports/E03-report.md`，以及 `gate-logs/e03-*.log` 证据日志（`git add -f` 归档，只读日志，Alpha.2 D04 先例可接受）；`pnpm-lock.yaml`、`pnpm-workspace.yaml`、`packages/**`、`apps/docs/**`、`internal/**`、`tests/perf/baseline.json` 零 diff。
- TDD：红证据（`tests/perf` 5 failed / 2 passed，exit 1）→ 实现后绿；M1 负向注入、守卫注入（单场景 ×2 → exit 1）、M3 失败→清理→重试成功均有测试/日志证据。
- 三轮评审与修复：
  1. 首轮交付（`dfd18da`）：Lead 复跑 13/14 绿，`test:perf:scenarios` 连续两次失败（`table-large-sort-10000` 归一化 +25.3%；`table-large-render-1000` +87.3%、`sort-1000` +29.4%）→ 退回。
  2. 第一轮修复（`08b1236`）：局部负载对照归一化（每样本前后测确定性 DOM/JS 对照，取较小值）+ 逐场景门槛 0.25–0.60 + `sort-10000` 归一化中位数 + `form-update-100` 原始中位数 + minDeltaMs；Lead 复跑 9/10 绿，3 次专项中第 2 次仍失败于 `table-large-sort-10000`（归一化中位数 1906.4 vs 1337.1，+42.6% > 35%；样本 1.39s–5.16s）→ 再次退回。
  3. 第二轮修复（`6b1d5ca`）：`table-large-sort-10000` 改 3 列（保留 10000 行排序覆盖）+ best-of-3 中位数统计量（`guardMetric: 'best3'`，归一化 best3 252，门槛 0.35，minDeltaMs 100）；线程连续 5 次专项运行全过；Lead 复跑 9/9 全绿（专项连续 3 次通过，sort-10000 归一化 min 229.5/216.1/228.1 均低于基线 252）。
- 遗留说明（接受，不阻塞）：
  1. 本机共享负载存在间歇性 4–6 倍慢窗口；专项守卫用局部对照归一化 + best-of-3/最小样本 + 逐场景门槛抵消，既有 8 场景仍为绝对 10% 口径（高负载窗口可能误报，与 Alpha.2/E01 结论一致）。
  2. 新场景基线来自 Intel i9-14900HX；固定设备 `fitui-perf` runner 若硬件不同需复核门槛（Lead 决定：保留当前基线，首次固定设备运行后按实测再评估）。
  3. PERF-02：Table 10 列 × 10000 行排序首轮实测中位数 14.5s / P95 38.3s（5 列 2.8s、3 列 ~1.0s），疑似 Vapor keyed diff/行重建；组件源码未改，作为后续性能专项候选记录（不在 Alpha.3 范围）。
  4. 微基准（form-update-100 0.1ms、form-validate-100 0.7ms、select-filter-1000 0.9ms）受 0.1ms 量化影响，用 minDeltaMs 保护，回归灵敏度有限。
  5. AI Markdown 场景使用 `text` 代码块避免 shiki 异步 chunk 污染流式计时（shiki 高亮性能/体积见 Q03 OBS-03）。
  6. 未运行：`run.mjs --legacy`（主工作区无 1.x dist）、全量 `test:consumer`/`test:treeshake` 在首轮 Lead 复跑已通过（35/37 用例），修复轮未改相关路径。

## 三、Lead 复跑验证（.worktrees/e03，合并前）

日志：`gate-logs/e03-lead-verify.log`（首轮）、`gate-logs/e03-lead-verify2.log`（第一轮修复）、`gate-logs/e03-lead-verify3.log`（最终 `6b1d5ca`）

最终轮（`6b1d5ca`，2026-12-27 21:24–21:30 +08:00）：

| 检查 | 结果 |
|---|---|
| `pnpm lint` / `pnpm format:check` / `pnpm typecheck` | PASS（exit 0） |
| `FIT_PLAYGROUND_PORT=5136 pnpm test:perf` | PASS（6 文件 / 40 用例；8 场景中位数全部低于基线） |
| `FIT_PLAYGROUND_PORT=5136 pnpm test:perf:scenarios` ×3 连续 | PASS ×3（每次 1 文件 / 3 用例；sort-10000 归一化 min 229.5 / 216.1 / 228.1 vs 基线 252） |
| `pnpm test:coverage` | PASS（84 文件 / 1231 用例；99.18 / 95.43 / 99.32 / 99.84；公共工具 13/13 100%） |
| `pnpm test:package` | PASS（11 文件 / 93 用例） |
| 首轮已通过且修复轮未触及的检查 | `test:treeshake`（37）、`test:consumer`（35）、`docs:build`、`docs check:api`（0 差异）、`docs check:coverage`（35/35）、`tests/perf/baseline.json` sha256 一致、`resolveFlowSteps('perf')` 含两脚本 |

## 四、结论

ACCEPTED。合并提交 `f944582`；E03 状态 ACCEPTED。下一任务 E04（国际化体系）从 `f944582` 创建 worktree `.worktrees/e04` 分支 `fit2/e04-i18n`。
