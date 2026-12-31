# R08T 评审报告 — 测试稳定性：api-freeze CLI/临时副本用例显式超时

- 评审人：Lead（Captain FitUI）
- 评审日期：2026-12-31
- 被评审分支：`fit2/r08t-api-freeze-timeout`（tip `a262b77`，代码提交 `c8b6fe1`，基准 `707c7ea`）
- 合并提交：`d7460f4`（`--no-ff` 合并入 `fit2/rc-integration`）
- 结论：**ACCEPTED**

## 一、需求符合性评审

| 任务卡 R08T 要求 | 判定 | 证据 |
| --- | --- | --- |
| 仅改 `tests/unit/scripts/api-freeze.test.ts`，为 CLI/临时副本用例设显式超时（建议 30s），断言/输入/期望零改动 | ✅ | 新增 `SNAPSHOT_CLI_TIMEOUT = 30_000`，用 Vitest 4 选项语法 `it(name, { timeout: SNAPSHOT_CLI_TIMEOUT }, fn)` 为 6 个全量快照/CLI/临时副本用例设置超时（describe 1 首例「当前源码生成的快照与已提交基线完全一致」、`仓库当前源码通过 CLI 退出 0；--help 正常`、`临时副本修改默认值`、`临时副本修改 prop 类型 / 新增 prop / 删除 event`、`临时副本 --write 重建基线后对比通过`、`基线缺失时 CLI 非零退出`）；diff 仅为 timeout 选项与相应缩进，断言/输入/期望零改动；其余 10 个纯内存用例（8–33ms）保持默认 5s |
| 不改 `vitest.config.ts` 全局默认超时、不改 `scripts/check-api-freeze.mjs`、不删/跳过/弱化断言 | ✅ | 合并 diff 11 文件：`tests/unit/scripts/api-freeze.test.ts` + `R08T-report.md` + 9 个 `gate-logs/r08t-*.log`；`vitest.config.ts`、`scripts/**`、`packages/**`、`apps/**`、锁文件、基线零改动 |
| 识别并列出全部 CLI/临时副本用例；验证超时生效 | ✅ | 报告逐项核对 16 个 `it`（`runCli` 仅用例 12/13/16，临时副本写入 13/14/15/16，`buildFreezeSnapshot` 用例 1 与 13/14/15，`main` 13/15）；超时生效实证：`--testTimeout=500` 下 6 个用例仍通过（耗时 760–2,754ms，`gate-logs/r08t-timeout-proof.log`） |
| 验证：定向 16 passed、`test:unit` 155/2189、`test:coverage` 98.37/94.25/98.98/99.57 + 公共工具 13/13、lint/format/typecheck/check:api-freeze | ✅ | 线程日志 `gate-logs/r08t-*.log` 全部 exit 0；Lead 复跑见 §二 |
| 12 节 `R08T-report.md`；两轮自评审；仅允许路径 | ✅ | 报告 157 行 12 节（含问题复现两次 flake 日志路径、根因、剩余风险）；两轮自审发现与修复在报告 §九 |

## 二、Lead 在集成分支 tip `d7460f4` 复跑证据

日志：`gate-logs/r08t-lead-verify.log`（`FIT_CONSUMER_CACHE_DIR=.../fitui-lead-cache-r08t`）。

| 步骤 | 结果 | 退出码 |
| --- | --- | ---: |
| `pnpm lint` / `format:check` / `typecheck` | 通过 | 0 |
| `pnpm check:api-freeze` | 基线一致，差异 0 条 | 0 |
| `pnpm test:unit` | 155 files / 2189 tests passed | 0 |
| `pnpm test:coverage` | 155 files / 2189 tests passed；All files 98.37 / 94.25 / 98.98 / 99.57；公共工具 13/13 PASS（R07F 复跑两次均因该用例 5s 超时失败，本次一次通过） | 0 |

## 三、Captain 决策（对 R08T 线程提出事项的裁决）

1. **接受 describe 1 首个用例一并设 30s**：该用例虽不 spawn CLI/不写临时副本，但进程内做全量 `buildFreezeSnapshot(v2Root)`，冷启动实测 4,989ms（距默认 5s 仅 11ms），与 CLI/临时副本用例属同类负载敏感风险；超时放宽不改变任何断言，一并纳入更稳。
2. **接受报告 §十 剩余风险**：同文件外慢用例默认 5s、`beforeAll` hook 默认 10s 超时、30s 上限、快照脚本成本未优化——本任务仅消除已观测到的 flake；若未来再遇超时再评估快照缓存/脚本优化（非 RC.1 范围）。

## 四、遗留与后续

1. R08（升级指南/FAQ/版本变更说明/已知限制）可开始；R09 验收时 `test:unit`/`test:coverage` 不再受该 flake 影响。
2. 任务 worktree `.worktrees/r08t` 与分支 `fit2/r08t-api-freeze-timeout` 在合并后清理；FITU-39 归档。

## 五、结论

**ACCEPTED** — R08T 改动最小且对症（6 个用例显式 30s 超时，断言零改动），超时生效有实证，合并 tip `d7460f4` Lead 复跑 lint/format/typecheck/check:api-freeze/test:unit 155/2189/test:coverage 155/2189（98.37/94.25/98.98/99.57、公共工具 13/13）全绿，合并入 `fit2/rc-integration`。
