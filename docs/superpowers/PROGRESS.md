# PROGRESS — FitUI 2.0 开发进度（Lead 维护）

## 当前阶段（M1 RC.2 质量提升，2027-01-01 完成验收；本地候选 2.0.0-rc.2 / 1.0.0-rc.1）

- N01–N05 全部 ACCEPTED 并串行 `--no-ff` 合并入 `fit2/n00-integration`（N01 `d089da5`、N03 `8e7541e`、N02 `d680d07`、N04 `1074590`、N05 `eb0398b`）；每任务双轮评审记录见 `docs/superpowers/reports/N0x-review.md`。
- N06 集成验收通过（Lead 亲执，12 项门禁全绿，`reports/N06-review.md`）：单测 158/2229、覆盖率 98.37/94.26/98.94/99.57（公共工具 100%）、消费 107+37+38、视觉 169（零基准改动）、无障碍 **521/0 失败**（RC.1 的 2 项环境失败归零）、三引擎×四视口 E2E **4788 例 0 失败**（chromium 段 1596 + firefox/webkit 段 3120，分段执行）。
- 集成期缺陷修复（Lead）：`MediaQueryListener` 未声明类型（N03 引入，消费门禁捕获）+ 根 tsconfig 补齐 ai-workspace/migration 应用覆盖（`670c8c0`、`5dfd615`）；应用测试文件 6 处历史类型债记账后补。
- Changesets：`.changeset/pre/rc-2-release.md` → `changeset version` → `@geniusmanyxh/fit-ui` **2.0.0-rc.2**；`@geniusmanyxh/fit-ai` 无源码变更保持 1.0.0-rc.1（差异证据见 N06-review §版本说明，M8 冻结时对齐）。候选 tarball 与 SHA256 见 `reports/m1-rc2-acceptance.md`。
- 遗留移交：应用测试类型债 6 处；真机软键盘待验证（N02/N03）；N04 两个观察项归 V05；N02 `:deep()` 类名依赖归 V 阶段。
- 下一阶段：M2 设计系统精修（V01 设计样板先行，Lead 评审冻结规范后铺开 V02–V07）；A10 可与 M2 并行。

## 前一阶段（M0 工程准备，2027-01-01 验收通过）

- 方案归档 `docs/superpowers/plans/fitui-2.0-next-stage-upgrade-plan.md`；集成分支 `fit2/n00-integration`（worktree `.worktrees/integration`；基准 `dev-vite8` @ `53fe7db`）。
- 契约 ADR-013～018 冻结（`docs/superpowers/decisions/`）；端口环境变量接线完成（`FIT_DOCS_PREVIEW_PORT` 统一覆盖、`FIT_AI_MOCK_PORT` 新增默认 5508）；新增 API 审批清单 `docs/superpowers/api/new-api-review.md`；N00/N01–N06/M2–M8 登记见 `docs/superpowers/tasks/TASKS.md`。
- N00 门禁复跑全绿（lint/format:check/typecheck/check:api-freeze/unit 155 文件 2189 用例）；基线核对 41 基础组件组 / 14 AI 组件组 / 174 公开示例一致。详见 `docs/superpowers/reports/N00-report.md`。

## 当前阶段（RC.1 发布候选，2026-12-30 起；2027-01-01 验收通过，本地候选 2.0.0-rc.1 / 1.0.0-rc.1）

**RC.1 启动**：Beta.2 验收通过后，负责人指示合并 `fit2/c00-integration` 至 `dev-vite8` 并推送（不合并 master）、清理不需要的 worktree 与本地分支，然后启动 RC 阶段或本地候选版本。

- 已完成：`fit2/c00-integration`（50c5919）`--no-ff` 合并入 `dev-vite8` → `cbd07f3` 并推送（`625a4a4..cbd07f3`）；22 个任务 worktree 与 25 个已合并 `fit2/*` 本地分支已清理（保留 `dev-vite8`、`master`、`dev-fit-ui`、`dev_26416`）；主工作区 `F:\CodeSpace\FitUI` 的 docs 预览 5385 与 playground 5100 已重启（dev-vite8 @ cbd07f3）。
- RC.1 集成分支 `fit2/rc-integration`（从 `dev-vite8` @ `cbd07f3` 创建），worktree `.worktrees/integration`。契约 `docs/superpowers/decisions/ADR-011-rc1-release-candidate-contract.md`；任务卡 `tasks/R02.md`–`R09.md`（方案 §8.1 八项清单映射）。
- **Beta.3 先行并已验收（2026-12-31）**：负责人 2026-12-30 指出 AI 工作台参考应用验收依赖 Beta.3（方案第七章），指示先执行 Beta.3（集成分支 `fit2/beta3-integration`，契约 ADR-012，任务 A04–A09）。Beta.3 阶段验收通过：`docs/superpowers/reports/beta3-acceptance.md`，验收 tip `24d5464`（代码验证状态 `64243f8`）；A04–A09 全部 ACCEPTED（A04 `fba1685`、A05 `0a349cb`、A06 `8b601c8`、A07 `d4e070c`、A08 `3c76cc3`、A09 `64243f8`）；AI 组件 6→14、公开示例 148→174、视觉套件 166 passed；最终复跑 unit 147/2103、coverage 98.37/94.25/98.98/99.57、package 93、treeshake 37、consumer 11+14+4+8、check:api 41/0/0、check:coverage 35/35、e2e 116、visual 166、a11y 7、perf 40、scenarios 3（controlMedian 2.2–2.4ms）。
- R02 ACCEPTED（合并 `9d9010a`，评审 `reports/R02-review.md`）：公开 API 冻结工具 `scripts/check-api-freeze.mjs` + `docs/superpowers/api/public-api-freeze.json` + `check:api-freeze` 门禁；Beta.3 已 `--no-ff` 合并入 `fit2/rc-integration`，合并后门禁接线 verify 17 步、verify-release 22 步、ci integration 19 步（R02 `check:api-freeze` + A09 `ai-workspace-example:build`）（合并提交 `07cafd0`，合并后测试顺序断言修正 `b6e3887`），Lead 执行 `pnpm check:api-freeze --write` 刷新冻结基线（`d73bbc1`：AI 15 组件/37 类型/35 子路径/19 公开值；Core 55 组件/179 类型/89 子路径/80 公开值）；合并 tip 非浏览器门禁复跑全绿（`gate-logs/beta3-rc-merge-verify.log`）。
- R03 ACCEPTED（合并 `06263fd`，评审 `reports/R03-review.md`）：新增 `tests/package/package-audit.ts` + `package-audit.test.ts`（14 测试，纳入 `test:package` → 12 文件/107）；两包声明与 exports 无真实缺陷（ui 41 组件/89 子路径/134 目标；ai 14 组件/35 子路径/53 目标；tarball ui 244,724 B/368 文件、ai 69,080 B/130 文件）；合并 tip 18 步 Lead 复跑全绿（`gate-logs/r03-lead-verify.log`，含 `test:consumer` 11+14+4+8 浏览器用例）；Playwright 环境已恢复（Lead 安装 chromium-1260/headless_shell-1260/firefox-1589/webkit-2413，匹配冻结 1.66.1）。
- R04 ACCEPTED（合并 `5d12c3d` + 复核回归修复 `2c3f6eb`，评审 `reports/R04-review.md`）：`reports/RC-migration-audit.md`（43/43 导出映射：等价 4/改名 0/破坏替代 39/移除 0；332/332 旧测试闭环：241 等价/50 改名/41 破坏替代；4 条改判 progress#10/table#21/tabs#8/breadcrumb#5；R01 勘误 §五 9 项）；`apps/docs/guide/migration.md` 事实修正与 `Q01-migration-matrix.md` 顶部核对说明；新增 `tests/unit/docs-api-check/migration-audit.test.ts`（7 项）+ 数据 JSON。首轮合并后 Lead 复核发现 docs 代码块回归（`example-source.test.ts`「根入口值导入缺少 /style」），发回线程修正（`f185112`）后最终 tip `2c3f6eb` 19 步 Lead 复跑全绿（`gate-logs/r04-lead-verify2.log`：unit 149/2126、coverage 98.37/94.25/98.98/99.57、package 12/107、treeshake 6/37、consumer 11+14+4+8、docs check:api 41/0/0、check:coverage 35/35、docs e2e d03/d04 8 passed）。Captain 裁决：接受 4 条改判与 43 导出分类；R01 不回写、以 RC 审计 §五 为权威勘误交 R08；改 `apps/docs/**/*.md` 的任务必跑 `pnpm test:package`。
- R05 ACCEPTED（合并 `91ee4ff`，评审 `reports/R05-review.md`）：新增 `apps/migration-example/`（27 文件/4,242 行，「用户资料与权限设置」，三种样式契约全部演示、8 项迁移对照 + 3 样式契约、`FitConfigProvider` 明暗/持久化、Table 浅层响应式、本地模拟异步）；门禁接线 verify 17→18 步、verify-release 22→23 步、ci integration 19→20 步（`migration-example:build` 位于 `ai-workspace-example:build` 后、`docs:build` 前）；Playwright webServer `FIT_MIGRATION_TEST_PORT` 默认 5153；`test:consumer:types` 加 `tests/consumer/migration-example.test.ts`；`apps/docs/guide/migration-example.md` + 侧栏 + 交叉链接；`pnpm-lock.yaml` 仅新增 16 行 importer；新增 e2e 24 / visual 3（2 张新基准）/ a11y 7 通过。合并 tip Lead 复跑全绿（`gate-logs/r05-lead-verify.log`，含 RERUN 段：unit 155/2188、coverage 98.37/94.25/98.98/99.57、package 12/107、treeshake 6/37、consumer 12+14+4+8、migration-example:build、docs e2e d03/d04 8、ai-workspace-example 回归 44）。Captain 裁决：接受锁文件 importer 16 行；接受 `--configLoader runner`（Vite 8 弃用警告）为 RC 已知限制交 R08；接受测试端口默认 5153。环境事件：集成分支合并后未 `pnpm install` 导致新应用 workspace link 缺失（Lead 修复后 RERUN 全绿）；api-freeze 单测 5.6s 超时波动一次（RERUN 通过）。
- R07 ACCEPTED（合并 `8f45245`，评审 `reports/R07-review.md`）：`reports/RC-compatibility-matrix.md` + `R07-report.md`；工具链全部精确命中（Node v24.11.1 与 ADR-001 记录 24.12.0 为 patch 偏差）；Chromium 全量 e2e 1492 passed/36 skipped/0 failed、visual 169 passed、a11y 514 passed/2 failed（既有 `q04-core` 外部 URL 环境问题）；12 项目全量首跑 4458 passed/18 failed/108 skipped（3.1h），14 项测试基础设施问题最小修复（b05 等价 CSS 序列化、a05 Firefox 悬停保持、a03/c12 Playwright Clock 时序；定向 48/48、WebKit tablet 重复 10/10、Chromium 回归 1492/36/0），**4 项 Firefox 产品缺陷**：`FitTimePicker` 可滚动列容器 `.fit-time-picker__list` 进入 Tab 序列，违反 `apps/docs/components/time-picker.md:171` 契约（探针：加 `tabindex="-1"` 可修复）。Lead 在合并 tip `8f45245` 复跑（`gate-logs/r07-lead-verify.log`）：lint/format/typecheck/check:api-freeze/unit 155/2188 + 4 个修复 spec × 12 项目 432 passed 全绿；b03 Firefox ×4 复现 4 failed/24 passed。Captain 裁决：接受 4 项测试基础设施修复；接受偏差（Node patch、docs preview 端口 5396 未用）；**开 R07F 修复 Firefox TimePicker 缺陷**（FITU-38）。
- R07F ACCEPTED（合并 `85c6b95`，评审 `reports/R07F-review.md`）：`packages/ui/src/time-picker/time-picker.vue` 三列 `.fit-time-picker__list` 加 `tabindex="-1"`（+4 行，保留 `role="listbox"`、可编程聚焦与 roving tabindex；不改公开 API / 文档契约 / b03 断言）；`time-picker.test.ts` 新增 tabindex 断言（TDD 红 1 failed/57 → 绿 58）；b03 e2e 12 项目 84 passed（Firefox ×4 由 4 failed 转 28/28）、visual b03 4/4 基准零改动、a11y b03 11/11；`RC-compatibility-matrix.md` §4 C 标记已修复并新增 §3.5。合并 tip Lead 复跑（`gate-logs/r07f-lead-verify.log`）：lint/format/typecheck/check:api-freeze/unit 155/2189、package 12/107、treeshake 6/37、consumer 12+14+4+8、e2e b03 84、visual 4、a11y 11 全绿；`test:coverage` 复跑两次均因既有 `api-freeze.test.ts` CLI 临时副本用例在 coverage 插桩/负载下超过 5s 默认超时失败（1 failed/2188 passed；线程自身 coverage 通过 98.37/94.25/98.98/99.57）。Captain 裁决：接受修复与矩阵更新；为消除偶发噪音新增 **R08T**（api-freeze CLI 临时副本用例显式超时，断言不变，FITU-39）。
- R08T ACCEPTED（合并 `d7460f4`，评审 `reports/R08T-review.md`）：`tests/unit/scripts/api-freeze.test.ts` 新增 `SNAPSHOT_CLI_TIMEOUT = 30_000`，以 Vitest 4 选项语法为 6 个全量快照/CLI/临时副本用例设 30s 超时（含 describe 1 进程内全量快照用例，冷启动 4,989ms），断言/输入/期望零改动，其余 10 个纯内存用例保持 5s；超时生效实证 `--testTimeout=500` 下 6 用例仍通过；合并 tip `d7460f4` Lead 复跑 lint/format/typecheck/check:api-freeze/test:unit 155/2189/test:coverage 155/2189（98.37/94.25/98.98/99.57、公共工具 13/13）一次通过（`gate-logs/r08t-lead-verify.log`）。
- R08 ACCEPTED（合并 `dbe0f8e`，评审 `reports/R08-review.md`，FITU-40 归档）：`apps/docs/guide/migration.md` 升级为完整 1.x → 2.0 升级指南（前置条件、样式契约、Vapor 约束与陷阱、参考应用章节；43 导出行补 RC 审计分类 4/0/39/0 与逐项要点；332 旧测试 241/50/41；2.0 新增 17 导出与 Beta.1 新增 7 组件；RC 审计 §五 9 项 R01 勘误；常见迁移错误 11→19）；新增 `guide/faq.md`（11 主题）与 `guide/known-limitations.md`（B07–B10 BACKLOG、浏览器兼容范围 R07/R07F 实测与未重跑披露、四档视口、Table 浅层响应式、性能基线环境依赖、Beta.3 已知限制、Vite configLoader 警告、R03 非运行时残留、参考应用模拟边界、其他组件能力边界）；`changelog/index.md` 新增 `2.0.0-rc.1 / 1.0.0-rc.1` 条目（+96 行）；侧栏注册常见问题/已知限制 + 各页交叉链接（`ai/index.md` 仅加 `/guide/*` 链接）；`tests/accessibility/docs/q04-docs.spec.ts` 追加 FAQ/已知限制两页（+4 用例，既有断言零改动）。合并 tip `dbe0f8e` Lead 复跑 12 项全绿（`gate-logs/r08-lead-verify.log`：lint 0/0、format、typecheck、check:api-freeze 差异 0、unit 155/2189、package 12/107、docs:build、docs check:api 41/0/0、check:coverage 35/35、docs e2e 108 passed、r01 16 passed、a11y docs 18 passed）。Captain 裁决：接受 a11y 两页追加；changelog/FAQ 中 rc.1 版本号由 R09 落盘后核对；接受剩余风险（数字为 R07/R07F 时点快照、Firefox/WebKit 沿用实测证据、docs 预览端口硬编码、SSR 未验证）。
- **R09 ACCEPTED — RC.1 验收通过（`reports/rc1-acceptance.md`，验收代码 tip `5305ef2`）**：changesets `pre exit` → `pre enter rc` → `.changeset/rc-1-release.md`（ui minor / ai minor）→ `changeset version`（`5018bc4`）：`@geniusmanyxh/fit-ui@2.0.0-rc.1`、`@geniusmanyxh/fit-ai@1.0.0-rc.1`，`.changeset/pre.json` = `{mode:"pre", tag:"rc"}`，变更集移入 `.changeset/pre/rc-1-release.md`；冻结的 changesets 3.2.0 不重置预发布计数（直接切换会得 `rc.3`，上游 #2324），Lead 以不提交的 `rc.0` 种子使 `changeset version` 产出 `rc.1`（ADR-011 §1 修订记录）。版本号变更后 `pnpm check:api-freeze --write` 刷新基线（`5305ef2`，仅两包 `version` 字段变化）。候选 tarball（工作区外）：ui 244,817 B sha256 `82ff4640…e024`、ai 69,073 B sha256 `f3129213…4a74`（ai packed peer `@geniusmanyxh/fit-ui ^2.0.0-rc.1` optional）。验收 tip 复跑（`gate-logs/r09-lead-verify.log` 等）：`verify:release` 20 个非浏览器步骤 19 步一次通过（unit 155/2189、coverage 98.36/94.25/98.94/99.57 + 公共工具 13/13、package 12/107、treeshake 6/37、consumer 5/12+4/14+1/4+1/8、5 个应用构建、docs:build、docs check:api 41/0/0、check:coverage 35/35），`test:perf` 负载下失败后空闲复跑 40/40 通过 + `verify:release --steps=test:perf` PASS，`test:perf:scenarios` 空闲复跑 3/3（controlMedian 2.0–2.7ms；负载时 9.3–10.9ms 失败，归因设备降频/并发，非代码回归，基线零改动）；Chromium `test:e2e:chromium` 1492 passed/36 skipped/0 failed（23.7m）、`test:visual` 169 passed（1.9m）、`test:a11y` 518 passed/2 failed（5.4m，既有 `q04-core` avatar/fallback 外部 URL 环境问题）。Firefox/WebKit 全量 12 项目未重跑，沿用 R07/R07F 证据。方案 §8.1 八项清单逐项达标。**2027-01-01 负责人指示「合并到 dev-vite8，并清理不需要的本地分支和 Worktree」：`fit2/rc-integration`（`8b0fc57`）已 `--no-ff` 合并入 `dev-vite8` → `7e4424e`（合并树与验收 tip `8b0fc57` 完全一致）；`.worktrees/integration`、`.worktrees/beta3-integration` 与本地分支 `fit2/rc-integration`、`fit2/beta3-integration` 已清理（保留 `dev-vite8`、`master`、`dev-fit-ui`、`dev_26416`）；主工作区 `pnpm install --frozen-lockfile` 与 `pnpm check:api-freeze` 通过；未推送（负责人本次未指示推送）；推送、发布 npm、tag、部署待负责人指示。**
- 端口：R03 5151/5431/5441（docs 5392）、R04 5152/5432/5442（5393）、R05 5153/5433/5443（5394）、R07 5155/5435/5445（5396）、R08 5156/5436/5446（5397）、R09 5157/5437/5447（5398）。
- 交付状态：`dev-vite8` @ `7e4424e`（含 RC.1，本地，未推送）；推送、发布、tag、部署待负责人指示。

## 历史阶段（Beta.2 企业级核心组件增强，2026-12-28 起）

**Beta.2 启动（C12–C15 串行）**：按负责人方案第六章（归档 `docs/superpowers/plans/fitui-2.0-upgrade-plan.md`），
负责人指示「下一步 Beta.2」后从 Beta.1 验收 tip `bcdbf71` 创建集成分支 `fit2/c00-integration`（worktree `.worktrees/integration`）。
契约 `docs/superpowers/decisions/ADR-010-beta2-enterprise-contracts.md`；任务卡 `tasks/C12.md`–`C15.md`；
端口 C12 5145/5407/5417（docs 5386）、C13 5146/5408/5418（docs 5387）、C14 5147/5409/5419（docs 5388）、C15 5148/5410/5420（docs 5389）。
串行顺序 C12（FitTable 企业级能力升级）→ C13（FitForm 表单能力增强）→ C14（FitSelect 增强）→ C15（订单管理参考应用 `apps/admin-example/`）。
B07–B10（FitTree/FitTreeSelect/FitCascader/FitLayout，P2）保持 BACKLOG，待 C15 需求验证后由负责人决定是否另起批次。
C12 完成并合并：`fit2/c12-table`（603027e，报告 4fa69d1）→ `--no-ff` 合并 `791e875` → 评审 `reports/C12-review.md` ACCEPTED（Lead 复跑 `gate-logs/c12-lead-verify.log` 15 项全绿：lint/format/typecheck/unit 108 文件 1708 用例/coverage 98.78-94.51-99.14-99.74 + 公共工具 100%/build/package 93/treeshake 37/consumer 35/docs 构建+API 41 组件 0 差异+覆盖 35/35/定向 e2e 16/visual 128/a11y 385；10000 行虚拟滚动 22.5–23.2ms/216 节点 vs 普通 1591.5–1627.2ms/140032 节点）。集成 tip = `791e875`。C13 完成并合并：`fit2/c13-form`（832e89d，报告 620e0ed）→ `--no-ff` 合并 `97e6767` → 评审 `reports/C13-review.md` ACCEPTED（Lead 复跑 `gate-logs/c13-lead-verify.log`：lint/format/typecheck/unit 116 文件 1758 用例/coverage 98.52-94.29-99.16-99.56 + 公共工具 100%/build/package 93/treeshake 37/consumer 35/docs 构建+API 41 组件 0 差异+覆盖 35/35/定向 e2e 16/visual 144 全绿；全量 a11y 409 passed / 2 failed 为既有 q04-core avatar/fallback 外部 URL 超时环境抖动，C13 定向 a11y 26 passed）。集成 tip = `97e6767`。C14 完成并合并：`fit2/c14-select`（ba83332，报告 a8394b4）→ `--no-ff` 合并 `949cab3` → 评审 `reports/C14-review.md` ACCEPTED（Lead 复跑 `gate-logs/c14-lead-verify.log`：lint/format/typecheck/unit 120 文件 1814 用例/coverage 98.54-94.32-99.18-99.58 + 公共工具 100%/build/package 93/treeshake 37/consumer 35/docs 构建+API 41 组件 0 差异+覆盖 35/35/定向 e2e 10/visual 154 全绿；全量 a11y 430 passed / 2 failed 为既有 q04-core avatar/fallback 外部 URL 超时环境抖动，C14 定向 a11y 21 passed）。集成 tip = `949cab3`。C15 完成并合并：`fit2/c15-admin-example`（f64954e，报告 0e1302a）→ `--no-ff` 合并 `04ffaf8` → 评审 `reports/C15-review.md` ACCEPTED（Lead 复跑 `gate-logs/c15-lead-verify.log`：install-frozen/lint/format/typecheck/应用严格 tsconfig/admin-example 构建/unit 123 文件 1853 用例/coverage 98.54-94.32-99.18-99.58 + 公共工具 100%/build/package 93/treeshake 37/consumer 35（含 tarball 独立消费）/docs 构建+API 41 组件 0 差异+覆盖 35/35/定向 e2e 52（13 场景 × 4 视口）/既有回归 e2e 32/visual 157 全绿；全量 a11y 438 passed / 2 failed 为既有 q04-core avatar/fallback 外部 URL 超时环境问题，定向 q04-core 复跑同为 2 failed / 57 passed，C15 定向 a11y 8 passed）。集成 tip = `04ffaf8`。Beta.2 全部任务完成，进入阶段验收。阶段验收性能门禁失败：`gate-logs/beta2-perf.log` 两次运行均稳定失败（table-render 83.2ms vs 基线 68.5ms +21.5%；table-large-render-1000/5000/10000 归一化 +113%/+114%/+123%；select-keyboard-1000/10000 +85%/+79%；form-validate-100 +492%），同机器同时段 Beta.1 tip `bcdbf71` 对照运行 40/40 + 3/3 全绿，确认为 C12/C13/C14 引入的真实回归。已建任务卡 `tasks/C16.md` 并派发 C16（`fit2/c16-perf-fix`，worktree `.worktrees/c16`，FITU-26）修复。C16 完成并合并（三轮评审：rAF → `setTimeout(0)` → 放宽既有 `form-overlay.test.ts` 两处焦点断言为 `vi.waitFor` 等待）：tip `cc7479a` → `--no-ff` 合并 `121ba17` → 评审 `reports/C16-review.md` ACCEPTED（Lead 复跑 `gate-logs/c16-lead-verify3*.log`：test-perf 40/40（table-render 34.2ms）、scenarios 3/3（20 场景基线内）、unit 126 文件 1868 用例连续 3 次、coverage 98.37-94.17-98.93-99.51、package 93、treeshake 37、consumer 35、check:api 41/0/0、check:coverage 35/35、visual 157、定向 e2e 64 + 52、定向 a11y 79 全绿；全量 a11y 438 passed / 2 failed 为既有 q04-core 环境问题）。集成 tip = `121ba17`。Beta.2 阶段验收（`.worktrees/integration`）：A 部分 verify 非浏览器 12 步 + perf 40/40（table-render 35.2ms）+ scenarios 3/3（20 场景基线内）+ coverage 98.37-94.17-98.93-99.51 + consumer 35 + check:api 41/0/0 + check:coverage 35/35 全绿；B 部分 visual 157 全绿、a11y 438 passed / 2 failed（既有 q04-core 环境问题）；C 部分全量 Chromium e2e 首轮 1271 passed / 13 failed / 36 skipped，13 项失败为 C13 引入的文档搜索词“单独”（form.md，12 项）+ `c13.spec.ts` Drawer 滚动在 tablet-768（1 项），已由 FITU-23 修复（`bbd7df7`）合并 `bd2b1d7`，复跑 c13 4 视口 32 passed + docs 4 视口 72 passed（`gate-logs/beta2-acceptance-c2.log`）→ 全量口径 1284 passed / 36 skipped / 0 failed。阶段验收通过：`reports/beta2-acceptance.md`。禁推送禁发布禁部署；交付停留本地 `fit2/c00-integration`。

## Beta.1 基础组件能力补齐（2026-12-28，已完成）

**Beta.1 启动（B01–B06 串行；B07–B10 BACKLOG）**：按负责人方案第五章（归档 `docs/superpowers/plans/fitui-2.0-upgrade-plan.md`），
负责人回复「启动」后从 Alpha.3 验收 tip `659af09` 创建集成分支 `fit2/b00-integration`（worktree `.worktrees/integration`）。
契约 `docs/superpowers/decisions/ADR-009-beta1-component-contracts.md`；任务卡 `tasks/B01.md`–`B10.md`；
端口 B01 5139/5401/5411（docs 5379）、B02 5140/5402/5412（docs 5380）、B03 5141/5403/5413（docs 5381）、
B04 5142/5404/5414（docs 5382）、B05 5143/5405/5415（docs 5383）、B06 5144/5406/5416（docs 5384）。
串行顺序 B01（FitDatePicker）→ B02（FitDateRangePicker）→ B03（FitTimePicker）→ B04（FitUpload）→ B05（FitSpace）→ B06（FitGrid/FitGridItem）；
B07–B10（FitTree/FitTreeSelect/FitCascader/FitLayout，P2）待 Beta.2 C15 订单管理参考应用需求验证后派发。
B01 完成并合并：`fit2/b01-date-picker`（64fbec8，报告 28fb9d2）→ `--no-ff` 合并 `d6d22ac` → 评审 `reports/B01-review.md` ACCEPTED（Lead 复跑 `gate-logs/b01-lead-verify.log` 15 项全绿：lint/format/typecheck/unit 97 文件 1399 用例/coverage 99.1-95.25-99.28-99.79 + 公共工具 100%/build/package 93/treeshake 37/consumer 35/docs 构建+API 36 组件 0 差异+覆盖 35/35/定向 e2e 16/visual 98/a11y 311）。集成 tip = `d6d22ac`。B02 完成并合并：`fit2/b02-date-range-picker`（793b54d，报告 9a243f8）→ `--no-ff` 合并 `5e9f2af` → 评审 `reports/B02-review.md` ACCEPTED（Lead 复跑 `gate-logs/b02-lead-verify.log` 15 项全绿：lint/format/typecheck/unit 98 文件 1468 用例/coverage 98.94-94.8-99.07-99.75 + 公共工具 100%/build/package 93/treeshake 37/consumer 35/docs 构建+API 37 组件 0 差异+覆盖 35/35/定向 e2e 16/visual 102/a11y 324）。集成 tip = `5e9f2af`。B03 完成并合并：`fit2/b03-time-picker`（6316d22，报告 8d9d43d）→ `--no-ff` 合并 `7bdddca` → 评审 `reports/B03-review.md` ACCEPTED（Lead 复跑 `gate-logs/b03-lead-verify.log` 15 项全绿：lint/format/typecheck/unit 100 文件 1541 用例/coverage 98.76-94.58-99.03-99.71 + 公共工具 100%/build/package 93/treeshake 37/consumer 35/docs 构建+API 38 组件 0 差异+覆盖 35/35/定向 e2e 14/visual 106/a11y 335）。集成 tip = `7bdddca`。B04 完成并合并：`fit2/b04-upload`（8dbe50e，报告 07a219b）→ `--no-ff` 合并 `5a26105` → 评审 `reports/B04-review.md` ACCEPTED（Lead 复跑 `gate-logs/b04-lead-verify.log` 15 项全绿：lint/format/typecheck/unit 101 文件 1593 用例/coverage 98.68-94.46-99.07-99.73 + 公共工具 100%/build/package 93/treeshake 37/consumer 35/docs 构建+API 39 组件 0 差异+覆盖 35/35/定向 e2e 10/visual 108/a11y 345）。集成 tip = `5a26105`。B05 完成并合并：`fit2/b05-space`（428beaf，报告 29f3060）→ `--no-ff` 合并 `c8c51d0` → 评审 `reports/B05-review.md` ACCEPTED（Lead 复跑 `gate-logs/b05-lead-verify.log` 15 项全绿：lint/format/typecheck/unit 102 文件 1616 用例/coverage 98.69-94.52-99.08-99.73 + 公共工具 100%/build/package 93/treeshake 37/consumer 35/docs 构建+API 40 组件 0 差异+覆盖 35/35/定向 e2e 10/visual 110/a11y 353）。集成 tip = `c8c51d0`。B06 完成并合并：`fit2/b06-grid`（cb465ca，报告 74a82af）→ `--no-ff` 合并 `3e4deb5` → 评审 `reports/B06-review.md` ACCEPTED（Lead 复跑 `gate-logs/b06-lead-verify.log` 15 项全绿：lint/format/typecheck/unit 103 文件 1639 用例/coverage 98.7-94.6-99.08-99.73 + 公共工具 100%/build/package 93/treeshake 37/consumer 35/docs 构建+API 41 组件 0 差异+覆盖 35/35/定向 e2e 10/visual 112/a11y 361）。集成 tip = `3e4deb5`。
Beta.1 阶段验收通过（2026-12-28）：`reports/beta1-acceptance.md`；集成 tip = `7719cae`；阶段门禁 `gate-logs/beta1-acceptance.log`：verify 非浏览器 11 步 PASS（unit 103 文件 1639 用例/package 93/treeshake 37）、coverage 98.7-94.6-99.08-99.73 + 公共工具 100%、consumer 35、docs 41/0/0、visual 112、a11y 361、Chromium 4 视口 e2e 1148 passed / 36 skipped / 0 failed；`test:perf` 与 `test:perf:scenarios` 首轮高负载失败（对照因子 3.31–3.61），空闲复跑 PASS（`gate-logs/beta1-perf-rerun.log`：perf 40 用例 8 场景全低于基线；scenarios 3 用例 20 场景）。未执行：Firefox/WebKit、12 项目全量 e2e、verify:release。B07–B10（P2）保持 BACKLOG，待 Beta.2 C15 需求验证后派发。禁推送禁发布禁部署；交付停留本地 `fit2/b00-integration`。

## Alpha.3 工程体系升级（2026-12-27 起，已完成）

**Alpha.3 启动（E01–E05 串行）**：按负责人方案第四章（归档 `docs/superpowers/plans/fitui-2.0-upgrade-plan.md`），
从 Alpha.2 验收 tip `157ac0d` 创建集成分支 `fit2/e00-integration`（worktree `.worktrees/integration`）。
契约 `docs/superpowers/decisions/ADR-008-alpha3-engineering-contracts.md`；任务卡 `tasks/E01.md`–`E05.md`；
端口 E01 5134/5386/5396、E02 5135/5387/5397、E03 5136/5388/5398、E04 5137/5389/5399（docs 5358）、
E05 5138/5390/5400（docs 5359）。串行顺序 E01（CI）→ E02（覆盖率）→ E03（性能）→ E04（国际化）→ E05（设计系统）。
E01 完成并合并：`fit2/e01-ci`（5628e50）→ `--no-ff` 合并 `d8c9785` → 评审 `reports/E01-review.md` ACCEPTED（Lead 复跑 `gate-logs/e01-lead-verify.log` 18 项全绿：lint/format/typecheck/ci-unit 40/unit 1058/build/package 89/treeshake 37/consumer 35/docs 构建+API 0 差异+覆盖 35/35/ci-changes/ci-playwright/verify+verify-release+ci 静态步骤/Chromium 冒烟 1 passed/YAML 解析 4 文件）。集成 tip = `d8c9785`。
E02 完成并合并：`fit2/e02-coverage`（1a70706）→ `--no-ff` 合并 `78146d3` → 评审 `reports/E02-review.md` ACCEPTED（Lead 复跑 `gate-logs/e02-lead-verify.log` 12 项全绿：lint/format/typecheck/coverage 84 文件 1231 用例 Statements 99.18% Branches 95.43% Functions 99.32% Lines 99.84%/coverage:tools 13/13 100%/build/package 93/treeshake 37/consumer 35/docs 构建+API 0 差异+覆盖 35/35）。集成 tip = `78146d3`。
E03 完成并合并：`fit2/e03-perf`（6b1d5ca）→ `--no-ff` 合并 `f944582` → 评审 `reports/E03-review.md` ACCEPTED（三轮：首轮 13/14 专项守卫失败 → 局部对照归一化 `08b1236` 9/10 → sort-10000 改 3 列 + best-of-3 `6b1d5ca` 9/9 全绿；Lead 复跑 `gate-logs/e03-lead-verify3.log`：lint/format/typecheck/perf 40 用例/perf:scenarios 连续 3 次/coverage 99.18-95.43-99.32-99.84/package 93；首轮已过 treeshake 37/consumer 35/docs 35）。集成 tip = `f944582`。
E04 完成并合并：`fit2/e04-i18n`（8c54a78）→ `--no-ff` 合并 `45fe3fe` → 评审 `reports/E04-review.md` ACCEPTED（Lead 复跑 `gate-logs/e04-lead-verify.log` 15 项全绿：lint/format/typecheck/unit 91 文件 1286 用例/coverage 99.21-95.45-99.35-99.85 + 公共工具 100%/build/package 93/treeshake 37/consumer 35/docs 构建+API 0 差异+覆盖 35/35/visual 59/a11y 294/e2e-e04 16）。集成 tip = `45fe3fe`。
E05 完成并合并：`fit2/e05-design-system`（5df4b72）→ `--no-ff` 合并 `f7f4cf9` → 评审 `reports/E05-review.md` ACCEPTED（Lead 复跑 `gate-logs/e05-lead-verify.log` 15 项全绿：lint/format/typecheck/unit 95 文件 1326 用例/coverage 99.21-95.45-99.36-99.85 + 公共工具 100%/build/package 93/treeshake 37/consumer 35/docs 构建+API 0 差异+覆盖 35/35/visual 94/a11y 300/e2e-desktop 201）。集成 tip = `f7f4cf9`。
Alpha.3 阶段验收通过（2026-12-28）：`reports/alpha3-acceptance.md`；集成修正 `f2cde56`（r01 更新日志标题断言 `.first()`，修复 alpha.2 版本节引入的严格模式冲突）；阶段门禁 `gate-logs/alpha3-acceptance.log`：verify 非浏览器 11 步 PASS（unit 95 文件 1326 用例/package 93/treeshake 37）、coverage 99.21-95.45-99.36-99.85 + 公共工具 100%、consumer 35、docs 35/0/0、test:perf 40 用例（8 场景全低于基线）、test:perf:scenarios 3 用例（20 场景）、visual 94、a11y 300、Chromium 4 视口 e2e 992 passed + 4 failed（r01 同一用例，修正后定向复跑 16 passed）。未执行：Firefox/WebKit（本机未安装）、GitHub Actions 真实触发、run.mjs --legacy。集成 tip = `f2cde56`。下一步：Beta/RC/Stable 另行建卡（由负责人决定）。禁推送禁发布禁部署；交付停留本地 `fit2/e00-integration`。

## Alpha.2 升级（2026-12-27，已完成）

**Alpha.2 阶段验收通过（2026-12-27）→ 本地候选 fit-ui 2.0.0-alpha.2 / fit-ai 1.0.0-alpha.2**：按负责人方案
《FitUI 2.0 组件库全面优化升级与后续开发计划》（归档 `docs/superpowers/plans/fitui-2.0-upgrade-plan.md`，
基准 `625a4a4`）启动 Alpha.2（U00–U05 串行）。U00：ADR-007、任务卡、方案归档、TASKS 状态纠正、
基线 8 条命令 EXIT=0（`gate-logs/u00-baseline.log`：unit995/package48/treeshake29，覆盖率
93.01/85.66/96.64/93.41）。U01：`fit2/u01-public-types`（9c777a8）修复公开声明 27 TS2307→0，
Lead 复跑全绿（`gate-logs/u01-lead-verify.log`：lint/format/typecheck/build/package57/treeshake29/unit995），
评审 ACCEPTED（`reports/U01-review.md`）。U02：`fit2/u02-style-deps`（d745321）生成组件样式依赖图并注入按需样式，
41 组件组样式消费 + 明暗浏览器验证通过；Lead 复跑全绿（`gate-logs/u02-lead-verify.log`：lint/format/typecheck/build/
package63/treeshake37/unit995/docs:build/playground:build），评审 ACCEPTED（`reports/U02-review.md`）。
U03：`fit2/u03-doc-examples`（9bfa707）生成公开示例源码（105 示例）、DemoFrame 展示/复制共用、check-api/check-coverage 修复、
FitProgress ariaLabel、README 1.x 位置；Lead 复跑全绿（`gate-logs/u03-lead-verify.log`：lint/format/typecheck/build/package88/
treeshake37/unit995/docs:build/playground:build/check:api/check:coverage），评审 ACCEPTED（`reports/U03-review.md`）。
U04：`fit2/u04-table-state`（ab0d58a）当前行/选中集合按行键管理、浅响应式契约文档化、23 单测 + 2 e2e；
Lead 复跑全绿（`gate-logs/u04-lead-verify.log`：lint/format/typecheck/build/package88/treeshake37/unit1018/coverage
93.11-85.97-96.64-93.49/check:api/table-pagination 3 passed），评审 ACCEPTED（`reports/U04-review.md`）。
U05：`fit2/u05-consumer`（75e8887）真实 tarball 独立消费验收体系（`test:consumer:types/styles/examples`、`test:consumer`、
`verify:release`）+ alpha.2 Changeset；Lead 复跑 `gate-logs/u05-lead-verify.log` 15/16 非 e2e 步骤 PASS + table-pagination 3/3，
`test:perf` 在集成机高负载下全场景超阈值（含 6 个未改动组件，环境噪声；线程低负载运行全过），评审 ACCEPTED（`reports/U05-review.md`）。
阶段验收：`reports/alpha2-acceptance.md`（验收表 10/10 达标；本地候选 `7cb112c`：fit-ui 2.0.0-alpha.2 / fit-ai 1.0.0-alpha.2，
Changeset 已消费入 `.changeset/pre/`，changelog 已更新）。未执行项：全量 e2e/visual/a11y（本机无 firefox/webkit，约 1.8h；
历史 I06 矩阵仅作对照）、`test:perf` 在集成机高负载下超阈值（环境噪声，线程低负载全过，baseline 未改）。
下一步：Alpha.3（E01 CI / E02 覆盖率 / E03 性能 / E04 国际化 / E05 设计系统）另行建卡。禁推送禁发布禁部署；交付停留本地 `fit2/u00-integration`。

## 阶段 6 收官（历史）

**项目收官（2026-12-26）：I06 验收通过。第二轮全量 verify 14/14 绿
（lead-final-verify2.log，VERIFY_EXIT=0：unit995/package48/treeshake29/
e2e2772 过 108 跳过/visual59/a11y294）；tarball 检查 18/18 PASS
（fit-ui 2.0.0-alpha.1 / fit-ai 1.0.0-alpha.1，本地留存 tarballs/）。
最终验收报告 docs/superpowers/reports/I06-final-acceptance.md。
D7 修复 677ea84（popover 外部关闭同手势去重）。**2026-12-27 经负责人
指示合并入 dev-vite8（fdc3f30，--no-ff 无冲突，主工作区冒烟绿），
integration worktree 回收完成，证据迁主工作区；交付分支=本地
dev-vite8**，禁推送禁发布禁部署；遗留 PERF-01 处置与 Q03 M1-M3
post-2.0 清单见验收报告§四、§六。**

## 阶段 6 收尾过程（历史）

**I06 第二轮全量 verify 在飞（mbqdaimkbw，lead-final-verify2.log）：
首轮 e2e 12 失败=c07 Popover 嵌套×12 项目（D5 双监听同手势连锁关闭），
D7 修复 677ea84（pointerdown/click 同手势去重，TDD 红→绿，unit995/
c07 定向 132/132/typecheck0）。预期 14/14：unit995/package48/
treeshake29/e2e≈2772/visual59/a11y294。绿后：pack 双包 tarball 产物
检查（脚本就绪）+test:package 复跑+I06 最终验收报告+收官。worktree
回收已完成（.worktrees/ 仅 integration，q03 ACL 经 UAC 清理）。**

## 阶段 6 裁决与切换（历史）

**裁决执行三提交
93490d1/a85b229/0067461（版本线/BC-34 订正 62→61/矩阵改判/MINOR-1+2/
icons ADR 补记）+回归 ADJUDICATION_FAIL=0（unit994/treeshake29/
r01.spec48）。peer 范围执行订正 workspace:^（字面量范围致 pnpm
registry 解析失败，详见 HANDOFF）。最终切换 6c93d82（v2/ 1031 文件
提升根目录、1.x 移除、CI/Husky/README/AGENTS 更新、commitlint .cjs、
oxfmt 忽略非工作区资产）+根冒烟 SWITCH_SMOKE_FAIL=0（unit994/
package48/build 双包/docs:build）。候选版本 835559b：fit-ui
2.0.0-alpha.1 / fit-ai 1.0.0-alpha.1（changeset version，pre 模式保持，
changelog 标「本地候选，未发布 npm」）。全量 verify 在飞 vdivkikulw
（lead-final-verify.log，VERIFY_EXIT 为准，预期 14/14：unit994/
package48/treeshake29/e2e≈2772/visual59/a11y294）。下一步：消费
verify→pnpm pack 双包 tarball 产物检查→发布前检查→I06 最终验收报告
（含 PERF-01 处置+Q03 M1-M3 post-2.0 遗留）→worktree 回收+分支存档
（q03@98ca275/q04@39c54ee/r01@aa159d4）。禁推送禁发布禁部署。**

## 阶段 6 前情（历史）

**修复闭环+三分支合并：修复门禁 unit994/perf3/mobile36/visual59 全绿
（D6 零基准漂移）；a11y 首轮 5 红=D3 字面值泄漏 dark，.dark 恢复
brand-1 引用后 q04-docs 12/12 复跑绿（全量 294 口径）。PERF-01 判决：
71.9ms 改善在噪音区间，baseline 不更新，代码保留。修复三提交
f15e7c9/0273fdb/e916122。R01 零冲突合并 278e7ae+门禁
MERGE_R01_FAIL=0。Q03=abbc237、Q04=ee7464f。**

## 阶段 6 早前前情（历史）

**阶段 5B 正式验收通过：Q02 合并 306eb85 后全量 verify 14/14
（5b-q02-verify.log，e2e 2688/2688 零 flaky/visual 31/a11y 212）。q02
已回收（分支存档 36aff09）。阶段 6 预置门禁全绿：O-1/O-2 TDD 修复+
changesets 3.2.0 预装，静态门禁（unit 992）+浏览器回归全过
（6-pre-browser.log：e2e 576/576 24.5m 零 flaky、a11y 55/55）。
预置已提交 d7f5e09；Q03/Q04/R01 开发完成（df48cc4/8834cd2/d2d8c79，
均 READY_FOR_REVIEW）。**磁盘核验已通过**（提交链/冻结零 diff/allowed_paths
合规；Q03 results/ 未跟踪归 Lead 合并后 gitignore）。**Lead 复跑已收官**：
R01 全绿（372/372）；Q04 判定通过（visual 59 绿+基准 SHA 36/36 OK+
mobile/a11y 预期立案红与 D1-D6 分布完全一致；baseline-sha 首轮红=脚本
cwd 错误已正确目录复核）；Q03 首轮 perf/treeshake 红=并行负载噪音
（零源码改动），**Q03-fix 空闲复跑在飞 joxgzjgrhi**（lead-q03-fix.log）。
裁决材料已齐+修复预研完成（BC-34 已过时仅需订正报告/D1-D6 定位/
PERF-01 线索，详见 HANDOFF 顶部节）。下一步：消费 fix→全新评审×3
（错峰指令见 HANDOFF）→修复闭环→串行合并→verify→I06。**
详见下「阶段 5 进展」。历史：4B verify 第二轮 14/14（4b-verify2.log，e2e
2040/2040 零 flaky）；4A verify 14/14；3B 权威验收通过。

## 阶段 5 进展（Lead 实时记录）

- **预置提交 27e904e**（8 文件）：①ai/src/types.ts 计划 8.2 逐字落地（oxfmt
  折叠联合类型为单行，语义不变）；②生成器 kind='ai' 根入口追加
  `export type * from './types'`（ui 不变，ai index.ts 经生成器再生成）；
  ③build ai externals 追加 markdown-it/shiki 正则（shiki 保持 dynamic import
  异步分包）；④catalog 锁版 markdown-it 15.2.1 / shiki 4.8.2，ai dependencies
  两者 + devDep @fit-internal/composables；⑤ADR-006 §3 补记修正（取消
  @types/markdown-it，v15 自带类型）。
- **预置门禁全绿**（v2/gate-logs/5-pre.log）：lint/typecheck 0 错、build:ai
  幂等×2、unit 868、package 48、treeshake 8、ui 包产物零变化；format:check
  首轮仅 types.ts 联合类型折叠差异，oxfmt 修正后复检通过。
- **5A worktree 就绪**：顶层 .worktrees/{a01,a02,d04}，分支 fit2/a01-markdown /
  fit2/a02-sender / fit2/d04-docs-ai，base=**27e904e**；依赖串行安装中
  （frozen-lockfile）。端口核查：netsh 排除区间仅 5357（已知），5A 全部端口
  5119-5121/5360-5362/5370-5372/preview5358 均安全。
- **新教训（入库）**：在 integration worktree 内用相对路径 `.worktrees/<id>`
  建 worktree 会嵌套到 integration/.worktrees/ 下——必须用绝对路径
  `H:/MyCodeSpace/FitUI/.worktrees/<id>`（本轮已 remove 重建纠正）。
- **5A 派发+开发完成（三代理均报 READY_FOR_REVIEW）**：
  - A01 tip **030bf8a**（6 提交）：FitAiMarkdown/FitAiBubble；自报 unit 908
    （ai 新增 40）、coverage 92.92/85.39/96.59/93.28、e2e 108/108（9×12）、
    a11y 14/14、visual 2 基准零漂移、build:ai 幂等（dist 保留 import("shiki")
    异步外置）、package 48、treeshake 8、ui dist sha256 前后一致。偏差：
    coverage 首轮 84.52<85 已补 19 例修复；jsdom Blob.stream 缺失仅单测桥接；
    画廊相对路径引 ai 源码（C01 先例）；shiki 用 codeToTokensBase+
    includeExplanation scope 映射（配色复用 C11 变量）；图片仅 http/https/
    相对地址；嵌套容器内代码块不高亮（流式块级模型边界）。
  - A02 tip **5e1ed85**（5 提交）：FitAiSender/FitAiPrompts；自报 unit 894
    （sender 17+prompts 9）、e2e 108/108、a11y 11、visual 2、build:ai 幂等、
    package 48、treeshake 8、ui/internal/config/锁文件零 diff。偏差：
    ConfigProvider 契约无 disabled 字段→显式 props 默认 false（未扩契约）；
    画廊相对路径引源码；图标组件内联 SVG（自包含决策）。
  - D04 tip **75f00f5**（4 提交）：ai-mock.ts+8 单测（TDD 红绿）、ai/index+
    installation 完善、d04.spec.ts 4 用例；自报 e2e 48/48→无 env 自检 4/4→
    docs 全量回归 216/216 零 flaky、unit 876、lint/format/typecheck/
    docs:build 全绿。关键：AI 搜索限定零配置改动（D01 已双侧 filter，D04
    验证补缺互斥方向）；e2e 数据驱动消费 docs-nav.json（空 nav 断言占位，
    A01/A02 合并后自动升级链接可达断言）。
- **Lead 磁盘核验通过（本轮）**：三分支提交链与声明一致、tracked 工作区干净
  （a01 余 4 个未跟踪 .sha 证据文件，无碍）、冻结文件（锁文件/catalog/
  playwright.config/internal/ui/app.vue/ai types.ts）零触碰；越界扫描：
  a01/a02 仅自建视觉基准 PNG（合法），D04 源码/测试全在 allowed_paths，
  唯一超范围是 11 个 gate-logs 证据归档（git add -f，只读日志，交评审定性）。
- **代理 ID**：A01 开发=0a948ca3-7b9e-4791-b25e-df6d0fde3520、
  A02 开发=d0a4fbf1-0cc0-4918-8611-65ce838c6c5a、
  D04 开发=871aef0f-1768-4521-9e11-a9d2979b3ac7。
- **Lead 复跑核验全绿（三 worktree 并行，日志 lead-{a01,a02,d04}-rerun.log）**：
  A01 unit 908/e2e 108（12 项目）/a11y 14/visual 2/package 48/treeshake 8/
  build:ai 幂等零 diff；A02 unit 894/e2e 108/a11y 11/visual 2/其余同；
  D04 unit 59 文件全过/docs 全量 216/216（15.1m 零 flaky）/package 48/
  treeshake 8。临时接线均 trap 还原，最终 tracked 干净。
- **独立评审×3（全新代理，均 ACCEPTED）**：
  - A01 0major/3minor（报告 0860257）：minor-1 流式 v-for :key=index 稳定 key；
    minor-2 bubble live region 条件插入；minor-3 parse.ts target 判定未过
    stripControlChars。10 条披露偏差全部可接受。评审代理=be61d7d4-398a-46da-976d-26566c4ad4bb。
  - A02 0major/1minor（837a326）：sender id prop setup 期捕获非响应式
    （与 ui/input C05 先例同构）。评审代理=3e3abf37-b29e-4004-81b3-78fbe37fd214。
  - D04 0major/1minor（753f69e）：docs ai/index.md:80 教学示例裸 setTimeout
    abort 后不清理（无实害）。专项定性：11 个 gate-logs 归档=可接受证据归档
    （D03/Q01 先例链）；ai-mock 在 allowed_paths 内、playground smoke+protocol
    11/11 不受影响；空 nav 占位断言合并后自动升级逻辑正确。
    评审代理=b491182f-cba2-416d-a5ec-56621c40cae8。
- **A01 minor 修复完成（resume 原开发代理，Lead 磁盘核验通过）**：
  fix 7e5c04b（6 文件：bubble.vue/test/css、parse.ts、link-target.test.ts、
  a01.spec.ts）+ 报告 6ef3e39，**最终 tip 6ef3e39**。minor-2 live region 常驻
  仅文本变更（is-empty 绝对定位视觉零影响）、minor-3 target 归一化口径。
  TDD 红 5 失败→绿；unit **912**（908+4）、a11y 14、e2e 18（2 项目）、
  visual 2 零漂移、build:ai 幂等、package 48/treeshake 8。markdown.vue 未触碰
  （minor-1 遵裁决）。冻结文件零 diff。
- **Lead 裁决遗留（新增）**：O-2=A02 minor-1 sender id prop 响应式，与
  ui/input 同构，阶段 6 统一裁决修复；O-3=A01 minor-1 稳定 key 留 A03
  （列表渲染归属方，写入 A03 任务卡）；O-4=D04 minor-1 教学示例计时器清理
  留 A03 示例落地一并修（写入 A03 任务卡）。D04 评审建议：gate-logs 证据
  归档例外制度化写入 AGENTS §7（Lead 待办）。
- **待合并最终 tip**：A01=**6ef3e39**、A02=**837a326**、D04=**753f69e**。
- **Lead 串行合并完成（本窗口）**：
  - A01 合并 **b447a02**（零冲突）→ 静态门禁全绿（5a-merge-a01.log：build:ai
    零 diff、lint/format/typecheck 0 错、unit **912/912**、package 48、
    treeshake 8）→ 永久接线 sections/a01 **93e0370** → 浏览器抽检全绿
    （5a-merge-a01-browser.log：e2e 108/108 6.0m、a11y 14/14、visual 2/2）。
  - AGENTS §7 证据归档例外制度化 + A03 任务卡补记 O-3/O-4（含 ai/index.md
    allowed_paths 增补）**12ce963**。
  - A02 合并 **9ea8cd7**（7 个 ai 生成产物冲突按预案 theirs+build:ai 重生成，
    4 组件入口齐全）→ 永久接线 sections/a02 **58b1484** → 门禁链全绿
    （5a-merge-a02.log：unit **938/938**、package 48、treeshake 8、build:ai
    零 diff；5a-merge-a02-browser.log：e2e 108/108 4.1m、a11y 11/11、visual 2/2）。
  - D04 合并 **4fe203d**（零冲突，预检文件交集为空）→ 门禁链全绿
    （5a-merge-d04.log：unit **946/946**、package 48、treeshake 8、docs:build ✓；
    5a-merge-d04-browser.log：d04+docs-sync **72/72** 5.1m）。
  - 整页基准判决 **9490461**：先删 4 张目标 PNG（旧版备份 Temp/fitui-5a-diff/
    old/）→ =missing 仅重生成 4 张 → visual **29/29**。逐行判决（diff.cjs）：
    gallery 14502→16702（+2200px a01/a02 分片），重叠区差异仅 3 带——
    y7417-7421/y7498-7502 已知 c05 亚像素漂移（同 4B 坐标）+y14486-14501
    新旧页面尾交接；playground 3173→3489（+316px），差异带 y3115-3168 为
    "暂无示例"占位→11 条 AI 示例链接（bubble3/markdown4/prompts2/sender2）。
    目视裁剪（crop.cjs）确认无回归。
  - worktree 回收：git worktree remove --force 管理条目已注销（残留目录
    ACL 预期内）+prune；残留清理 Temp/fitui-5a-cleanup.cmd 后台 ncinwycetn
    **已完成（CLEANUP_DONE exit 0），磁盘核验 .worktrees/ 仅剩 c08（inert）
    +integration，git worktree list 仅主区+integration**。
  - 5B 端口预核查 ✓（netsh 排除区间仅 5357+50000 以上高位段）：A03
    5122/5363/5373、D05 5123/5364/5374 preview5359、Q02 5124/5365/5375 全可用。
    分支存档 fit2/a01-markdown@6ef3e39 / fit2/a02-sender@837a326 /
    fit2/d04-docs-ai@753f69e。
  - **全量 verify 首轮 jwmmhnuaip 失败（5a-verify.log，VERIFY_EXIT=1）**：
    前 10 门禁 PASS（lint/format/typecheck/unit 946/build:ui/build:ai/
    package 48/treeshake 8/probe:build/playground:build），**docs:build
    FAIL**——rolldown 创建 dist\assets「拒绝访问 os error 5」。定性：
    dist 下 ai/assets/changelog/components 四子目录 ACL 损坏（普通/沙箱
    令牌均拒读拒删，与 c08 残留同构；takeown 非提权无权属），**非代码回归**。
  - **ACL 修复闭环（用户批准 UAC 提权）**：Temp/fitui-dist-fix.ps1
    （takeown /r + icacls /reset + grant F + rmdir）提权执行 DIST_REMOVED_OK
    → docs:build 单独复跑 **exit 0（6.69s，5a-docsbuild-fix.log）**。
    修复脚本与日志留 Temp/fitui-dist-{fix.ps1,fix.log,probe.ps1}。
  - **全量 verify 第二轮 rgfotviugl 通过（5a-verify2.log，VERIFY_EXIT=0，
    14/14 PASS）**：unit **946/946**（66 文件）、package 48、treeshake 8、
    **e2e 2304/2304（1.6h 零 flaky）**、visual **29/29**、a11y **196/196**。
    **5A 正式验收通过**。通知中 sandbox 字体告警为命令后置检查噪音，
    与 verify 结果无关（日志与 VERIFY_EXIT 为准）。
  - **新教训（入库）**：docs dist 子目录可能突发 ACL 损坏致 docs:build
    os error 5——普通/沙箱令牌均无权属时须 UAC 提权 takeown+icacls /reset
    后删除；先单独复跑 docs:build 确认再全量重跑。
- **5B 启动**：worktree a03/d05 base=**fd92a40**，分支 fit2/a03-chat /
  fit2/d05-theme-editor；依赖安装闭环（INSTALL_a03/d05_EXIT=0，wghjhdpngz）。
  端口 A03 5122/5363/5373、D05 5123/5364/5374 preview5359、Q02
  5124/5365/5375（netsh 预核查 ✓）。
- **5B 开发完成（两代理均 READY_FOR_REVIEW，Lead 磁盘核验通过）**：
  - **A03 tip a57788a**（6 提交：TDD 单测 45245c2→组件 bb2453f→文档/画廊
    1754eb9→O-4 修复 0f4f88c→e2e/a11y/visual 1122fe3→报告 a57788a）。
    自报 unit **969**（69 文件，+23：bubble-list 9/chat 8/full-chat 6）、
    e2e **120**（10×3×4）、a11y **11**、visual **2**、build:ai 幂等×2、
    package 48、treeshake 8、docs:build ✓。O-3 稳定 key 节点身份断言
    （bubble-list.test.ts:66）、O-4 abort-aware delay（index.md 仅该示例
    +20/-1，full-chat.test.ts:124 getTimerCount()===0）。偏差：e2e 瞬态
    断言改页内 MutationObserver 状态序列+50ms 密集轮询（streaming 窗口
    ~370ms，toHaveText 500ms 退避跳过；断言更严格非放松）；gate-logs
    按 §7 入库；清理 v2/nul 垃圾文件。开发代理=4fb5e256-d175-461d-b2ff-3bbbf809ad59。
  - **D05 tip f98c898**（1 提交 22 文件 +1971/-7）：theme-editor/
    {theme-model.ts,ThemeEditor.vue,theme-editor.css}+index.ts 注册+
    editor.md 替换占位；五预览 core/{button,input,card,dialog,table}/basic；
    重置/复制降级/导出 fit-theme-<mode>.css。自报 unit **965**（67 文件，
    +19 TDD）、docs:build ✓（14.5s）、e2e 全矩阵 **324/324**（d05 9+docs
    回归×12 项目，25.2m）。偏差（待评审定性+Lead 裁决）：①demo:update-theme
    载荷仅{theme}，变量集经既有 demo:update-props 的 style attrs 下发
    （未新造事件/未改协议源码）；②size 仅写 --fit-control-height-md，
    sm/lg 档不体现（页面已说明）；③Teleport 浮层仅经 primaryColor 继承
    品牌四变量；④测试侧 Chromium quirk 稳定化（剪贴板行尾归一化+视口外
    iframe 节流禁过渡注入）；⑤明暗单向同步站点→编辑器。
    开发代理=921fa7b6-37b9-4c6b-9251-217b206de15a。
  - **Lead 磁盘核验**：两分支提交链与声明一致、tracked 干净、冻结文件
    （锁文件/catalog/playwright.config/internal/ui/ai types/app.vue；
    D05 另核 ai/shared/theme 包）零 diff、改动全在 allowed_paths
    （gate-logs 证据归档按 §7 合法）。
- **Lead 复跑核验全绿（两 worktree 并行，日志 lead-{a03,d05}-rerun.log）**：
  A03 lint/format/typecheck 0 错、unit **969/969**（69 文件）、build:ai×2 幂等
  零 diff、package 48、treeshake 8、e2e **120/120**（6.2m）、a11y 11、visual 2；
  D05 lint/format/typecheck 0 错、定向单测 **19/19**、docs:build ✓、e2e
  **348/348**（27.4m，=324 docs 矩阵+24 docs-sync 回归）。两 worktree 接线均
  trap 还原、tracked 干净、端口无残留。脚本 Temp/fitui-5b-lead/run-{a03,d05}.sh。
- **A03 独立评审 ACCEPTED（全新代理 07a09ee0-f7af-41fb-8eea-777275b650df，
  报告提交 b29833c，A03 最终 tip=b29833c）**：0 major/1 minor。minor-1=
  gate-logs .sha 哈希清单超 §7「*.log」字面范围（精神合规）——Lead 直修：
  AGENTS §7 措辞扩展涵盖 *.sha（integration 本提交）。独立复跑：定向单测
  23/23、e2e 120/120（6.1m）、a11y 11、visual 2 零漂移。偏差定性：e2e
  MutationObserver 状态序列+50ms 轮询=更严格非放松，接受。O-3/O-4 核验通过。
- **D05 独立评审 ACCEPTED（全新代理 24552e70-d0e2-4996-abd3-bf200410c515，
  报告提交 9149d44）**：0 major/4 minor。五项偏差全部可接受（①update-props
  style 下发协议合法+程序合规，需 Lead 追认；②size 仅 md 档=冻结协议下最小
  实现；③Teleport 仅品牌四变量=既有 teleportProps 行为；④测试侧 quirk 稳定化
  断言未放松；⑤单向同步=SSR 水合一致性合理边界）。独立复跑：定向单测 19、
  docs:build ✓、e2e d05 全矩阵 108/108（9.8m）、lint/format/typecheck 0 错。
- **D05 minor 修复完成（resume 原开发代理，Lead 磁盘核验通过）**：fix
  **15cb88b**（4 文件 +92/-50：blob 卸载即 revoke、editor.md 措辞精确化——
  显式 md 仍读 md 变量会随调整变化/显式 sm/lg 不受影响、git rm d05-diag.log
  诊断 dump、报告追加评审修复节+红证据缺口披露）。复跑：单测 19、docs:build ✓、
  复制导出定向 36/36、d05 全矩阵 108/108（9.6m）。冻结文件零 diff。
  minor-4 红证据缺口=披露不补造（绿经 Lead+评审双独立复跑证实）。
- **Lead 追认（ADR-006 §6 补记已落盘）**：D05 偏差①②③处置接受；隐式单根
  fallthrough 约定为长期风险，未来可考虑协议扩展，本期不做。
- **待合并最终 tip**：A03=**b29833c**、D05=**15cb88b**。A03 minor-1（.sha
  超 §7 字面）已由 Lead AGENTS §7 措辞扩展闭环（2a7eb33）。
- **下一步（按序）**：④串行合并 **A03 先**（Q02 依赖，--no-ff）→静态门禁→
  永久接线 sections/a03→浏览器抽检→D05 合并→门禁→整页基准=missing 判决
  （先删目标 PNG 备份旧版）→全量 verify（14 门禁，e2e 预期 2532=2304+120+108，
  无 env）→⑤**Q02 派发**（A03 合并后，5124/5365/5375，base=届时 tip，
  任务卡 tasks/Q02.md）同流程→⑥阶段 6 Q03/Q04/R01+I06。
- **Lead 串行合并完成（5B）**：
  - A03 合并 **f459d48**（**零冲突**——预期生成产物冲突未出现：integration
    自 base fd92a40 后仅 docs 提交，与 ai 生成产物无交集）→静态门禁全绿
    （5b-merge-a03.log：lint/format/typecheck 0 错、unit **969/969**（69 文件）、
    build:ai×2 幂等零 diff、package 48、treeshake 8）→永久接线 sections/a03
    **01c1961**（A02 之后，oxfmt 通过）→浏览器抽检全绿（5b-merge-a03-browser.log：
    e2e **120/120**（5.2m）、a11y 11、visual 2，默认端口无 env）。
  - D05 合并 **b5f8a96**（零冲突，预检文件交集为空）→门禁链全绿
    （5b-merge-d05.log：unit **988/988**（70 文件）、package 48、treeshake 8、
    build:ai 幂等、docs:build ✓、e2e d05+docs-sync **132/132**（9.6m））。
  - 整页基准判决 **251efd8**：先删 4 张 PNG（旧版备份 Temp/fitui-5b-diff/old/）
    → =missing 仅重生成 4 张（5/5 通过）→ diff 判决：gallery 16702→17864
    （+1162px a03 分片），重叠区仅 1 带 y16686-16701=旧页尾 padding→新分片
    起始交接（本轮 c05 亚像素漂移未出现）；playground 3489→3617（+128px），
    12 段差异均为 AI 示例链接 11→13 条（+bubble-list/basic+follow、
    chat/basic+full-chat），既有链接相对顺序不变。目视裁剪（crop.cjs 5B 坐标）
    确认零回归。脚本 Temp/fitui-5b-diff/{diff,crop}.cjs。
  - **全量 verify 通过（5b-verify.log，VERIFY_EXIT=0，14/14 PASS）**：
    unit 988、package 48、treeshake 8、**e2e 2532/2532（1.6h 零 flaky）**、
    visual 31、a11y 207。**5B A03/D05 正式验收通过**。落盘 c062eb9。
    worktree 回收完成：.worktrees/ 仅剩 c08（inert）+integration+q02。
    分支存档 fit2/a03-chat@b29833c、fit2/d05-theme-editor@15cb88b。
- **Q02 预置+派发+开发完成（READY_FOR_REVIEW，Lead 磁盘核验通过）**：
  worktree q02 base=**c062eb9**，依赖 frozen-lockfile 安装 ✓，端口
  5124/5365/5375 空闲预核查 ✓。**Q02 tip 3fe78ab**（4 提交：e2e c8ddb39→
  a11y 0ea567d→treeshake 2711789→报告+日志 3fe78ab）。自报 e2e ai
  **156/156**（13 用例×12 项目，8.1m）、a11y ai **5/5**、treeshake
  **11/11**（既有 matrix 8+新增 ai-isolation 3）、lint/format/typecheck
  0 错。**无产品缺陷**。偏差：①测试侧修正两处（.nth(-2) 定位/Set 直接
  迭代）；②treeshake 新增文件内 install 预算 400s/用例 480s（Windows
  shiki 硬链接落盘慢，首跑失败留证 q02-treeshake-dev.log）；③pnpm pack
  确认 catalog: 替换为 markdown-it 15.2.1/shiki 4.8.2。磁盘核验：提交链
  一致、tracked 干净、冻结文件零 diff、越界扫描零（19 文件 +1435 全新增，
  gate-logs q02-* 按 §7 入库）。开发代理=b216083a-4232-49c5-91da-fc13db56cfe9。
- **Lead 复跑全绿（lead-q02-rerun.log，mwwrfqaliu）**：lint/format/
  typecheck 0 错、unit **988/988**（70 文件）、build:ui/ai ✓ tracked 零
  变化、package 48、treeshake **11/11**、e2e ai **156/156**（8.1m）、
  a11y **5/5**、端口无残留。与自报完全一致。脚本
  Temp/fitui-5b-lead/run-q02.sh。
- **Q02 独立评审 ACCEPTED（全新代理 e51483b8-664d-4352-94a8-94fb51902893，
  报告提交 36aff09，Q02 最终 tip=36aff09）**：0 major/4 minor 全观察级。
  独立复跑：静态三门禁 0 错、treeshake 11（274s 全新安装场景 A 实测 212s
  佐证 400s 预算必要性）、e2e 156（8.2m）、a11y 5。关键核实：clock t400
  精确累积文本真证逐段渲染；dangling>0 阳性对照防假通过；shiki 零请求+
  阳性对照；axe 冻结流保留真实 streaming DOM 不掩盖违规；treeshake
  entry/async 划分正确；覆盖映射 13.4/13.6/13.8 真实成立；零越界。
  **Lead 裁决：4 minor 全部可接受无需修复**（①追踪器仅 setTimeout=当前
  演示充分，演进时扩展；②URL 子串断言有阳性对照；③日志空白=逐字证据
  先例；④ai-mock 未直接消费=ADR-006 §4 示例内联契约，覆盖意图达成）。
  评审提交范围核验：仅报告+4 日志，冻结文件零 diff。
- **Q02 合并 306eb85（零冲突，24 文件 +1812 全新增）**→合并门禁全绿
  （5b-merge-q02.log：lint/format/typecheck 0 错、unit **988/988**、
  build:ai×2 幂等零 diff、package 48、treeshake **11/11**、**无 env
  默认端口** e2e ai **156/156**（8.0m）+a11y **5/5**——Q02 spec 默认端口
  对齐确认，Q01 错配问题未复发）。Q02 纯测试零应用改动→整页视觉基准
  不受影响，无需基准重判决。脚本 Temp/fitui-5b-lead/merge-q02-gates.sh。
- **5B 正式验收通过（Q02 全量 verify，5b-q02-verify.log，VERIFY_EXIT=0，
  14/14 PASS）**：unit **988/988**（70 文件）、package 48、treeshake 11、
  **e2e 2688/2688（1.8h 零 flaky）**、visual **31/31**、a11y **212/212**。
  q02 worktree 已回收（remove --force+Temp/fitui-6-cleanup.cmd 残留清理
  CLEANUP_DONE+prune），分支存档 fit2/q02-ai-test@**36aff09**。
- **阶段 6 预置进行中（Lead 直修，本窗口）**：
  - **O-1 修复**（form-item.vue）：引入 errorRule 错误来源追踪——trigger
    过滤校验通过仅清除来自本次 active 规则集的错误；全量校验/resetField/
    clearValidate 仍全清；外部 error prop 来源不被过滤校验清除。
  - **O-2 修复**（ui/input/input.vue + ai/sender/sender.vue）：生成 id 作
    fallback，inputId 改 computed 响应式；sender errorId/statusId 连带
    computed（label for/aria-describedby 联动）。
  - **TDD**：红测 4 失败确认（input 1/sender 1/form-item 2）→修复→定向绿
    95/95（含 form 全量回归）。
  - **changesets 预装**：v2 devDeps 加 @changesets/cli catalog:（3.2.0
    冻结版已在 catalog）+pnpm install --no-frozen-lockfile 锁文件更新，
    changeset --version ✓。
  - **静态门禁全绿**（gate-logs/6-pre.log，STATIC_FAIL=0）：changeset 版本/
    lint/format/typecheck 0 错、unit **992/992**（988+4）、build:ui/ai ✓、
    package 48、treeshake 11。改动面仅 8 文件（3 源码+3 测试+package.json+
    锁文件），dist 未跟踪零状态噪音。
  - **浏览器回归全绿**（6-pre-browser.log，BROWSER_FAIL=0）：e2e
    **576/576（24.5m 零 flaky）**（c04/c05/a02+form-input/overlay-form
    ×12 项目）+a11y **55/55**（c04/c05/a02）。沙箱外、无 env 默认端口
    5303/5310。脚本 Temp/fitui-6-pre/{static,browser}.sh。
  - **下一步按序**：预置 base 提交（含本 PROGRESS/HANDOFF 更新）→建
    q03/q04/r01 worktree（绝对路径！）装依赖（沙箱外串行 frozen-lockfile）
    →前台 3 并行派发（端口 Q03 5125/5366/5376、Q04 5126/5367/5377、
    R01 5127/5368/5378，netsh 预核查 ✓ 排除区间仅 5357）→同流程核验
    评审合并→I06 最终集成/候选 tarball/交付报告。
- **阶段 6 预研结论**：任务卡 Q03/Q04/R01 就绪；benchmark 骨架 ✓、
  test:perf=pending.mjs 待 Q03 接线；Q03 补 treeshake C11 fixture（13.8
  十行矩阵）；Q04 画廊 q04 分片合并后 Lead 接线 app.vue；R01 版本线立案
  （fit-ai 2.0.0-alpha.0 vs 计划 16.2 的 1.0.0 线）+icons 决策建议交 Lead
  裁决，禁 R01 改两包 version。
- **阶段 6 预置提交完成**：fix **05cbaa1**（O-1/O-2，6 文件）→chore
  **155b0f2**（changesets 预装）→docs **d7f5e09**（门禁落盘+6-pre*.log）。
  三 worktree base=d7f5e09，WORKTREE×3+INSTALL×3 EXIT=0（6-prep.log）。
- **阶段 6 开发完成（三代理均 READY_FOR_REVIEW，Lead 磁盘核验待做）**：
  - **Q03 tip df48cc4**（4 提交，56 文件 +3108/-210）：benchmark 8 场景+
    legacy 6 场景采集、test:perf 接线（package.json 仅该行）、perf 守卫
    3/3、treeshake **29/29**（matrix 8+ai-isolation 3+real-matrix 10+
    size-audit 8）、package 48、unit 992。v2 中位数 ms：button-mount 14.0/
    button-update 15.3/input-update 7.9/table-render 68.5/table-sort 110.7/
    bubble-list 46.9/streaming 42.5/dialog-cycle 4.4。立案 **PERF-01**
    （table-sort 110.7 vs 1.x 69.3 +60%，待 Lead 裁决）+OBS-01~03。偏差
    8 项（报告§8：icons 无子路径→内联等价、C11 口径修正、legacy VDOM
    harness、streaming 确定性片段、内存量化、环境性重跑、results/不提交、
    不宣称 Vapor 提升）。开发代理=6566b15e-71a6-4e9b-8a3f-b09bac582c3a。
  - **Q04 tip 8834cd2**（4 提交）：a11y **284 过/10 败**（D1×6+D2×2+D3×2
    立案保持红，既有 212 全回归）、visual **59/0**（既有 36 SHA 零变化）、
    mobile **31 过/5 败**（D5×2 webkit+D6×3 立案保持红）、unit 992/
    package 48/treeshake 11。**缺陷 D1-D6 待 Lead 修**：D1 serious
    FitProgress role=progressbar 无可访问名称；D2 serious docs 首页 hero
    按钮对比度 2.48；D3 serious docs light 表格内联 code 对比度 4.49；
    D4 serious docs 演示壳 loading 占位对比度 3.1/3.19（稳定态口径不计红）；
    D5 major use-outside-close.ts:29 仅监听 click，WebKit 触控 tap 非交互
    元素不合成 click→Select/Dropdown 外部收起失效；D6 major FitTable auto
    布局列宽被压缩，窄视口横向滚动永不生效。偏差：docs preview 自取端口
    5379、视觉状态基准复用既有分片**未新增画廊分片（无需 app.vue 接线）**、
    mobile 非 390 视口设计性跳过。开发代理=17413a25-c0e6-4150-865f-81336227708f。
  - **R01 tip d2d8c79**（2 提交）：migration.md 14 行映射+43 导出覆盖
    （e2e 断言恰 43 行）、**BC-01~62 共 62 项**（与 Q01 矩阵差异 13 条列
    §五待 Lead，含 C02 progress/C03 skeleton 2 条改判建议+textarea
    maxlength 决策）、changeset status exit 0（两包→2.0.0-alpha.1，fit-ai
    线待裁决）、docs 域 e2e **372/372**（31 spec×12，27.4m）、unit 992/
    docs:build ✓。待裁决：fit-ai 版本线对齐方案（报告§5.2）、icons 维持
    自备 FitIconData 建议（§5.3，1.x 实测 193 名→UnoCSS 类映射）。
    开发代理=09a2b496-6d29-423d-b5fe-1f75e274a565。
  - **下一步按序**：①Lead 磁盘核验（提交链/tracked 干净/冻结零 diff/
    allowed_paths；Q04 端口 5379 偏差定性）→②Lead 复跑关键门禁→③全新
    独立评审×3（禁 resume 开发代理评审）→④修复（minor resume 开发代理
    或 Lead 直修；**D1-D6 源码缺陷 Lead 直修或派修复，修后 Q04 红测转绿，
    合并前必须闭环**）→⑤串行 --no-ff 合并（Q03→Q04→R01，预检交集）+
    门禁+全量 verify→⑥I06。PERF-01/BC 差异 13/版本线/icons 裁决落 I06。

## 历史阶段状态（4B 及以前）

**阶段 4B 合并完成，verify 首轮 12/14→端口错配已修→第二轮后台运行中**：
C11→D03→Q01 串行 --no-ff 合并（6068412/e6af45a/218036d），画廊接线 f4160ac，
FitEmpty JSDoc 5149760，整页基准判决 21cd123。unit 826/826、visual 25/25。
**verify 首轮（4b-verify.log）12/14 PASS，仅 test:e2e 失败**：Q01 新增
docs-sync.spec.ts 场景 14/15 共 24 条（2×12 项目）确定性失败——DEMO_BASE
默认 5338（Q01 开发端口）≠ webServer 默认 5303，Q01 开发期显式注入
FIT_TEST_PORT=5338 掩盖错配，verify 无 env 时 iframe 指向无服务端口。
**Lead 集成修正 28a8058**（默认对齐 5303+注释），verify 同等条件定向复跑
**24/24 全绿**（4b-docs-sync-fix.log，2.5m）。
**4B 验收通过（verify 第二轮 4b-verify2.log，VERIFY_EXIT=0，14/14 PASS）**：
unit **868/868**、package 48、treeshake 8、**e2e 2040/2040（1.2h 零 flaky）**、
visual 25/25、a11y 171/171。
worktree 回收完成：.worktrees/ 仅剩 c08（inert）+integration，prune 已执行。
**下一步：阶段 5 预置（方案见下）→5A 派发。**
历史：4A verify 14/14（4a-verify.log）；3B 权威验收通过（C05 67a95ac /
C06 1c10cf6 / C08 9bfb392，门禁 e2e 1320 + a11y 92 + visual 17；unit 562）。
历史：3B 权威验收通过（C05 67a95ac / C06 1c10cf6 / C08 9bfb392，接线
1ef2c52/d2c4222/1ecf3d7，a11y 竞态修正 7cefdb6，基准重生成 30c33dd；
门禁 e2e 1320/1320 + a11y 92/92 + visual 17/17；verify 14/14 PASS；unit 562）。

## 阶段 4B 进展（Lead 实时记录）

- **开发+Lead 磁盘核验通过**：C11 tip c25cf88（7 提交，静态 11 步全绿 unit 822、
  浏览器 e2e c11 120/120 + a11y 18/18 + visual 2/2）；D03 tip 193519c（8 提交，
  unit 811、docs e2e 168/168、coverage 33+2pending+0missing、check:api 仅 1 条
  实现侧差异 FitEmpty.imageSize JSDoc）；Q01 tip 7121f3d（9 提交，矩阵
  332=315+17 待 C11、e2e 1847/1flaky 根因闭环、a11y 153、globalSetup
  filteredProjects 门控修复 89a7eac、docs 受控计时 10.3m→6.6m -36%）。
  三任务锁文件/根配置/internal 零触碰；Q01 playwright.config.ts 仅 globalSetup
  字段（预批准）。日志在各 worktree v2/gate-logs/。
- **独立评审（全新代理）**：C11 NEEDS_FIXES 1major/2minor（911b37c）——
  major=select.vue onKeydown 无 IME 组合期守卫（组合期 Enter 误选中+Esc 关浮层，
  浏览器实证）；minor=highlight import 无 .catch、treeshake matrix 无 C11 fixture
  （替代证据认可）。D03 ACCEPTED 0major/4minor（3f702e0，文档/观察级）。
  Q01 ACCEPTED 0major/3minor（551b62e，文档级）。
- **评审修复完成（Lead 磁盘复核全绿）**：C11 tip **a4cbd07**（4 提交：TDD 红
  8562734→绿 f544d03，onKeydown+Esc 栈双守卫 isComposing、highlight .catch 降级；
  浏览器 IME 回归 ok、unit 56/56 定向、画廊接线后 e2e 11/11+a11y 18/18；冻结
  文件零 diff）。D03 tip **f0201ce**（4minor：措辞勘误/超时日志复现归档/局限
  注释/缺列单测，unit 37/37 定向）。Q01 tip **f157782**（3minor 文档勘误+O3
  证据摘录归档）。
- **C11 合并后补缺完成**：Q01 tip **0dd8cf2**（17 条矩阵落定：Select 13=等价10/
  改名2/破坏替代1【G-3 clearable 常驻→悬停】；CodeBlock 4=等价1/改名1/破坏替代2
  【theme prop 移除→data-fit-theme】；332/332 全闭环+43 导出重核；场景4
  Form×Input×Select 混合表单补完 form-input.spec.ts:108，Lead 复跑 5/5）。
  D03 tip **7350022**（无参 coverage 35/35=100% exit 0；check:api 仅既定 1 条，
  Lead 已修 FitEmpty JSDoc 5149760 归零）。
- **串行合并+判决完成**：C11 6068412（零冲突）→接线 f4160ac→D03 e6af45a（零
  冲突）→Q01 218036d（docs.spec.ts 1 冲突：采 Q01 globalSetup 架构+保留 D03
  test.setTimeout(240s) 钩子预算，docs e2e 14/14 复核）→整页基准 21cd123
  （=missing 仅补 4 张：gallery +790px c11 分片、playground +192px 示例索引；
  重叠区仅 4A 已知 c05 亚像素漂移 y7417/7501；目视裁剪确认无回归；判决脚本
  Temp/fitui-4b-diff/）。
- **待办**：①阶段 5 预置
  （ai/types.ts+生成器 ai 根类型导出+build ai externals+markdown-it/shiki
  锁版+ADR-006§3 补记）→5A 派发 A01/A02/D04→5B 派发 A03/D05/Q02。
- **阶段 5 预研结论（Lead，npm view 实测 2026-12-25）**：markdown-it **15.2.1**
  （自带类型 dist/markdown-it.d.mts，**不装 @types/markdown-it**——14.2.0 是
  v14 类型会错配，ADR-006§3 补记修正）、shiki **4.8.2**（engines node>=20 ✓）；
  两者入 catalog 统一引用，仅 ai 包 dependencies；ai 补
  @fit-internal/composables devDep（对齐 ui）。生成器改动点：
  internal/generators/src/index.ts indexLines（kind='ai' 追加
  `export type * from './types'`）；build externals 改动点：
  internal/build/src/index.ts rolldownOptions.external（ai 追加
  markdown-it/shiki）。build:ai 已先跑生成器（bin/build.mjs），幂等天然纳入。
- **新教训（入库）**：新增 e2e 引用 webServer 端口的默认值必须与
  internal/testing config 默认值（FIT_TEST_PORT ?? 5303）一致，且须在
  **无 env 注入条件**下自测一轮——开发期显式注入端口会掩盖默认值错配。
- **代理 ID**：C11 开发=c8d560cc-2e04-4ce8-ac00-fd81989913b1、
  C11 评审=8c9d5811-2797-4ea1-9e71-4e5451e2779a；
  D03 开发=1a4acf81-118c-4e53-9565-b03df584c0ce、
  D03 评审=818693db-1f10-4c7d-8355-eb6b0833b904；
  Q01 开发=11aaa04d-5bfc-495a-b190-60e140a92dff、
  Q01 评审=d92e5ed6-d381-420e-a9e0-82e007081d02。
- **教训**：前台代理两次提前收工留"后台跑着"——磁盘核验发现后台已跑完，
  resume 消费日志即可禁盲目重跑；D03 预览 5357 被 http.sys 保留→5356；
  Playwright 1.66 globalSetup 须用 config.filteredProjects（非 projects）。
- **遗留交 Lead**：FitEmpty.imageSize JSDoc 已修（5149760）；O-1 form-item 跨
  trigger 错误清除判决；G-2 纯移除能力+G-3（clearable 悬停/theme prop 移除）
  R01 披露；treeshake C11 fixture 集成期补（评审认可替代证据）。

## 阶段 4A 进展（Lead 实时记录）

- **C07（fit2/c07-popup）待合并**：开发 13 提交 tip 2eb3534 → 独立评审
  ACCEPTED（0 major/2 minor，报告提交 3a3a5b7）→ minor 修复 tip **84e1030**
  （仅 4 md：三页补 Exposes 节 + dropdown.md 触发器非交互约束警示 + 报告勘误）。
  Lead 全量复跑亲验：静态全绿（lint 0/0、format ✓、typecheck ✓、unit 616/616、
  build:ui 幂等、package 48/48、treeshake 8/8、docs:build ✓）+ 浏览器全绿
  （e2e 132/132、a11y 27/27、visual 2/2，临时接线后已还原）。
  范围核验：overlay/index.ts 零改动（仅新增 position.ts+测试）、基准仅 c07 两张、
  app.vue 不在提交链。gate-logs/lead-c07-{static,browser}.log 在磁盘。
- **C09（fit2/c09-table）核验中**：10 提交 tip **62fa5ac**（含交付报告，37 条
  迁移对照/10 条破坏性变更/benchmark 三轮实测）。开发代理首轮提前收工（报告草稿
  未提交、声称的后台二轮进程已消失），resume 后补完二轮并.commit。
  Lead 静态复跑全绿：lint 0/0、format ✓、typecheck ✓、unit 630/630（46 文件）、
  build:ui 幂等、package 48/48、treeshake 8/8、docs:build ✓。浏览器复跑全绿：
  e2e 84/84（3.1m）、a11y 14/14、visual 2/2（5334/5344，临时接线已还原，
  工作区干净，gate-logs/lead-c09-browser.log）。范围核验：43 文件全在
  allowed_paths；benchmark 全部新增文件
  （run-table.mjs/table.html/table-entry.ts/scenarios 三件）、基准仅 c09 两张。
  偏差披露：全局 Branch 82.39%<85 为基线遗留（C09 目录达标）；benchmark sort
  P95 离群疑 GC（中位数稳定 ~79-82ms）；pnpm test:e2e 位置参数过滤不生效须
  --filter exec playwright 过滤（教训入库）。
- **C09 评审与修复（完结，ACCEPTED 待合并）**：独立评审（全新代理
  f32bae51）NEEDS_FIXES 1 major/7 minor（报告 3b90f59）：major=排序仅按钮触发
  破坏旧 th 整格契约且未披露。resume 原开发代理修复 5 提交 tip **deb24ff**
  （th 整格排序恢复+按钮 stop 防双发、jumper Enter 双发修复、index 列插槽恢复、
  reactive 源断言、spanMethod 每格一次、报告勘误 4 处）。Lead 全量复跑亲验全绿：
  lint/format/typecheck 0 错、unit 634/634、build:ui 幂等、package 48、treeshake 8、
  docs:build ✓、e2e 84/84、a11y 14/14、visual 2/2（基准未变）。
  gate-logs/lead-c09-fix.log。范围核验 11 文件全在 allowed_paths。
  新教训：test:package 与 treeshake 并行会竞争 build-probe 产物，须串行。
- **C10（fit2/c10-nav）开发完成，评审中**：首派 a780d439 污染弃用；重派
  launch 5300002 实际执行但**中途死亡**（磁盘 18:40 后 5h 无活动、无 playwright
  进程、无完成通知、ID 未知无法 resume）——接管代理 68982776 从磁盘现状续做
  完成：8 提交 tip **08c5f7e**（3 功能 + 50c54d3 三缺陷修复 + cfedbf3 浏览器
  验证 + 文档 + 报告两轮）。自报 unit 640、e2e 156/156、a11y 20/20、visual 2/2、
  package 48、treeshake 8；20 条迁移对照 11 等价/9 破坏性+4 全局披露。
  Lead 范围核验：57 文件全在 allowed_paths、app.vue 零提交、工作区干净。
  新教训：后台代理可能中途死亡且无通知——长时间无磁盘活动+无进程即判死，
  派接管代理从磁盘续做（禁盲目重跑覆盖）。
- **C10 评审与修复（完结，待 Lead 终验）**：独立评审（全新代理 1e11b1fd）
  ACCEPTED 0 major/6 minor（报告 b5b45fd，抽查 unit 78/e2e 13/a11y 20/visual 2
  全绿，20 条对照逐条实证无假等价）。resume 接管代理修复 3 提交 tip **ddfc754**
  （折叠态 open 守卫、下拉层级经 nextZIndex、注销风格统一、报告披露补全
  defaultActive/ellipsis/icon 三项、tabs#8 定性不适用）。自报 unit 642、
  e2e 定向 26/26、a11y 20、visual 2 基准零改动。Lead 范围核验 7 文件全在
  allowed_paths。**Lead 全量复跑亲验全绿**：lint/format/typecheck 0 错、
  unit 642/642（47 文件）、build:ui 幂等、package 48、treeshake 8、docs:build ✓、
  e2e 156/156（4.4m 全矩阵）、a11y 20/20、visual 2/2（基准零改动）。
  app.vue 已还原、工作区干净。gate-logs/lead-c10.log。
- **4A 串行合并进行中**：C07 已合并 **cbe4f88**（--no-ff 零冲突，53 文件
  +4833 行；integration 自 6236839 后仅 docs 提交故无生成产物冲突）。
  待：接线 c07 → 合并 C09（预期生成产物冲突，theirs+重生成）→ 接线 c09 →
  合并 C10 → 接线 c10 → 整页基准重生成判决 → 门禁+verify → 回收。
- 代理 ID 补记：C09 评审=f32bae51-b479-4584-8ee3-38149e9a6807、
  C10 接管开发=68982776-e775-4000-85b2-ca59f1910b5f、
  C10 评审=1e11b1fd-16d0-4aad-9eca-b8ddfd82f1a3。
- 代理 ID：C07 开发=96fa249e-5450-485f-919f-bb9e538f6214、
  C07 评审=96554cec-c218-4240-ad42-b3db0dc3d294、
  C09 开发=53c18033-3e6d-420d-8602-0058f67602a8、
  C10 首派（弃用）=a780d439-8760-430b-b858-aae064f06072。
- 本窗口教训：①前台代理可能提前收工留下"后台复跑中"声明——进程随代理终止消失，
  必须磁盘核验+resume 补完；②launch 5300002 可能实际执行，重派前必查磁盘提交。
- **4A 串行合并+接线+基准重生成完成（Lead）**：C07 cbe4f88→接线 7d1c934（unit 616）；
  C09 6c5a55a（6 生成产物冲突 theirs+build:ui 重生成，增量恰 FitPagination/FitTable
  2 条目零丢失）→接线 499ac63（unit 688）；C10 14bc595（7 冲突同法，增量恰
  FitBreadcrumb/FitMenu/FitTabs 3 条目，33 组件）→接线 06c0059（unit 768）。
- **C07 inline 视口夹取缺陷（Lead 整页验收发现，真实组件缺陷）**：use-floating 对
  inline(teleport=false) 误用 computePosition 视口夹取——锚在折叠线下方（整页画廊
  c07 锚 y≈9081>视口 900）时先夹取再减锚原点得巨大负 top（实测 -8074.95px），浮层飞
  整页页顶。C07 自身基准因 locator 截图先滚入视口掩盖。resume C07 开发代理 TDD 修复
  f9251df（74ad7c8 修复+回归测试、f9251df 报告勘误）：computePosition 增可选第 6 参
  options.clampToViewport（默认 true 保契约），inline 传 false 跳过 flip+夹取；
  teleport 不变。回归测试修复前 FAIL（top=-8215px）→PASS（top=-34px）；unit 618（c07
  worktree）/770（integration）。Lead 合并 1540a1e 零冲突。
  **ADR-005 契约扩展已补记（8e66a7d，第 8 节第 4 条）**。
- **基准重生成判决 073acad**：先删 c07 明暗+整页 4 共 6 PNG，--update-snapshots=missing
  只补缺（23 passed，仅 6 变更，组件分片基准未动=匹配）。像素判决：整页 gallery 顶部
  飞页顶伪影消除；重叠区差异仅中部 11px（c05 textarea 边框/缩放手柄亚像素漂移，目视
  不可见）+底部 c07 插入边界/c08 下移（合法增长）；playground 差异仅列表区（新增示例
  索引下移）。判合法内容增长+亚像素漂移，无功能回归。坏基准副本存 Temp/fitui-4a-diff/bad。
- **教训**：裸 --update-snapshots 会改写非目标基准（首跑误改 16 张组件分片），重生成
  必须显式 =missing 且先删目标 PNG；整页 fullPage 截图不滚动，会暴露 locator 截图
  （先滚入视口）掩盖的 inline 定位缺陷。
- 后续：全量 verify 14 步（浏览器沙箱外后台，**日志在 v2/gate-logs/4a-verify.log**，
  cwd=v2 相对重定向所致）→回收 c07/c09/c10 worktree（已核验干净+0 未合并）→4B
  （C11/D03/Q01，端口 C11 5116/5336/5346、D03 5117/5337/5347 preview5357、
  Q01 5118/5338/5348；Q01 预批准 globalSetup）。
- **4B 预备（Lead）**：worktree .worktrees/{c11,d03,q01} 已建（分支
  fit2/c11-select、fit2/d03-docs-core、fit2/q01-e2e，base=8e66a7d），依赖后台
  串行安装。协调要点：C11 并行未合并——Q01 矩阵 Select/CodeBlock 17 条先按
  旧源码审计标「待 C11 合并复核」、Form+Input+Select 场景 Select 部分留待
  resume 补完；D03 覆盖率以 inventory 34 目录为准，select/code-block 开发期
  标 pending，Lead 合并 C11 后复跑须 100%。

## 任务状态总览

| 任务    | 内容                                              | 状态                                                                                 | 分支/Worktree                             |
| ------- | ------------------------------------------------- | ------------------------------------------------------------------------------------ | ----------------------------------------- |
| I00     | 阶段0：骨架/版本锁定/技术验证/规范/任务卡         | ACCEPTED                                                                             | fit2/integration · .worktrees/integration |
| P01     | 构建系统、清单、Resolver、Vapor 自动导入、tarball | ACCEPTED（已合并，worktree 已注销）                                                  | fit2/p01-build@19cb7d9                    |
| P02     | Tokens、暗色主题、ConfigProvider、useTheme        | ACCEPTED（已合并，worktree 已注销）                                                  | fit2/p02-theme@f68e3f3                    |
| P03     | Vitest/Vapor 测试宿主/Playwright/视觉             | ACCEPTED（已合并，worktree 已注销）                                                  | fit2/p03-testing@2e50893                  |
| C01     | Button/Icon/Divider 样板                          | ACCEPTED（已合并 4e84758，设计参考经 ADR-004 冻结；worktree 已回收）                 | fit2/c01-button@a914254                   |
| D01     | VitePress 框架与分类隔离                          | ACCEPTED（已合并 2ad61d7；全矩阵 e2e 缺陷由 Lead 集成修正 214c6cd；worktree 已回收） | fit2/d01-docs-shell@27608f0               |
| D02     | Playground/协议/主题基准                          | ACCEPTED（已合并 93bed12；worktree 已回收）                                          | fit2/d02-playground@1a1ba2d               |
| C02     | Tag/Badge/Avatar/Progress                         | ACCEPTED（已合并 57122bf，复跑全绿；worktree 已回收）                                | fit2/c02-display@c0fd113 · .worktrees/c02 |
| C03     | Card/Empty/Skeleton/Result                        | ACCEPTED（已合并 bcd34e3，复跑全绿；worktree 已回收）                                | fit2/c03-content@233e80f · .worktrees/c03 |
| C04     | Checkbox/Radio/Switch/Form                        | ACCEPTED（已合并 8f300b3，复跑全绿；worktree 已回收）                                | fit2/c04-form@b5c9f04 · .worktrees/c04    |
| C05     | Input/InputNumber/Textarea                        | ACCEPTED（已合并 67a95ac，verify 14/14；worktree 已回收）                            | fit2/c05-input@9caf22e                    |
| C06     | Dialog/Drawer/Loading+vLoading                    | ACCEPTED（已合并 1c10cf6，verify 14/14；worktree 已回收）                            | fit2/c06-overlay@75a1081                  |
| C08     | Alert/Message/Notification+Host                   | ACCEPTED（已合并 9bfb392，verify 14/14；worktree 已回收）                            | fit2/c08-feedback@0a28293                 |
| C07     | Tooltip/Popover/Dropdown+Menu/Item                | ACCEPTED（tip f9251df，合并 1540a1e，4A verify 14/14；worktree 已回收）              | fit2/c07-popup@f9251df                    |
| C09     | Table/Pagination+benchmark                        | ACCEPTED（tip deb24ff，合并 6c5a55a+接线 499ac63，4A verify 14/14；worktree 已回收） | fit2/c09-table@deb24ff                    |
| C10     | Menu/Tabs+TabPane/Breadcrumb+Item                 | ACCEPTED（tip ddfc754，合并 14bc595+接线 06c0059，4A verify 14/14；worktree 已回收） | fit2/c10-nav@ddfc754                      |
| C11     | Select/CodeBlock                                  | NEEDS_FIXES（评审 911b37c：1major IME 守卫+2minor，待修复后合并）                    | fit2/c11-select@c25cf88 · .worktrees/c11  |
| A01-A03 | AI 组件                                           | BACKLOG                                                                              | 见任务卡                                  |
| D03-D05 | 文档总览/AI 文档/主题编辑器                       | BACKLOG                                                                              | 见任务卡                                  |
| Q01-Q04 | E2E/性能/无障碍/视觉                              | BACKLOG                                                                              | 见任务卡                                  |
| R01     | 迁移指南/发布说明/Changesets                      | BACKLOG                                                                              | 见任务卡                                  |

## 阶段 3B 集成与验收记录（Lead）

- 串行 --no-ff 合并：C05（67a95ac，零冲突）→ C06（1c10cf6，6 生成产物冲突）→
  C08（9bfb392，7 生成产物冲突）。冲突解法统一：checkout --theirs + build:ui/build:ai
  重生成并集；增量核验 +69（C05 条目）/+188（C05+C06 条目）恰为缺省项，无丢失。
- 每次合并后永久接线 sections/c05|c06|c08.vue 入 app.vue（1ef2c52/d2c4222/1ecf3d7），
  接线后 unit 452→509→562 全过；画廊夹具 build ✓（gzip 53.17kB）。
- **a11y 动画竞态集成修正 7cefdb6**：C08 接线后画廊整页含静态 FitNotification
  240ms 入场动画，axe 中途采样混合色致对比度误报（3.79<4.5）。c03/c05/c08/gallery
  四处整页扫描统一 `disableAnimations(page)`（c06 spec 先例，注入 !important 关动画，
  跨浏览器确定性强于 reducedMotion）。修正后 a11y 92/92。
- **基准重生成判决 30c33dd**：先删 gallery/playground 明暗 4 张整页 PNG 再
  --update-snapshots（1.66 默认 missing 只补缺）。像素级比对（playwright-core
  内置 PNG 解码，临时脚本在 Temp/fitui-3b-diff）：gallery 明暗差异仅旧页底
  y=5909..5924 共 16 行（追加内容边界），其上旧内容零差异；playground 明暗差异仅
  y=172..1564 列表区（页头/标题/开关像素一致），目验新基准含全部新分片与示例索引。
  判合法内容增长，无回归。分片与他人基准零触碰（git status 仅 4 PNG）。
- 门禁：e2e 1320/1320（41.9m，3 浏览器×4 视口）、a11y 92/92、visual 17/17；
  全量 verify 14/14 PASS（VERIFY_EXIT=0）。gate-logs/3b-{e2e,a11y,visual-regen,verify}.log
  在磁盘（gitignore 不入库）。
- c05/c06/c08 worktree 回收：干净 + 0 未合并核验后 remove + cmd `rmdir /s /q "\\?\<路径>"`
  清残留（Windows junction/长路径先例）。c05/c06 目录已彻底清除；**c08 遗留 inert
  空目录壳**（v2/packages/ui/src/*/style 与 src/vite，ACL EPERM、takeown/icacls 无效，
  疑回收站保护壳）：git 元数据已注销、.worktrees/ 被 gitignore，不影响任何开发/门禁，
  不再强清（禁暴力重试规则）。

## 已完成

- 完整阅读开发计划（2227 行）
- 创建 fit2/integration worktree，基准 SHA a1b194cd20a6966fc7174b55131b8cfe1498c46e
- 工具链版本冻结并安装验证（ADR-001）
- v2/ 全部包骨架（6 packages + 4 internal + 3 apps + probe 夹具）
- Vapor 技术验证：单测 4/4、typecheck、probe/playground/docs 构建、lint/format 全通过
- 关键兼容结论：vitest 需 @vue 全链 esm-bundler alias；Vapor defineModel 赋值后同步读回为旧值（ADR-001）
- 阶段0步骤3：AGENTS.md、specs/{architecture,design-system,migration-inventory}.md、
  plans/execution-plan.md、tasks/{TASKS,P01,P02,P03}.md 全部完成
- 迁移基线核实：34 目录 / 43 导出（components.ts）/ 332 用例（35 个测试文件，
  实际位于 packages/fit-ui/src/F*/**tests**/，fit-test 是演示应用）

## 阶段 1 集成记录（Lead）

- 串行 --no-ff 合并：P02（2f36f72）→ P03（64e357e）→ P01，均无冲突。
- 两轮独立评审完成，结论见 reports/P0{1,2,3}-review.md；冻结契约见 ADR-002。
- 集成期修正（ADR-002 第 5 节）：vue 全链 alias 沿依赖链解析+版本断言（根治 pnpm
  隐藏提升命中 vue 3.5 副本）、bin 根路径、空包模块语义、ui/ai 构建 devDeps、
  ui/ai 样式源 theme.css + tsconfig.build.json、config-provider 改 workspace 导入、
  meta 对齐 FitComponentMeta、scripts 全接线（build/test:package/treeshake/e2e/visual/a11y）。
- 集成实测：test:unit 86/86、build:ui ✓、build:ai ✓、test:package 48/48、
  test:treeshake 8/8、lint 0 错、format:check ✓、typecheck ✓。
- 全量 verify 14/14 PASS（阶段1验收提交 9f25824）；e2e 36/36、visual 2/2、a11y 2/2。
- p01/p02/p03 worktree 已验证干净+0未合并后注销（目录仅剩忽略的 node_modules 缓存残留）。

## 阶段 2 启动记录（Lead）

- ADR-003 冻结：DemoFrame 协议（对齐计划 9.5 事件名）、示例/演示ID 约定、
  DemoFrame/DemoPanel API、画廊夹具、端口分配、生成产物与视觉基准所有权。
- Lead 预置公共件：packages/shared/src/demo-protocol.ts、
  tests/fixtures/component-gallery 骨架（构建✓）、Playwright 双 webServer（冒烟 3/3✓）、
  任务卡 C01/D01/D02、AGENTS.md 端口表更新。
- 派发：C01/D01/D02 三个 general-purpose 子代理并行，各自独立分支/worktree。
- 等待期预置：阶段3A任务卡 tasks/{C02,C03,C04}.md 已编写（端口 C02 5107/5317/5327、
  C03 5108/5318/5328、C04 5109/5319/5329；迁移基线 42/34/48 条）。
  画廊改为 sections/<task>.vue 分片 + Lead 接线共享 app.vue；生成产物冲突由 Lead
  合并后统一重生成——两项规则在阶段3启动 ADR 冻结后再派发。

## 阶段 2 评审与修复记录（Lead）

- Lead 预置：阶段3A任务卡 6ce5e0e（画廊 sections/<task>.vue 分片 + Lead 接线共享 app.vue；
  生成产物冲突由 Lead 合并后统一重生成——两规则待阶段3启动 ADR 冻结后再派发）；
  a415a95 修复生成器空集合格式。基线 format:check 既有偏差：packages/ai/src/full.ts
  与 generated/whitelist.ts 两文件（beb3c80 基线既有，integration 已修复；
  任务分支仍会报，不计入子代理问题）。
- D01：开发交付 121e0fa → 独立两轮评审 NEEDS_FIXES（报告 54166aa）：1 major
  （DemoFrame glob eager:true 全量示例源码进首屏 theme chunk）+ 4 minor（quick-start
  教 createApp、e2e beforeAll 不查退出码、Playground 链接硬编码、copySource 无 catch）。
  修复 3 提交 tip e5db07d（6 文件全在 allowed_paths，Lead 已核对 diff；自报单测 17/17、
  e2e 10/10 含新增复制失败用例、dist theme chunk 示例文本 0 次、build 10.01s）
  → 复审 **ACCEPTED**（27608f0 仅追加报告第六节；复审核验实际 diff、重新 build 9.98s
  亲验 dist：theme chunk 示例文本 0 次、示例源码入独立懒加载 chunk 且全部 HTML 引用
  0 处、e2e 10/10 复跑、回归抽查无新问题）。**D01 待合并**。
- D02：开发交付 tip d44ae58（5 提交，17 文件 +774/-47 全在 allowed_paths；Lead 已核对
  diff + 复跑 lint 0/0、typecheck ✓、playground build 1.13s ✓；自报 e2e 228/228、
  a11y 4/4 修复真实 WCAG 2.5.3 缺陷、dark 基准重生成像素差异 1296000>0）。
  4 条偏差交评审判定：内部包相对导入、错误示例用未知 ID、URL 主题会话级覆盖不回写、
  ai 组暂无示例。独立两轮评审 **ACCEPTED**（报告 f077979，仅新增 D02-review.md；
  复跑 e2e 17/17、visual 3/3 差异像素 1296000、a11y 4/4；dark 基准哈希不同于 light，
  实证历史明暗同图缺陷已修复；4 条偏差均判可接受）。5 minor 无 major：Lead 决定
  合并前修复 minor1（parentOrigin 规范化防 * 广播与 SyntaxError）、minor3（嵌入模式
  防闪烁）、minor5（decodeURIComponent URIError 防御），已 resume D02 开发代理；
  minor2 观察项、minor4 已由视觉第三例补证，不处理。
  minor 修复交付 tip 1a1ba2d（5bf90bc 修复 + 1a1ba2d 报告，8 文件全在 allowed_paths；
  Lead 核对源码 diff：resolveParentOrigin 仅 http/https 取 .origin、'*'/不可解析置 null；
  parseRoute 捕获 URIError 回落首页；嵌入模式跳过 localStorage，theme.ts 补充嵌入
  无 ?theme 时显式 light 不回写）。Lead 复跑（沙箱外 5316/5326）：e2e 21/21
  （chromium-desktop-1440，playground+smoke）、a11y 4/4、visual 3/3 差异 1296000
  基准未重生成、lint 0/0、typecheck ✓、playground build 931ms ✓、format:check
  仅剩 2 基线偏差。**D02 修复验证通过，待合并**。
- C01：开发交付 tip cfee425（10 提交，73 文件 +2703/-7；merge-base beb3c80 核实）。
  Lead 复跑全过：unit 124/124、lint 0/0、typecheck ✓、build:ui ✓（4 组件）、
  test:package 48/48、test:treeshake 8/8、e2e 132/132（3浏览器×4视口，沙箱外
  5314/5324）、a11y 5/5、visual 4/4。唯一实际发现：format:check 报 C01 自己的
  3 个 md 页（button/divider/icon.md）格式不符，与报告偏差 2 声明不符 → 已 resume
  开发代理修复（oxfmt 3 md + 更正报告措辞，禁跑浏览器/单测）。偏差核实：
  ui/package.json 为 internal/build 管线 exports 同步产物（src/index.ts L204-243，
  非生成器，报告措辞待更正，build:ui 幂等复跑后工作区干净）；视觉快照落盘
  tests/visual/**snapshots**/visual-chromium/ 由冻结 snapshotPathTemplate 决定，
  仅新增 gallery-{light,dark}.png、未触碰 D02 基准，偏差成立。
  修复完成（08109ba）：Lead 核验 diff 仅 3 md + C01-report.md（md 部分 64+/64-
  纯表格对齐，代码块/frontmatter 零改动，git diff --check 通过）；复跑 format:check
  仅剩 2 基线文件（full.ts/whitelist.ts）。
- C01 评审与 minor 修复（最终 tip a914254）：三独立评审实例一致 ACCEPTED
  （01b3541+325eec2+9cf17b3，仅 C01-review.md）。三项 minor 修复：报告 active
  75%→70%（CSS 未动）；registry warn 加规范 import.meta.env.DEV 守卫 + vite/client
  三斜线引用 + 生产静默单测（断言写法会绕过 vitest env 注入，必须规范成员表达式）；
  icon.md 改契约内公开消费方式（遗留决策项：是否发布公开图标数据集）。
  Lead 最终复跑全过：unit 125/125、lint 0/0、typecheck ✓、build:ui ✓ 干净、
  package 48/48（偶发失败复跑过）、treeshake 8/8、e2e 132/132、a11y 5/5、
  visual 4/4 基准未变、format:check 仅 2 基线。**C01 验证通过待合并**。
- 端口事实更正：FIT_TEST_PORT 默认 5303 / FIT_GALLERY_TEST_PORT 默认 5310
  （internal/testing config L11/L14），各 worktree 分配值须 env 显式注入。
- 代理教训：后台代理曾虚报中间 SHA 且同 worktree 多实例并发覆盖（最终收敛）；
  修复/评审优先前台派发，后台须等完成通知后以磁盘 git 证据核验。
- D01 遗留偏差：apps/docs/vitest.config.ts 本地配置（Lead 合并后考虑并入根 projects）；
  DemoFrame↔真实 Playground 联调留 Lead 合并后验收。
- 合并预演（Lead，只读 git merge-tree，C01 按当时 tip c558259）：integration×D02、
  integration×D01、D02×D01、integration×C01、D01×C01、D02×C01 全部零冲突。
  串行 --no-ff 合并 D02→D01→C01 预计无 git 级冲突；生成产物语义重叠仍按
  「每次合并后 Lead 重跑生成器」规则处理。C01/D02 后续新提交不改变此预判的可信度，
  合并时以实际 merge 结果为准。

## 阶段 2 收尾记录（Lead 集成修正）

- **e2e 复跑判决（492 用例）**：410 passed / 82 failed（1.1h），全部确定性失败，非 flaky：
  1. 80 例 = docs.spec `test.use({ permissions: ['clipboard-*'] })` 作用于全项目，
     而 clipboard 权限授予仅 Chromium 支持，firefox/webkit 4 视口 × 10 用例在
     newContext 即抛 `Unknown permission`。D01 自检只跑 chromium-desktop，全矩阵从未绿。
  2. 2 例 = 主题联动用例 `button.VPSwitchAppearance`：chromium-tablet 命中 navbar+汉堡
     菜单两个实例（strict violation）；chromium-mobile navbar 开关隐藏且菜单未展开（超时）。
- **pnpm "playwright not found" mystery 已破**：对照实验（exec node -e "process.exit(1)"）
  证明 pnpm recursive exec 对子进程非零退出统一报 ERR_PNPM_RECURSIVE_EXEC_FIRST_FAIL，
  playwright 场景措辞误为 "not found"。两轮报错均为测试失败退出码的误报，bin 从未丢失。
  上轮「410 passed+39 flaky」记录不完整，实为同类确定性失败。
- **修复（214c6cd，Lead 集成修正，仅改 tests/e2e/docs/docs.spec.ts）**：
  clipboard 权限仅 chromium 经 beforeEach grantPermissions；firefox/webkit 注入
  writeText 决议桩（拒绝用例自身的后注册桩覆盖之，不受影响）；主题开关取
  `:visible` 实例，无可见实例时先点 `button.VPNavBarHamburger` 展开菜单。
- **画廊分片重构 + docs 单测并入（1fb384c）**：sections/c01.vue 提取（六 section
  fragment 根，DOM 与原版一致，图标相对路径五级上溯）；app.vue 改 Lead 接线层
  （主题/页头/main 外壳/共享 .fit-gallery__* 样式保留）；根 vitest 新增 docs-bridge
  project（root apps/docs、jsdom、shared alias 源码、无 vue 插件），删 apps/docs
  本地 vitest.config.ts。**unit 142/142（125+17）**、typecheck 0 错、lint 0/0、
  format:check 全 clean、画廊 build ✓（fragment 编译通过）。像素级等价待 visual 4/4 验证。
- 观察项（不立案，留 Q01 评估）：docs.spec 每项目 beforeAll 现场 build docs + 冷启动
  preview（12 次重复构建），是全量 e2e 1.1h 的主因；可改 globalSetup 一次构建。

## 阶段 2 门禁验收记录（Lead）

- 首轮全量门禁链（retries=0，20.7m e2e）：**e2e 489/492、visual 3/5、a11y 7/7**。
  画廊 visual 2/2 通过且基准未重生成＝**分片像素等价成立**。
- e2e 3 失败＝同一用例 tablet-768×3 浏览器：768px 恰为 VitePress 断点，汉堡按钮
  隐藏（<768 才显示）、主题开关收进 VPNavBarExtra「更多」flyout（≥768 显示）。
  214c6cd 只覆盖了 desktop/mobile 两档。修复：无可见开关时先查可见汉堡按钮，
  无则点 `.VPNavBarExtra button` 展开 flyout。定向复跑 3/3 过（1.0m）。
- visual 2 失败＝playground light/dark 基准各 6669px（1%）差异：demos.ts glob 扫描
  examples，C01 合并使首页索引 2→9 条（button×5/divider/icon），D02 基准为合并前
  内容。diff 图实证差异仅列表区域，页头/开关/背景像素一致＝合法内容增长非回归。
  Lead 重生成基准后 visual 5/5，明暗差异 1296000（主题真实生效）。
  规则补入 ADR-004 §2：playground 主题基准与画廊整页基准同由 Lead 合并后维护。
- 修改文件 lint 0/0、typecheck ✓、format:check 全 clean。
- **最终全量 e2e 复跑：492/492 passed（17.5m，retries=0，exit 0）**。阶段 2 门禁全绿，
  验收完成（修正提交 a0d54a5 + 进度落盘 1c97f99）。

## 阶段 3A 启动记录（Lead）

- worktree：.worktrees/{c02,c03,c04}（base=a0d54a5，分支 fit2/{c02-display,
  c03-content,c04-form}），三 worktree pnpm install 完成、状态干净已核验。
- C02/C03/C04 三 general-purpose 代理**前台并行**派发；任务卡 tasks/C0{2,3,4}.md，
  必读 ADR-001~004；端口 env 显式注入（C02 5107/5317/5327、C03 5108/5318/5328、
  C04 5109/5319/5329）。
- DemoFrame↔真实 Playground 联调与 dark≠light 已由 docs.spec 全矩阵 +
  明暗差异 1296000 覆盖。

## 阶段 3A 评审与修复记录（Lead）

- 派发异常：首轮三代理前台并行时 C03 调用返回无关内容未实际执行（c03 零提交），
  重派全新代理后完整交付。教训：并行派发后必须逐一以磁盘 git 证据核验。
- 开发交付：C02 eb2f521（8 提交 58 文件）、C03 3fd9559（5 提交）、C04 0e4daa3
  （8 提交 68 文件）；三者改动均合规 allowed_paths（快照新增除外，C01 先例）。
- 独立评审（全新代理，两轮）：C02 NEEDS_FIXES（major：c02 a11y 用例未入库，
  报告 7/7 实为基线数；minor：破坏性清单缺漏、Tag/Avatar size 未接 ConfigProvider）；
  C03 NEEDS_FIXES（major：独立 FitSkeletonItem 背景透明不可见，CSS 变量只定义在
  .fit-skeleton，旧基准固化缺陷——Playwright 默认 threshold 0.2 掩盖 8% 淡灰差异；
  5 minor）；C04 ACCEPTED（3 minor：计时器无清理、radio 只读 AT 不可感知、
  报告措辞失实 2 处）。评审提交 376a6d1 / fd62df9 / 57e6485（仅 review.md）。
- Lead 判决：C03 result/icons.ts 内联 4 图标**可接受**（TS6059 rootDir 约束真实、
  与 icons 包逐字一致、补同步对照测试防漂移；ADR-004 §6 公开图标路径留阶段 6）；
  C04 画廊单根 div 包裹不违反分片契约；C04 radio 只读选逐项 aria-disabled
  （e2e 需 force click 适配 Playwright 对 aria-disabled 的 enabled 检查）。
- 修复交付（resume 原开发代理）：C02 c0fd113（a11y spec 入库 2 条、size 继承
  prop>config>md+4 单测、破坏性清单补漏；unit 202、e2e 84、a11y 9、visual 2/2
  基准零变化）；C03 233e80f（变量下沉共同选择器+可见性单测/e2e、icons 同步测试、
  BREAKING CHANGE 脚注、精度收紧至 2 全矩阵 96/96、skeleton.md 修正、形态/尺寸
  偏差披露；**重生成自己的 c03 明暗基准**（旧基准固化缺陷，先删再 --update-snapshots，
  threshold:0 实测差异 23758px）；unit 201、e2e 96、a11y 2、visual 2/2 新基准）；
  C04 b5c9f04（计时器句柄+onUnmounted 清理+fake-timer 单测、aria-disabled+单测/e2e、
  报告措辞修正；unit 247、e2e 192、a11y 25、visual 2/2 基准未动）。
- **端口事故**：C02 修复轮误用 FIT_GALLERY_TEST_PORT=5328（C03 的端口）启动
  c02 画廊；C03 发现占用未杀他人进程改用 5338 完成复跑。两者结果内容有效但
  Lead 复跑必须用正确分配端口（C02 5317/5327、C03 5318/5328、C04 5319/5329）。
  现 netstat 核验全部分配端口无 LISTENING。
- 修复 diff Lead 已核验：三任务均无 app.vue/公共配置/锁文件/他人文件改动，
  工作区干净。

## 当前阻塞

无

## 下一批任务

1. Lead 复跑验证三 worktree（沙箱内门禁 + 沙箱外浏览器 scoped spec，正确端口）。
2. 串行 --no-ff 合并 C02→C03→C04；每次合并后：build:ui/build:ai 再生成（工作区
   须干净）→ app.vue 接线新 section → 画廊整页与 playground 主题基准重生成
   （diff 图确认仅合法内容增长、明暗差异>0）→ 门禁。
3. 最终全量 verify（含全矩阵 e2e，用例数将超 492）+ 进度/ADR 落盘 + worktree 回收。
4. 3B（C05/C06/C08）：先查 tasks/ 是否已有任务卡，无则 Lead 编写+端口分配+
   worktree+install，再前台并行派发。

worktree 回收已完成（门禁链等待期）：c01/d01/d02 验证干净 + 0 未合并后 remove；
git 删除被 Windows junction/长路径打断留下部分文件副本，用 `\\?\` 前缀 rmdir
（cmd 脚本落盘执行）彻底清理；p01/p02/p03 同类残留一并清完。`.worktrees/` 仅剩
integration；六个任务分支保留作存档。

## 阶段 3A 合并与门禁记录（Lead）

- 三浏览器复跑链全绿：C02 e2e 96/96 + a11y 9/9 + visual 2/2；C03 108/9/2；
  C04 204/32/2（a11y 32 = 7 基线 + 25 新增）。临时 app.vue 接线已还原，
  三 worktree 干净、0 未合并提交（回收条件已满足，待最终门禁后执行）。
- 串行 --no-ff 合并：C02 57122bf（零冲突）→ C03 bcd34e3（6 生成产物冲突）→
  C04 8f300b3（7 冲突）；冲突均以 checkout --theirs + build:ui 重生成并集解决；
  每次合并后 build:ui/build:ai 幂等（8→12→16 组件），工作区干净。
- 画廊永久接线 15ae9b9/6fd4a95/94435aa；docs 侧边栏由生成 docs-nav.json
  自动驱动，无需手工接线。
- 3B 公共件已提交：ADR-005 + C05/C06/C08 任务卡 8af186e（z-index 契约精确定义
  基数 2000 首次分配 2001）；overlay 模块 e97ad8c（nextZIndex + useScrollLock
  计数锁 + scope dispose 自动解锁，单测 7/7；无 meta 不进组件清单）。
- 合并后静态门禁全绿：lint 0/0、format ✓、typecheck ✓、unit 373/373
  （142+60+59+105+7）、package 48/48、treeshake 8/8、probe/playground/docs 构建 ✓。
- ~~待办①基准重生成~~ 已完成（5fb5a1c，见下节）；②全量浏览器门禁运行中；
  ③verify + 落盘 + ~~回收 c02/c03/c04~~（回收已完成）；④3B worktree 已预建待 install+派发。

## 阶段 3A 收尾记录（Lead）

- **基准重生成判决（5fb5a1c）**：先删过期 PNG 再 `--update-snapshots`
  （**Playwright 1.66 默认 = missing，只补缺不覆盖，重生成必须先删**）。
  gallery/playground 明暗 4 张 = 16 组件画廊与示例索引增长，合法内容增长；
  c04 明暗 2 张 = 合并后 CSS 集合变化致页面高度 1404→1405 的 1px 均匀漂移，
  diff 图目验实证判合法。重生成后 visual 11/11，画廊明暗差异 2265120。
- **全量门禁运行中**（后台命令 sckdiccild，沙箱外，integration/v2 默认端口
  5303/5310）：串行 test:e2e → test:a11y；日志
  `.worktrees/integration/gate-logs/{3a-e2e.log,3a-a11y.log}`（尾行
  `E2E_EXIT=` / `A11Y_EXIT=` 标记完成）。预期 e2e 864=492+84+96+192、
  a11y 36=7+2+2+25。失败须判决根因（flaky 须根因说明）。
- **verify.mjs 无步骤选择**（固定 14 步串行，失败即停）；全量 verify 含浏览器
  3 步，须沙箱外后台执行，作为 3A 权威验收。
- c02/c03/c04 worktree 已回收：干净 + 0 未合并核验 → remove → cmd 脚本
  `rmdir /s /q "\\?\<路径>"` 清残留。`.worktrees/` 现为 integration + c05/c06/c08。
- **阶段 4 预置（09cfc86）**：任务卡 tasks/{C07,C09,C10,C11,D03,Q01}.md；
  ADR-005 §8 补记（预批准：C07 overlay/position.ts 纯函数、C09 benchmark 两场景、
  Q01 playwright.config.ts 仅 globalSetup 例外、新依赖须 Lead 批准）；
  TASKS/AGENTS 端口表更新（C07 5113/5333/5343 等）。
- **3B worktree 预建**（base=09cfc86）：.worktrees/{c05,c06,c08}，分支
  fit2/{c05-input,c06-overlay,c08-feedback}；**pnpm install 尚未执行**
  （等门禁结束避免资源争用致 flaky）。端口 C05 5110/5330/5340、
  C06 5111/5331/5341、C08 5112/5332/5342。
- 遗留决策项：icons 公开数据集留 R01；docs.spec 每项目重复 build（12 次）留 Q01。
- **阶段 5 预置完成（门禁等待期）**：ADR-006（AI 数据模型 Lead 预置 + 生成器
  ai 根类型导出扩展、markdown-it/shiki 依赖预批准、流式内联模拟纪律、
  D05 编辑器架构=docs UI + DemoFrame demo:update-theme、meta category 映射）
  - 任务卡 tasks/{A01,A02,A03,D04,D05,Q02}.md + AGENTS 阶段 5 端口表
    （A01 5119/5360/5370 … Q02 5124/5365/5375）。5A 启动前 Lead 公共预置件
    清单见 ADR-006 §2/§3（types.ts/生成器/依赖安装锁版本）。

## 阶段 3B 交付与复跑记录（Lead）

- 派发：前台并行 3 开发代理（base 09cfc86）。C06 首回合在浏览器套件运行中结束，
  已 resume 续派完成收尾。开发代理存档 ID（minor 修复可 resume）：
  C05=6094f8cd-a77c-4895-a4b6-7a7958d97a42；
  C06=45c9cccf-4279-4f11-8086-46f5ef0471c7；
  C08=14b0d14f-0cfd-4abb-acf2-86d11ff97829。
- 自报证据：C05 unit 450/450（本任务 77）、e2e 192/192、a11y 19/19、visual 2/2、
  package 48/48、treeshake 8/8；C06 unit 428/428（本任务 55）、e2e 132/132、
  a11y 21/21、visual 2/2、他人 a11y 回归 30/30、覆盖率 dialog 96.02/86.25/100/100、
  drawer 98.92/92.3/100/100、loading 99.02/93.1/100/100；C08 unit 426/426（本任务 53）、
  e2e 120/120、a11y 16/16、visual 2/2。
- Lead 复跑第一轮（未接线）：C05/C08 非画廊用例全绿（168/108），画廊用例失败
  = app.vue 未接线的预期状态（3A 先例 L228-244：Lead 临时接线复跑后还原）；
  e2e 失败后 && 短路致 a11y/visual 未跑。第二轮临时接线补跑已完成（见下判决）。
- **待评审判定的偏差**：
  1. C05：InputNumber 空值省略 aria-valuenow（axe 对空值 spinbutton 报
     aria-required-attr），a11y 验收页均以非空值渲染——是否真实缺陷须评审判决。
  2. C05：input-number 表单示例规则不带 trigger:blur 时 validate('blur') 清空
     change 错误（C04 FormItem 既有契约）——记录项。
  3. C08：visual 阈值沿用冻结 helper 常量 0.002（c04 先例，计划 13.5 允许 0.2%），
     任务卡字面 threshold:0 与 helper 现状不一致——评审判决并澄清契约表述。
  4. C06：视觉基准落盘 tests/visual/**snapshots**/visual-chromium/（allowed_paths
     字面外，冻结 snapshotPathTemplate 决定，C01 先例判可接受）；覆盖率全局阈值
     未达=基线遗留（ai 0%/生成产物/CSS 计入，ADR-002 豁免规则）；生成器 full.ts
     把 vLoading/工具函数注册为组件的改进建议（未改生成器，Lead 阶段4+ 决策）；
     首轮基准污染事故已闭环还原（4 个他人整页 PNG checkout 无残留）。
  5. C08：12 枚内联图标待 icons 公开消费路径决策（ADR-004 §6 留 R01）；
     宿主显式挂载破坏性变更文档已显著标注。
- *_复跑判决（日志在各 worktree 根 recheck_.log）**：
  C05 非画廊 168 + 画廊 24/24 + a11y 55/55；C08 非画廊 108 + 画廊 12/12 +
  a11y 52/52；C06 全链 unit 428/428、lint 0/0、typecheck ✓、build:ui ✓、
  package 48/48、treeshake 8/8、e2e c06.spec 132/132、a11y 57/57。
  visual：各自明暗 2/2、他人组件回归与明暗差异用例全过；各 4 个失败一致
  = 整页画廊 + playground 明暗基准（C05 高度 5925→7919 / 1573→1829、
  C08 5925→7155 / 1573→1765、C06 同模式）= 临时接线合法内容增长，非回归，
  Lead 合并后统一重生成（3A 先例）。三 app.vue 已还原、工作区干净、tips 不变
  （C05 269872a / C06 9469485 / C08 91e18d3）。判决落盘 6b9faf2。
- **独立两轮评审（全新代理，报告在各分支）**：C05 NEEDS_FIXES（1 major：
  InputNumber 空值 spinbutton 缺 aria-valuenow；4 minor）30ace0a；
  C06 ACCEPTED（0 major/5 minor）b978e64；C08 ACCEPTED（0 major/2 minor）99a3edb。
  偏差判决：C05 trigger:blur 记录项可接受；C06 快照路径/覆盖率基线/生成器建议
  均可接受（full.ts vLoading 注册改进留阶段4+）；C08 阈值 0.002 可接受（建议
  任务卡改引用常量）、内联图标留 R01、宿主破坏性标注充分。
- **Lead 裁决修复（resume 原开发代理，已完成并磁盘核验）**：
  C05 修 major-1（空值 role 降级 textbox+aria value 系列清理）+ minor-A
  （Textarea 恢复原生 maxlength/minlength）+ 报告更正，5 提交 tip **9caf22e**
  （670d35b/ea495b5/48f1a92/5a57a01/9caf22e；e2e 16→17 条、unit 77→79）；
  C06 修 minor-1/2/5（注释更正/requestClose try-catch-finally 防 closing 卡死/
  覆盖容器 aria-busy），minor-3/4 延后记录，3 提交 tip **75a1081**
  （fae35be/6d9431a/75a1081；unit 55→57）；C08 修 minor-2（动态入队 2 用例
  reducedMotion reduce），minor-1 延后 Q04，2 提交 tip **0a28293**（776448b/0a28293）。
  Lead 核验：diff 全在 allowed_paths、工作区干净；复跑 C05 unit 452/452+lint 0/0+
  typecheck ✓、C06 unit 430/430+lint 0/0+typecheck ✓、C08 lint 0/0+typecheck ✓。
  修复代理自报浏览器证据：C05 e2e 17/17+a11y 55/55+visual 自身 2/2（PNG 未动）；
  C06 e2e 11/11+a11y 57/57+visual 自身 2/2 零像素影响；C08 a11y 两遍 16/16 零 flaky。
- **集成期待办（C08 代理观察，Lead 须处理）**：c03.spec.ts（a11y）扫描画廊整页
  无等待，C08 永久接线后其静态 FitNotification 240ms 入场动画会致 axe 中途采样
  对比度误报（3.79<4.5，首跑败重试过）。修正方向：c03 spec 启用 reducedMotion
  或画廊静态摆拍禁动画（参照 c08 spec 修复先例）。
- **合并后预期计数**：unit 562=373+79+57+53；e2e 1320=864+204+132+120
  （C05 修复后 17 条×12）；a11y 92=36+19+21+16；visual 17=11+2×3。
  基准重生成仅 4 张整页（画廊明暗+playground 明暗，先删再 --update-snapshots）；
  c05/c06/c08 分片 PNG 与他人基准不动。

## 测试结果

阶段 0（v2/ 内实测）：`node scripts/verify.mjs` 7/7 PASS（lint/format:check/typecheck/
test:unit 4/4/probe:build/playground:build/docs:build 2.94s）。
浏览器实测 PASS：playground 5100 count 点击 3 次递增、docs 5200 首页与占位页无错误。
关键负面结论：unplugin-vue-components 32.1.0 对 Vapor 模板自动导入不兼容
（Vapor codegen 生成 createAssetComponent("Name") 而非 resolveComponent("Name")），
P01 必须自研 SFC 源码级自动导入；失败测试基线夹具 v2/tests/fixtures/auto-import-probe/。
详见 docs/superpowers/decisions/ADR-001-toolchain-versions.md 第 7/8 条。
