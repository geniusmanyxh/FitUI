# ADR-013 — 下一阶段版本、任务、权限、工作区与端口契约

- 状态：Accepted（Lead，2027-01-01，N00 工程准备冻结）
- 前置：ADR-001～012；RC.1 验收通过（`docs/superpowers/reports/rc1-acceptance.md`，验收 tip `5305ef2`，已按负责人指示合并入 `dev-vite8` → `7e4424e`）
- 适用：FitUI 2.0 下一阶段（方案 `docs/superpowers/plans/fitui-2.0-next-stage-upgrade-plan.md`）全部里程碑 M0–M8

## 1. 背景

RC.1 已完成（本地候选 `@geniusmanyxh/fit-ui@2.0.0-rc.1` / `@geniusmanyxh/fit-ai@1.0.0-rc.1`）。下一阶段目标是本地正式候选 `@geniusmanyxh/fit-ui@2.0.0` / `@geniusmanyxh/fit-ai@1.0.0`，采用 Lead + 最多 3 名开发/评审智能体（A/B/C）协同。需在本 ADR 冻结版本路线、任务编号、权限、工作区与端口契约，供后续任务卡引用。

## 2. 决策

### 2.1 版本与里程碑

| 里程碑 | 阶段 | 产出 | 公开 API |
|---|---|---|---|
| M0 | 工程准备（本 ADR + N00） | 基准、任务卡、公共契约、工作区 | 冻结 |
| M1 | RC.2 质量提升（N01–N06） | 已知缺陷、体验、稳定性 | 冻结，产出 `2.0.0-rc.2` / `1.0.0-rc.2` |
| M2 | Design 2.1（V01–V07） | 视觉精修、密度、图标、主题 | 兼容新增 |
| M3 | Enterprise Core（B07–B12） | Tree/TreeSelect/Cascader/Layout/日期直录 | 兼容新增 |
| M4 | Enterprise Data（T01–T08） | 高级表格、表单、选择器 | 兼容新增 |
| M5 | AI Workspace（A10–A16） | 消息操作、真实流式协议、长会话 | 兼容新增 |
| M6 | Product Experience（NX-P01–P04、DX01/DX02） | 四条业务场景、文档官网 | 原则上冻结 |
| M7 | Compatibility（Q10–Q15） | 性能对照、消费矩阵、国际化、无障碍 | 审批后冻结 |
| M8 | Stable Candidate（S01–S03） | 最终 API 冻结、完整验收、本地正式候选 `2.0.0` / `1.0.0` | 最终冻结 |

- 所有版本均为**本地候选**：禁止推送远程、打正式 tag、npm 发布、线上部署（除非负责人逐项指示）。
- M2–M7 为工程里程碑，不强制对应 npm 发布；扩展统一经 Changesets 与「新增 API 审批清单」（`docs/superpowers/api/new-api-review.md`）登记后进入候选。
- 沿用现有 changesets 预发布状态（`.changeset/pre.json`，tag `rc`）；预发布计数行为以 RC.1 实测为准（冻结的 changesets 3.2.0 切 tag 不重置计数，处理先例见 ADR-011 §1 修订）。

### 2.2 任务编号与权限

| 角色 | 权限 |
|---|---|
| Lead | 唯一集成分支维护者：创建/合并分支、`--no-ff` 串行合并、端口重分配、公共配置、依赖与锁文件、冻结基线刷新、阶段验收。只有 Lead 可将任务标 ACCEPTED。 |
| 开发/评审智能体（A/B/C，≤3 并行） | 各持独立任务编号、分支与 worktree，仅在任务卡 `allowed_paths` 内修改；禁止自行合并、禁止触碰他人任务文件与验证证据、禁止 `git add .`。 |
| 依赖申请 | 新增依赖一律报 Lead（包名/版本/用途/替代方案），Lead 统一安装并提交锁文件。 |
| 公开 API 变更 | 兼容性新增按「新增 API 审批清单」流程：申请 → Lead 评估 → 冻结登记；冻结期（M0–M1）零差异。 |

Lead 专属文件：`AGENTS.md`、根 `package.json`、`pnpm-lock.yaml`、`pnpm-workspace.yaml`、根 tsconfig、`vitest.config.ts`、`playwright.config.ts`、`.github/`、`.husky/`、`.changeset/`、`packages/ui/package.json`、`packages/ai/package.json`、`docs/superpowers/api/`、`docs/superpowers/decisions/`、`docs/superpowers/tasks/TASKS.md`、性能与视觉基准、全局导出与生成文件。

### 2.3 工作区与分支规范

- 主工作区 `H:\MyCodeSpace\FitUI`（dev-vite8）只读对照，不在其中开发；N00 全部改动提交在集成分支 `fit2/n00-integration`（worktree `.worktrees/integration`）。
- 分支命名 `fit2/<任务号小写>-<英文名>`；worktree `.worktrees/<任务号小写>`；每个 worktree 根目录独立 `pnpm install --frozen-lockfile`，独立 node_modules/产物/缓存，禁止共享 node_modules。
- 任务分支基于 N00 验收后的集成 tip 创建；合并只由 Lead 在集成 worktree 串行 `merge --no-ff`。
- 任务交付报告 `docs/superpowers/reports/<ID>-report.md`（任务方提交）+ Lead 评审 `<ID>-review.md`；阶段验收报告按方案 16.3 命名（m0-baseline.md、m1-rc2-acceptance.md …）。
- 任务状态机：BACKLOG → READY → IN_PROGRESS → READY_FOR_REVIEW → 双轮评审 → ACCEPTED；阻塞记 BLOCKED 并按方案 15.4 上报。

### 2.4 端口分配（冻结表）

Playwright 组服务按整组分端口；每组 10 个端口，末位 9 号留给独立消费浏览器测试。端口经环境变量注入（见 2.5），**默认值维持仓库现行值**，会话开始前由 Lead 按组导出环境变量。

| 组 | FIT_PLAYGROUND_PORT（dev） | FIT_DOCS_PORT | FIT_TEST_PORT（Playground 测试） | FIT_GALLERY_TEST_PORT | FIT_ADMIN_TEST_PORT | FIT_AI_WORKSPACE_TEST_PORT | FIT_MIGRATION_TEST_PORT | FIT_DOCS_PREVIEW_PORT | FIT_AI_MOCK_PORT | 消费浏览器（末位 9） |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Lead | 5500 | 5501 | 5502 | 5503 | 5504 | 5505 | 5506 | 5507 | 5508 | 5509 |
| Agent A | 5510 | 5511 | 5512 | 5513 | 5514 | 5515 | 5516 | 5517 | 5518 | 5519 |
| Agent B | 5520 | 5521 | 5522 | 5523 | 5524 | 5525 | 5526 | 5527 | 5528 | 5529 |
| Agent C | 5530 | 5531 | 5532 | 5533 | 5534 | 5535 | 5536 | 5537 | 5538 | 5539 |

端口冲突由 Lead 重新分配并更新任务卡；禁止结束不属于本任务的进程。

### 2.5 端口环境变量与现行默认（冲突记录与裁决）

| 环境变量 | 现行默认 | 55xx 方案值 | 裁决 |
|---|---:|---:|---|
| `FIT_PLAYGROUND_PORT` | 5100（dev；benchmark 脚本 5125、verify/ci 缺省 5134） | 5500/5510/5520/5530 | 保留现行默认，派发时按组覆盖 |
| `FIT_DOCS_PORT` | 5105 | 5501/5511/5521/5531 | 同上 |
| `FIT_TEST_PORT` | 5303 | 5502/5512/5522/5532 | 同上 |
| `FIT_GALLERY_TEST_PORT` | 5310 | 5503/5513/5523/5533 | 同上 |
| `FIT_ADMIN_TEST_PORT` | 5148 | 5504/5514/5524/5534 | 同上 |
| `FIT_AI_WORKSPACE_TEST_PORT` | 5163 | 5505/5515/5525/5535 | 同上 |
| `FIT_MIGRATION_TEST_PORT` | 5153 | 5506/5516/5526/5536 | 同上 |
| `FIT_DOCS_PREVIEW_PORT` | 既有变量（`tests/e2e/docs/docs.spec.ts` 默认 5335）；历史 spec：d03 5356 / d04 5358 / d05 5359 / r01 与 q04 5379 | 5507/5517/5527/5537 | 扩展为统一变量：未设置时各 spec 保留各自历史默认，设置后统一覆盖 |
| `FIT_AI_MOCK_PORT` | （无，变量新增）默认 5508 | 5508/5518/5528/5538 | 新增变量与配置入口本次落地；完整消费接线 M5 A13 执行 |
| `FIT_CONSUMER_BROWSER_PORT` | 5385（`tests/consumer/browser.test.ts`） | 5509/5519/5529/5539 | 保留现行默认；注意 `scripts/verify-release.mjs`、`scripts/ci.mjs` 缺省 5386，属**既有不一致**，不改行为、记录于此，由后续性能/消费任务按需对齐 |

裁决：**配置层默认值全部维持仓库现行值**，55xx 方案表作为会话派发时的端口组分配标准，通过环境变量在会话启动前注入；不修改任何配置文件中的默认端口数字。此裁决即 ADR-013 对「现行默认与 55xx 冲突」的最终决断，后续如需切换默认值须新开 ADR。

## 3. 影响

- N01–N06 及后续任务卡均以本 ADR 为端口/分支/权限依据；任务卡 `port` 字段引用本表端口组。
- 现行文档（`AGENTS.md` §五）保留历史端口表作为制度沿革，新增本 ADR 的变量清单指引。

## 4. 验收口径

1. 本 ADR 冻结的端口表与环境变量清单被 N00 报告确认，且与 `internal/testing/src/playwright/config.ts`、各应用 `vite.config.ts`、`apps/docs/.vitepress/config.ts` 的现状一致。
2. `FIT_DOCS_PREVIEW_PORT`、`FIT_AI_MOCK_PORT` 变量在仓库内可检索到消费点或配置入口。
3. 后续任务卡（N01 起）的 port 字段与本表一致；Lead 派发时按组导出环境变量。
