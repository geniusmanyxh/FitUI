# ADR-011 — RC.1 发布候选契约（真实场景验收）

- 状态：Accepted（Lead，2026-12-30，RC.1 启动）
- 前置：ADR-001～010；Beta.2 阶段验收 `docs/superpowers/reports/beta2-acceptance.md`（`fit2/c00-integration` tip `50c5919`，已 `--no-ff` 合并入 `dev-vite8` → `cbd07f3` 并推送）
- 适用：R02–R09（RC.1）；方案 `docs/superpowers/plans/fitui-2.0-upgrade-plan.md` 第八章 §8.1

## 1. 背景与范围

负责人 2026-12-30 指示：合并 `fit2/c00-integration` 至 `dev-vite8` 并推送（不合并 master）、清理不需要的 worktree 与本地分支，然后「启动 RC 阶段或本地候选版本」。Beta.2 验收后 `dev-vite8` = `cbd07f3`；全部 Beta.1/Beta.2 任务 worktree 与已合并 `fit2/*` 本地分支已清理。

RC.1 按方案 §8.1 八项清单执行，映射为 R02–R09（§2）：

| 方案 §8.1 清单 | 任务 |
| --- | --- |
| 冻结公开组件名称、属性、事件、插槽及类型；对 Core 和 AI 生成公开 API 清单，建立变更对比检查 | R02 |
| 审计所有公开包声明和 exports | R03 |
| 重新核对原有 43 个公开导出的迁移结果及 332 条旧测试对应关系 | R04 |
| 提供一个可运行的 1.x → 2.0 迁移参考项目 | R05 |
| 完成订单管理和 AI 工作台完整流程验收 | C15（订单管理，Beta.2 已验收，RC 阶段复验）+ R06（AI 工作台） |
| 输出真实验证过的工具链和浏览器兼容矩阵 | R07 |
| 提供升级指南、常见问题、版本变更说明及已知限制 | R08 |
| 本地候选版本与 RC.1 验收 | R09（Lead） |

- **修订（2026-12-30，负责人指示）**：负责人指出 AI 工作台参考应用验收依赖 Beta.3（方案第七章），指示先执行 Beta.3。Beta.3 改按 `ADR-012-beta3-ai-suite-contract.md` 执行（任务 A04–A09，集成分支 `fit2/beta3-integration`）；RC.1 暂停推进：R02（已派发）照常完成并合并入 `fit2/rc-integration`，其冻结基线待 Beta.3 合并后由 Lead 刷新纳入新增 AI 组件；R03–R05、R07–R09 待 Beta.3 验收后继续；原 R06 AI 工作台参考应用移交 Beta.3 A09（`tasks/A09.md`）执行，RC.1 在 R09 验收时复验。以下原「Beta.3 未执行」假设已失效，保留作追溯。
- **修订（2027-01-01，R09 执行记录）**：冻结的 `@changesets/cli@3.2.0` 在 `pre exit` → `pre enter rc` 后不重置预发布计数（`getPreVersion` 取当前版本 prerelease 第二段 + 1，上游 changesets#2324 行为），直接从 `2.0.0-alpha.2` / `1.0.0-alpha.2` 运行 `changeset version` 会产出 `2.0.0-rc.3` / `1.0.0-rc.3`。为落盘方案与本 ADR 目标 `2.0.0-rc.1` / `1.0.0-rc.1`，Lead 在 `changeset version` 前将两个 `package.json` 版本临时置为 `2.0.0-rc.0` / `1.0.0-rc.0`（不提交），再由 `changeset version` 产出 `2.0.0-rc.1` / `1.0.0-rc.1`（变更集移入 `.changeset/pre/rc-1-release.md`，`pre.json` 为 `{ mode: "pre", tag: "rc" }`，后续变更集将产出 `rc.2`）。版本变更后 Lead 执行 `pnpm check:api-freeze --write` 刷新冻结基线（仅两包 `version` 记录字段变化，公开 API 差异 0 条）。
- 43 个公开导出与 332 条旧测试对应关系来自 Q01/R01（`reports/Q01-migration-matrix.md`、`reports/R01-breaking-changes.md`、`apps/docs/guide/migration.md`）；R04 重新核对并补齐 Beta.1/Beta.2 新增组件与变化。
- 交付停留本地 `fit2/rc-integration`；不合并 `dev-vite8`、不推送、不发布 npm、不打正式 tag、不部署（除非负责人另行指示）。
- 版本目标（R09 本地候选）：`@geniusmanyxh/fit-ui@2.0.0-rc.1`、`@geniusmanyxh/fit-ai@1.0.0-rc.1`；正式版目标 `2.0.0` / `1.0.0` 待 Stable 阶段。

## 2. 任务与端口分配

| 任务 | 内容 | 优先级 | 分支 | Worktree | dev | test | gallery_test | docs preview |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| R02 | 公开 API 冻结清单与变更对比检查 | P0 | fit2/r02-api-freeze | .worktrees/r02 | 5150 | 5430 | 5440 | 5391 |
| R03 | 公开包声明与 exports 审计 | P0 | fit2/r03-package-audit | .worktrees/r03 | 5151 | 5431 | 5441 | 5392 |
| R04 | 旧公开导出（43）与旧测试（332）迁移核对 | P1 | fit2/r04-migration-audit | .worktrees/r04 | 5152 | 5432 | 5442 | 5393 |
| R05 | 1.x → 2.0 迁移参考项目 `apps/migration-example/` | P0 | fit2/r05-migration-example | .worktrees/r05 | 5153 | 5433 | 5443 | 5394 |
| R06 | AI 工作台参考应用 `apps/ai-workspace-example/` | P0 | fit2/r06-ai-workspace-example | .worktrees/r06 | 5154 | 5434 | 5444 | 5395 |
| R07 | 工具链与浏览器兼容矩阵 | P1 | fit2/r07-compat-matrix | .worktrees/r07 | 5155 | 5435 | 5445 | 5396 |
| R08 | 升级指南、FAQ、版本变更说明与已知限制 | P1 | fit2/r08-release-docs | .worktrees/r08 | 5156 | 5436 | 5446 | 5397 |
| R09 | 本地候选版本 2.0.0-rc.1 / 1.0.0-rc.1 与 RC.1 验收 | P0 | fit2/rc-integration（Lead） | .worktrees/integration | 5157 | 5437 | 5447 | 5398 |

- 集成分支 `fit2/rc-integration`（从 `dev-vite8` @ `cbd07f3` 创建），worktree `.worktrees/integration`。
- 串行顺序：R02 → R03 → R04 → R05 → R06 → R07 → R08 → R09（设备 worker 单线程；R02/R03 均触及脚本与门禁接线，R05/R06 各自新增参考应用，R07 依赖 R05/R06 产物做浏览器矩阵）。R09 由 Lead 在集成分支完成。
- 每任务从已验收的 `fit2/rc-integration` tip 创建独立分支/worktree；Lead 串行 `--no-ff` 合并。任务完成后 Lead 归档其 worktree 与分支（保留集成分支）。
- 预览端口：主工作区 `F:\CodeSpace\FitUI` 的 docs `127.0.0.1:5385` 与 playground `localhost:5100` 为 Lead 预览服务，任务不得占用/干扰；任务内浏览器门禁不得与同 worktree 的预览 dev server 并发（Vite command-lock）。

## 3. 冻结约束（沿用 ADR-001/007/008/009/010）

- 冻结工具链不升级（Node 24 / pnpm 10.27.0 / vue 3.6.0-rc.20 / @vitejs/plugin-vue 6.1.2 / vite 8.4.5 / vitest 4.1.12 / typescript 5.9.3 / vue-tsc 3.4.4 / vitepress 2.0.0-alpha.21 / playwright 1.66.1 / axe-core 4.14.1 / @changesets/cli 3.2.0）。
- 不新增 npm 依赖、不改 `pnpm-lock.yaml` / `pnpm-workspace.yaml` catalog（例外：新增 workspace 应用 `apps/migration-example`、`apps/ai-workspace-example` 会在 `pnpm-lock.yaml` 增加对应 importer 段，与 C15 先例一致；不得引入 catalog 之外的新包）。R05/R06 只用现有 catalog 包（vue、vite、@vitejs/plugin-vue、typescript、vue-tsc）与 `@geniusmanyxh/fit-ui` / `@geniusmanyxh/fit-ai`（tarball 独立消费夹具）；不引入路由/状态库/UI 框架。
- R07 允许执行 `pnpm exec playwright install firefox webkit` 下载浏览器二进制（不改依赖与锁文件）；若网络不可用或无法运行，如实记录并说明 CI workflow 覆盖，不得伪造结果。
- Vapor 强制规范（`<script setup lang="ts" vapor>`、`createVaporApp()`、禁 VDOM 互操作等）、TDD 红→绿、两轮评审、报告 12 节、`READY_FOR_REVIEW`/`BLOCKED` 沿用。
- 禁止：删除/跳过测试、降低覆盖率（Statements/Lines/Functions ≥95%、Branches ≥90% + 公共工具 Lines ≥95%）、扩大覆盖率排除范围、无依据更新视觉/性能基准、修改 `tests/perf/*` 基线或门槛、推送远程、npm 发布、正式 tag、部署、合并。
- **公共 API 冻结**：R02 落盘冻结清单后，RC.1 期间不得新增/改名/删除公开组件名称、props、events、slots、exposes、公开导出类型（缺陷修复不得改变契约）；如发现必须变更，停止并报 Lead 决策（更新冻结清单需 ADR 修订）。
- 根 `package.json`、`scripts/verify.mjs`、`scripts/verify-release.mjs`、`scripts/ci.mjs` 及对应计数断言测试（`tests/unit/ci/ci-workflows.test.ts`、`ci-flows.test.ts`、`tests/consumer/fixture.test.ts`）的脚本/门禁接线：Lead 在任务卡 `allowed_paths` 中逐任务授权，任务报告给出精确接线位置，Lead 合并前复核；接线只允许新增步骤与同步计数，不得删除既有步骤。
- 新增示例/应用/视觉基准：仅允许新增应用自身的基准文件；既有 `playground-{light,dark}.png` 等基准不得无依据改动（R08 若新增文档页面需检查 docs 视觉基准影响并记录证据）。
- `docs/**` 与 `gate-logs/**` 在 oxfmt ignore；`gate-logs/*.log` 仅允许 `git add -f` 归档本任务证据。

## 4. 各任务契约要点

### R02 公开 API 冻结清单与变更对比检查

- 产出冻结清单文件 `docs/superpowers/api/public-api-freeze.json`（UTF-8、LF、稳定排序、无时间戳），覆盖：Core 41 个组件与 AI 6 个组件的公开名称、子路径、props（名称/类型/必填/默认值）、events（名称/载荷类型）、slots（名称/props）、exposes（名称/签名）、公开导出类型（来自 `packages/ui/src/index.ts`、`packages/ai/src/index.ts` 与各 `types.ts`）、包级导出（`.`、`./full`、`./resolver`、`./vite`、`./style`、`./theme`、`./<component>`、`./<component>/style.css`）。
- 新增检查脚本（建议 `scripts/check-api-freeze.mjs` + 根脚本 `check:api-freeze`，复用 `apps/docs/scripts/check-api.mjs` 的解析思路或 `packages/*/src/generated/manifest.json`；纯函数导出供单测），对比当前源码与冻结清单：新增/删除/改名/类型变化/必填或默认值变化均失败并输出差异清单；`--write`（或等价）仅在 Lead 明确要求时用于重建基线（测试不得依赖写模式）。
- 接入 `verify`（15→16 步）、`verify:release`（20→21 步）、`scripts/ci.mjs` integration 流程，并同步计数断言测试；新增脚本单测（差异检测正反例）。
- 报告列出冻结清单摘要（组件数、各组件 props/events/slots/exposes 计数、类型清单）与检查结果。

### R03 公开包声明与 exports 审计

- 审计 `packages/ui/package.json` 与 `packages/ai/package.json`：`name`/`version`/`type`/`files`/`sideEffects`/`exports`/`publishConfig.exports`/`peerDependencies`/`devDependencies`；每个子路径（含 `./<component>`、`./<component>/style.css`、`./style`、`./theme`、`./full`、`./resolver`、`./vite`、`./package.json`）在 `pnpm pack` 的 tarball 中真实存在，且与 `packages/*/src/generated/manifest.json` 组件列表一一对应、无缺失/多余子路径。
- Tarball 审计：`package.json` 无 `workspace:` 协议、无 `@fit-internal/*` 依赖或 dist 引用、无私有运行时依赖（`dependencies` 应为空或仅公开包）、无源码/测试/示例残留、无绝对路径 sourcemap、`style.css` 导出文件齐全；`pnpm pack --dry-run` 文件清单核对。
- 产出审计测试（建议 `tests/package/package-audit.test.ts` 或 `tests/package/exports-audit.test.ts`，纳入 `test:package`）与审计报告章节（包声明审计表、exports 对照表、tarball 文件统计、发现与修复）。若发现声明缺陷，在任务范围内修复 `packages/ui/package.json` / `packages/ai/package.json`（不改依赖、不改版本号、不改 lockfile）；如必须改依赖或版本，报 Lead。

### R04 旧公开导出（43）与旧测试（332）迁移核对

- 以 `reports/Q01-migration-matrix.md`、`reports/Q01-report.md`、`reports/R01-breaking-changes.md`、`apps/docs/guide/migration.md` 为输入，对照当前 `packages/ui/src/index.ts`、`packages/ai/src/index.ts`、`packages/*/src/generated/manifest.json` 与测试树，重新核对 43 个 1.x 公开导出的迁移结果（保留/改名/替换/移除 + 2.0 对应导出/组件 + 迁移指引）与 332 条旧测试的对应关系（2.0 覆盖测试文件/用例数/缺口），补齐 Beta.1/Beta.2 新增组件（B01–B06、C12–C16 增强）带来的变化。
- 产出 `docs/superpowers/reports/RC-migration-audit.md`（核对表 + 差异 + 结论），同步更新 `reports/Q01-migration-matrix.md`（追加 RC.1 核对状态列或修订说明）与 `apps/docs/guide/migration.md` 中不准确条目；若发现覆盖缺口，写清单并评估是否属 RC.1 阻塞（不得新增公开 API，必要时补测试）。
- 可加一个轻量一致性测试（如 `tests/unit/docs-api-check` 或 `tests/unit/scripts` 下）断言 43 导出映射表与当前包导出无矛盾。

### R05 1.x → 2.0 迁移参考项目

- 新增 `apps/migration-example/`（workspace 包 `@fit-apps/migration-example`）：Vite + Vapor（`createVaporApp()`）应用，用现有 catalog 依赖（`vue`、`vite`、`@vitejs/plugin-vue`、`typescript`、`vue-tsc`、`@geniusmanyxh/fit-ui` workspace 或 tarball 消费），演示一个典型 1.x 业务页面迁移到 2.0：至少覆盖根入口/按需子路径导入与样式契约（根入口纯 JS + 子路径 + Vapor 自动导入插件按需样式；根入口 + `/style` 全量样式；`/theme` 仅 tokens）、Table（浅层响应式约束）、Form/Select/Dialog/Drawer 等核心组件与 `FitConfigProvider` 主题切换；应用内提供「1.x 写法 / 2.0 写法」对照说明区（静态代码块即可，不必运行 1.x）。
- 接入：根脚本 `migration-example:dev` / `migration-example:build`、`scripts/verify.mjs`（16→17 步）、`scripts/verify-release.mjs`（21→22 步）、`scripts/ci.mjs` integration 流程、`test:consumer:types` 新增 `tests/consumer/migration-example.test.ts`（仓库外消费夹具 + 真实 tarball 安装 + build + 类型检查）、Playwright dev webServer（`FIT_MIGRATION_PORT` 默认 5153）；单测（应用逻辑/数据模块）；e2e（Chromium 四视口 + 明暗主题）；视觉基准（仅新增本应用基准）；a11y（本应用页面）。
- 文档：`apps/docs/guide/migration.md` 链接到参考应用说明（或新增 docs 页面 `apps/docs/guide/migration-example.md`，需同步 docs 导航/搜索分区约束与 `check:api`/`check:coverage`）；报告给出 1.x→2.0 迁移步骤摘要。

### R06 AI 工作台参考应用

- 新增 `apps/ai-workspace-example/`（workspace 包 `@fit-apps/ai-workspace-example`）：Vite + Vapor 应用，只用现有 6 个 AI 组件（FitAiChat/FitAiBubbleList/FitAiBubble/FitAiSender/FitAiPrompts/FitAiMarkdown）+ 核心组件；本地模拟流式（无真实网络/密钥），完整流程：多会话（新建/切换/删除或清空）、发送消息（Enter/按钮）、快捷提示词（FitAiPrompts）、模拟流式回答、停止生成并保留已生成内容、失败态与重试/重新生成、Markdown/代码块渲染、历史消息上翻阅读、会话切换后旧请求不更新当前会话（乱序/迟到响应丢弃）、输入区禁用/加载态、明暗主题与四视口（1440/1280/768/390）适配。
- 接入：根脚本 `ai-workspace-example:dev` / `ai-workspace-example:build`、`scripts/verify.mjs`（17→18 步）、`scripts/verify-release.mjs`（22→23 步）、`scripts/ci.mjs` integration 流程、`test:consumer:types` 新增 `tests/consumer/ai-workspace-example.test.ts`（tarball 独立消费 + build + 类型检查）、Playwright dev webServer（`FIT_AI_WORKSPACE_PORT` 默认 5154）；单测（流式状态机/会话管理纯逻辑）；e2e（Chromium 四视口 + 明暗主题，覆盖上述流程）；视觉基准（仅新增本应用基准）；a11y（本应用页面）。
- 文档：新增 `apps/docs/ai/workspace-example.md` 或在 `apps/docs/guide/reference-app.md` 追加 AI 工作台章节（注意 docs 搜索分区约束：AI 专属词不得出现在 core 文档）；`check:api`/`check:coverage` 通过。

### R07 工具链与浏览器兼容矩阵

- 真实验证并输出 `docs/superpowers/reports/RC-compatibility-matrix.md`（+ 报告）：工具链实际版本（`node -v`、`pnpm -v`、各冻结包解析版本）、Chromium 全量/关键 e2e、尝试 `pnpm exec playwright install firefox webkit` 后运行 Firefox/WebKit 项目（`pnpm test:e2e` 全 12 项目或按 `scripts/ci-playwright.mjs` 矩阵），记录每个引擎/项目/视口/参考应用（playground、admin-example、migration-example、ai-workspace-example、docs）的通过/失败/跳过数与失败原因；Firefox/WebKit 不可安装或不可运行时如实标注「未在本机验证，由 CI workflow（.github/workflows）覆盖」并引用 workflow 配置证据。
- 同步 `docs/superpowers/reports/RC-toolchain-matrix.md`（或合并到兼容矩阵一节）；不得修改测试/配置来让矩阵「变绿」；若发现真实兼容性缺陷，报 Lead 决定是否开修复任务（R07 本身不改产品代码，只做验证与文档；允许修复测试基础设施中明确的跨浏览器选择器问题并在报告说明，但不得弱化断言）。

### R08 升级指南、FAQ、版本变更说明与已知限制

- `apps/docs/guide/migration.md`：升级为完整 1.x → 2.0 升级指南（前置条件、包与入口变化、样式契约、组件逐一迁移表、Vapor 注意事项、常见陷阱、参考应用链接）。
- 新增 `apps/docs/guide/faq.md`（常见问题）与 `apps/docs/guide/known-limitations.md`（已知限制：Beta.3 AI 组件未交付、B07–B10 树/级联/布局组件 BACKLOG、Vue 3.6 RC 运行时、浏览器兼容范围引用 R07 矩阵、Table 浅层响应式、性能基准环境依赖等），并在 docs 导航/侧边栏注册；注意 docs 搜索分区约束与 `check:api`/`check:coverage`/`docs:build` 通过。
- `apps/docs/changelog/index.md` 增加 `2.0.0-rc.1` / `1.0.0-rc.1` 变更说明条目（Beta.1/Beta.2 新增组件与能力、修复、破坏性变更摘要、迁移指引链接）；版本号字段本身由 R09 changesets 落盘，R08 先写 changelog 文档条目（R09 核对一致）。
- 文档 e2e/视觉/a11y：docs 相关 spec（d03/d04/docs 四视口）回归通过；新增页面若影响视觉基准，仅允许新增对应基准并记录像素 diff 证据。

### R09 本地候选版本（Lead）

- changesets pre 模式：`pre exit` → `pre enter rc`；新增 changeset 描述 Beta.1/Beta.2/RC.1 变更；`changeset version` → `@geniusmanyxh/fit-ui@2.0.0-rc.1`、`@geniusmanyxh/fit-ai@1.0.0-rc.1`；核对 changelog 与 R08 条目一致。
- 运行 `pnpm verify:release`（本机可行步骤全绿；Firefox/WebKit 步骤按 R07 结论记录）与本地 `pnpm pack` 候选 tarball（不入库）；写 `docs/superpowers/reports/rc1-acceptance.md`（§8.1 清单逐项结论、门禁证据、已知限制、后续 Stable 建议）。
- 不推送、不发布、不打 tag。

## 5. RC.1 完成定义

- R02–R08 全部 ACCEPTED 并合并入 `fit2/rc-integration`；R09 完成本地候选版本与 `rc1-acceptance.md`。
- 方案 §8.1 八项清单逐项有可核验证据（冻结清单 + 检查脚本、包审计测试与报告、迁移核对报告、迁移参考应用、AI 工作台应用、兼容矩阵、升级文档、候选版本验收）。
- 所有阶段门禁在集成分支 tip 复跑通过（本机可行的非浏览器步骤 + Chromium e2e/visual/a11y + 定向；全量 Firefox/WebKit 依 R07 结论记录）。
- 交付停留本地 `fit2/rc-integration`；合并 `dev-vite8`、推送、发布、tag、部署均待负责人指示。
