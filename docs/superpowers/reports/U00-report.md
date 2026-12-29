# U00 报告 — 建立升级基线及任务管理

## 1. 任务信息

- 任务编号：U00
- 分支：`fit2/u00-integration`
- 工作树：`.worktrees/integration`
- 基准 SHA：`625a4a4`（`dev-vite8`，方案基准提交）
- 最终 SHA：`9f57093`（基线文档提交；本报告紧随其后提交）
- 角色：Lead（基线 + 任务管理）

## 2. 原始问题及复现步骤

- 历史任务清单 `docs/superpowers/tasks/TASKS.md` 状态陈旧：C05/C06/C08 仍为 `READY`，
  C07/C09/C10/C11/D03/Q01/A01/A02/D04/A03/D05/Q02/Q03/Q04/R01 仍为 `BACKLOG`，
  与 I06 验收通过（`docs/superpowers/reports/I06-final-acceptance.md`、`fdc3f30` 合并入
  `dev-vite8`）的事实不符。
- 缺少 Alpha.2 独立集成分支、任务卡与契约 ADR。

## 3. 根因分析

- I06 收官时未回写 `TASKS.md` 历史行状态；Alpha.2 为新阶段，需要独立基线、契约与任务卡。

## 4. 实际修改范围

- `docs/superpowers/decisions/ADR-007-alpha2-upgrade-contracts.md`（新增：样式契约、声明交付、
  Table 数据更新约定、示例公开源码契约、Alpha.2 阶段验收标准）
- `docs/superpowers/plans/fitui-2.0-upgrade-plan.md`（负责人方案原文归档）
- `docs/superpowers/tasks/U00.md`–`U05.md`（新增任务卡：基准 SHA、allowed_paths、命令、端口、依赖）
- `docs/superpowers/tasks/TASKS.md`（历史状态按 I06 证据纠正 + Alpha.2 任务表）
- `docs/superpowers/PROGRESS.md`、`docs/superpowers/HANDOFF.md`（当前阶段/交接更新）
- `gate-logs/u00-baseline.log`（基线证据，`git add -f`）

## 5. 对公开 API 和兼容性的影响

- 无源码/公开 API 变更。

## 6. 测试命令、执行结果和退出码

在 `.worktrees/integration` 串行执行（日志 `gate-logs/u00-baseline.log`）：

| 命令 | 退出码 | 结果 |
|---|---:|---|
| `pnpm install --frozen-lockfile` | 0 | 安装成功 |
| `pnpm lint` | 0 | 0 警告 0 错误 |
| `pnpm format:check` | 0 | 全部合规 |
| `pnpm typecheck` | 0 | 0 错误 |
| `pnpm test:coverage` | 0 | 70 文件 / 995 测试通过；Statements 93.01%、Branches 85.66%、Functions 96.64%、Lines 93.41% |
| `pnpm build` | 0 | Core + AI 构建成功，构建后 `git status` 无源码/生成产物变更（幂等） |
| `pnpm test:package` | 0 | 5 文件 / 48 测试通过 |
| `pnpm test:treeshake` | 0 | 4 文件 / 29 测试通过 |

环境：Node v24.11.1、pnpm 10.27.0、Windows（Git Bash）、2026-12-27 03:50–03:52 +08:00。

## 7. 浏览器验证及必要截图

- 本任务未涉及 UI 变更，未执行浏览器验证（未执行）。

## 8. 性能及体积变化

- 无。

## 9. 两轮评审发现和修复结果

- 需求符合性：对照方案 U00 执行步骤逐项核对（任务卡勾选）；基线命令全部执行并记录退出码；
  ADR-007、U00–U05 任务卡、方案归档、PROGRESS/HANDOFF、TASKS 状态纠正均落盘。
- 工程质量：`pnpm format:check` 通过（`docs/**` 在 oxfmt ignore 范围）；任务卡字段
  （基准 SHA、allowed_paths、测试命令、端口、依赖）逐项核对；基线日志归档为只读证据。

## 10. 遗留问题与风险

- 无阻塞。后续任务端口分配见各任务卡（U00 5128/5380/5390；U01 5129/5381/5391；
  U02 5130/5382/5392；U03 5131/5383/5393 + docs preview 5356；U04 5132/5384/5394；
  U05 5133/5385/5395）。
- 沿用陷阱：`test:package` 与 `test:treeshake` 禁止并行；worktree 用绝对路径创建；
  `pnpm install` 默认 frozen-lockfile。

## 11. 提交记录

- `9f57093` docs(superpowers): 建立 Alpha.2 升级基线、ADR-007 与 U00–U05 任务卡
- 本报告提交（紧随其后）

## 12. 状态

READY_FOR_REVIEW
