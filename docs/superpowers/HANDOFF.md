# HANDOFF — FitUI 2.0 会话交接

## M1 RC.2 完成与 M2 启动（2027-01-01）

- **M1 验收通过**：N01–N06 全部 ACCEPTED（合并序列 N01 `d089da5` → N03 `8e7541e` → N02 `d680d07` → N04 `1074590` → N05 `eb0398b` → 集成修复 `670c8c0`/`5dfd615` → release）；阶段验收 `docs/superpowers/reports/m1-rc2-acceptance.md`，门禁细节 `reports/N06-review.md`。
- **本地候选**：`@geniusmanyxh/fit-ui` 2.0.0-rc.2（tarball 240 KB，sha256 `46a421eb…`，产物已移存 `.capy/artifacts/captain-fitui/rc2/`，仓库内留哈希清单 `gate-logs/n06-rc2-sha256.txt`）；`@geniusmanyxh/fit-ai` 1.0.0-rc.1（无源码变更未推进，证据见 N06-review）。pre 模式（tag=rc）保持。
- **关键状态**：无障碍 521/0（2 项环境失败已由 N05 归零）；E2E 三引擎×四视口 4788/0；公开 API 冻结全程零差异；集成 worktree 干净。
- **遗留（移交后续）**：①应用测试文件类型债 6 处（ai-workspace `__tests__`，根 typecheck 已排除该目录）；②真机软键盘验证（N02/N03）；③N04 观察项归 V05；④N02 `:deep()` 类名依赖归 V 阶段；⑤`fit-ai` rc.2 对齐推迟至 M8。
- **下一步（M2）**：V01 设计样板先行（六个代表场景 × 明暗，Lead 评审冻结视觉规范）；冻结后才派 V02（密度体系）/V03–V05（全库精修，同目录禁止多智能体并行）/V06（图标）/V07（视觉验收）。A10（AI 消息操作）可与 M2 并行（独立文件范围）。
- 端口：M1 批次沿用 ADR-013 端口组（Lead 5500–5508 / A 5510–5519 / B 5520–5529 / C 5530–5539）。
- 清理（2027-01-01，负责人指示）：`--no-ff` 合并 `fit2/n00-integration` 入 `dev-vite8` → `2086b17`（树与验收 tip 一致，install + check:api-freeze 复跑通过）；删除 33 个已合并 `fit2/*` 本地分支（a01–a03、c01–c11、d01–d05、integration、p01–p03、q01–q04、r01、n00–n05）与 6 个 worktree（`.worktrees/integration`、`.worktrees/n01–n05`，`.worktrees/` 目录已移除）；保留 `dev-vite8`、`master`、`dev-fit-ui`；`.capy/` 加入 `.gitignore`（`3a16d8e`）。未推送远程、未打 tag、未发布。

## 下一阶段启动（2027-01-01，N00 工程准备）

- 方案《FitUI 2.0 下一阶段全面优化升级与多智能体协同开发方案》全文已归档 `docs/superpowers/plans/fitui-2.0-next-stage-upgrade-plan.md`（与 Lead 源文件逐字节一致，N00）。
- 基准：`dev-vite8` @ `53fe7db`（工作区干净，仅 `.capy/` 为未跟踪 Lead 工件目录）；阶段集成分支 `fit2/n00-integration`（worktree `.worktrees/integration`，独立 pnpm install）。
- 契约：ADR-013（版本/任务/权限/工作区/端口组表 5500–5539）、ADR-014（视觉/密度）、ADR-015（企业基础组件）、ADR-016（高级数据）、ADR-017（AI 工作台与真实流式）、ADR-018（门禁执行与验收）；见 `docs/superpowers/decisions/`。
- 端口接线：`FIT_DOCS_PREVIEW_PORT` 扩展覆盖 5 个文档预览 spec（各自保留历史默认 5356/5358/5359/5379，docs.spec 既有 5335 不变）；`FIT_AI_MOCK_PORT`（默认 5508）变量与配置入口落地 `internal/testing`；其余八变量为既有接线，默认值维持仓库现行值（ADR-013 §2.5）。
- 基线核对：基础组件组 41、AI 组件组 14、公开示例 174、API 冻结基线一致（`pnpm check:api-freeze` 差异 0）；N00 门禁复跑全绿（lint/format:check/typecheck/test:unit 155 文件 2189 用例），证据 `gate-logs/n00-*`。
- 人工评审参考：RC.1 十张页面级基准截图（`tests/visual/__snapshots__/`：playground/gallery/admin-example/ai-workspace-example/migration-example × 明暗）。
- 详情：`docs/superpowers/reports/N00-report.md`（本分支）。

## RC.1 发布候选（2026-12-30 起；2027-01-01 验收通过，本地候选 2.0.0-rc.1 / 1.0.0-rc.1）

- 负责人指示（2026-12-30）：合并 `fit2/c00-integration` 至 `dev-vite8` 并推送（不合并 master）、清理 worktree/分支，然后启动 RC 阶段；随后指出 AI 工作台参考应用验收依赖 Beta.3（方案第七章），指示先执行 Beta.3。
- 已完成：合并推送（`dev-vite8` = `cbd07f3`）；22 任务 worktree + 25 已合并 `fit2/*` 分支清理；主工作区预览重启（docs 5385 / playground 5100）；RC.1 集成分支 `fit2/rc-integration`（worktree `.worktrees/integration`），契约 ADR-011，任务卡 `tasks/R02.md`–`R09.md`。
- Beta.3（`fit2/beta3-integration`，契约 ADR-012，任务 A04–A09）阶段验收通过（2026-12-31）：`reports/beta3-acceptance.md`，验收 tip `24d5464`（代码验证状态 `64243f8`）；A04–A09 全部 ACCEPTED；AI 组件 6→14、公开示例 148→174、视觉套件 166 passed；已 `--no-ff` 合并入 `fit2/rc-integration`。
- R02 ACCEPTED（合并 `9d9010a`，评审 `reports/R02-review.md`）：`docs/superpowers/api/public-api-freeze.json` + `scripts/check-api-freeze.mjs` + `check:api-freeze` 门禁；Beta.3 已合并入 `fit2/rc-integration`（`07cafd0`，测试顺序断言修正 `b6e3887`）；Lead 执行 `pnpm check:api-freeze --write` 刷新冻结基线（`d73bbc1`：AI 15 组件/37 类型/35 子路径/19 公开值；Core 55 组件/179 类型/89 子路径/80 公开值）；合并 tip 非浏览器门禁复跑全绿（`gate-logs/beta3-rc-merge-verify.log`）。
- 合并后门禁接线：verify 17 步、verify-release 22 步、ci integration 19 步（R02 `check:api-freeze` + A09 `ai-workspace-example:build`），计数断言已同步。
- R03 ACCEPTED（合并 `06263fd`，评审 `reports/R03-review.md`）：公开包声明与 exports 审计（14 测试纳入 `test:package` → 12 文件/107；ui 41/89/134、ai 14/35/53 无缺陷；tarball 洁净）；合并 tip 18 步 Lead 复跑全绿（`gate-logs/r03-lead-verify.log`）；Playwright 浏览器已按冻结 1.66.1 重新安装（chromium-1260/headless_shell-1260/firefox-1589/webkit-2413），`test:consumer` 浏览器用例直接通过。
- R04 ACCEPTED（合并 `5d12c3d` + 复核回归修复 `2c3f6eb`，评审 `reports/R04-review.md`）：`reports/RC-migration-audit.md`（43/43 导出、332/332 旧测试闭环 241/50/41、R01 勘误 §五 9 项）、`apps/docs/guide/migration.md` 事实修正、`Q01-migration-matrix.md` 顶部核对说明、`tests/unit/docs-api-check/migration-audit.test.ts`（7 项）；首轮合并后 Lead 复核发现 docs 代码块回归（`example-source.test.ts` `/style` 规则），发回线程修正后最终 tip `2c3f6eb` 19 步 Lead 复跑全绿（`gate-logs/r04-lead-verify2.log`：unit 149/2126、package 12/107、docs e2e 8 passed）。R01 不回写，以 RC 审计 §五 为权威勘误交 R08；改 `apps/docs/**/*.md` 必跑 `pnpm test:package`。
- R05 ACCEPTED（合并 `91ee4ff`，评审 `reports/R05-review.md`）：`apps/migration-example/` 迁移参考应用（27 文件，三种样式契约、8 项迁移对照、本地模拟异步）、verify 18 步 / verify-release 23 步 / ci 20 步、Playwright migration webServer（`FIT_MIGRATION_TEST_PORT` 默认 5153）、`tests/consumer/migration-example.test.ts`、`apps/docs/guide/migration-example.md`；`pnpm-lock.yaml` 仅 +16 行 importer；e2e 24 / visual 3（2 新基准）/ a11y 7 通过；合并 tip Lead 复跑全绿（`gate-logs/r05-lead-verify.log`：unit 155/2188、package 12/107、consumer 12+14+4+8、docs e2e 8、ai-workspace-example 回归 44）。接受 `--configLoader runner`（Vite 8 弃用警告）为已知限制交 R08。注意：合并新增 workspace importer 的分支后，先在集成 worktree `pnpm install --frozen-lockfile`。
- R07 ACCEPTED（合并 `8f45245`，评审 `reports/R07-review.md`）：`reports/RC-compatibility-matrix.md` + `R07-report.md`；Chromium 全量 e2e 1492/36/0、visual 169、a11y 514/2（既有环境问题）；12 项目首跑 4458/18/108，14 项测试基础设施最小修复（a03/a05/b05/c12 spec，定向 48/48 + Chromium 回归），4 项 Firefox `FitTimePicker` Tab 焦点缺陷（`.fit-time-picker__list` 进入 Tab 序列）移交 R07F；Lead 复跑（`gate-logs/r07-lead-verify.log`）4 个修复 spec × 12 项目 432 passed、b03 Firefox ×4 复现失败。R07F 修复后更新兼容矩阵。
- R07F ACCEPTED（合并 `85c6b95`，评审 `reports/R07F-review.md`）：三列 `.fit-time-picker__list` 加 `tabindex="-1"`（+4 行）修复 Firefox Tab 序列；b03 e2e 12 项目 84 passed、visual 4/4、a11y 11/11；兼容矩阵 §4 C 已标记修复；Lead 复跑（`gate-logs/r07f-lead-verify.log`）：lint/format/typecheck/check:api-freeze/unit 155/2189、package 12/107、treeshake 6/37、consumer 12+14+4+8、e2e b03 84、visual 4、a11y 11 全绿；`test:coverage` 两次均因既有 `api-freeze.test.ts` CLI 用例 5s 超时失败（1 failed/2188 passed；线程自身 coverage 通过），由 R08T 修复超时后复验。
- R08T ACCEPTED（合并 `d7460f4`，评审 `reports/R08T-review.md`）：`tests/unit/scripts/api-freeze.test.ts` 6 个全量快照/CLI/临时副本用例显式 30s 超时（断言零改动）；合并 tip Lead 复跑 test:unit 155/2189 与 test:coverage 155/2189（98.37/94.25/98.98/99.57、tools 13/13）一次通过（`gate-logs/r08t-lead-verify.log`）。
- R08 ACCEPTED（合并 `dbe0f8e`，评审 `reports/R08-review.md`，FITU-40 归档）：升级指南（migration.md 补前置条件/样式契约/Vapor 约束与陷阱/参考应用、43 导出行 RC 分类 4/0/39/0、332 旧测试 241/50/41、17 新增导出、RC 审计 §五 9 项 R01 勘误、常见错误 11→19）、新增 `guide/faq.md`（11 主题）与 `guide/known-limitations.md`（任务卡 §目标 3 全部条目 + 证据）、`changelog/index.md` 新增 `2.0.0-rc.1 / 1.0.0-rc.1` 条目、侧栏 + 交叉链接、a11y docs 追加 FAQ/已知限制两页（+4 用例）；合并 tip Lead 复跑 12 项全绿（`gate-logs/r08-lead-verify.log`：lint/format/typecheck/check:api-freeze/unit 155/2189/package 12/107/docs:build/check:api 41/0/0/check:coverage 35/35/docs e2e 108/r01 16/a11y docs 18）。Captain 裁决：接受 a11y 两页追加；changelog/FAQ 中 rc.1 版本号由 R09 落盘后核对；接受剩余风险（数字为 R07/R07F 时点快照、Firefox/WebKit 沿用实测证据、docs 预览端口硬编码、SSR 未验证）。
- **R09 ACCEPTED — RC.1 验收通过**（`reports/rc1-acceptance.md`，验收代码 tip `5305ef2`）：changesets `pre exit` → `pre enter rc` → `.changeset/rc-1-release.md` → `changeset version`（`5018bc4`）落盘 `@geniusmanyxh/fit-ui@2.0.0-rc.1` / `@geniusmanyxh/fit-ai@1.0.0-rc.1`（`.changeset/pre.json` = `{mode:"pre", tag:"rc"}`，变更集移入 `.changeset/pre/rc-1-release.md`；冻结 changesets 3.2.0 不重置预发布计数会得 `rc.3`，Lead 以不提交的 `rc.0` 种子产出 `rc.1`，ADR-011 §1 修订记录）；`pnpm check:api-freeze --write` 刷新基线（`5305ef2`，仅两包 `version` 字段）；候选 tarball 工作区外打包记录（ui 244,817 B / ai 69,073 B，sha256 见验收报告）。验收 tip 复跑（`gate-logs/r09-lead-verify.log`、`verify-release-summary-attempt2.log`、`verify-release-summary-test-perf-rerun.log`、`r09-lead-verify-attempt1-killed.log`）：`verify:release` 20 个非浏览器步骤 19 步一次通过（unit 155/2189、coverage 98.36/94.25/98.94/99.57 + 公共工具 13/13、package 12/107、treeshake 6/37、consumer 5/12+4/14+1/4+1/8、5 个应用构建、docs:build、docs check:api 41/0/0、check:coverage 35/35），`test:perf` 设备负载下失败（controlMedian 9.3–10.9ms、全场景统一 3.5–4 倍变慢）后空闲复跑 40/40 + `verify:release --steps=test:perf` PASS，`test:perf:scenarios` 空闲复跑 3/3（controlMedian 2.0–2.7ms）；Chromium e2e 1492 passed/36 skipped/0 failed（23.7m）、visual 169 passed、a11y 518 passed/2 failed（既有 `q04-core` avatar/fallback 外部 URL 环境问题）；Firefox/WebKit 全量 12 项目未重跑（沿用 R07/R07F 证据）。方案 §8.1 八项清单逐项达标。
- **交付状态**：`fit2/rc-integration`（本地，验收 tip `5305ef2` + 验收文档提交）；`dev-vite8` 仍为 `cbd07f3`（Beta.2 后未动）；未推送、未发布 npm、未打 tag、未部署、未合并 `dev-vite8`（待负责人指示）。`.worktrees/beta3-integration` / `fit2/beta3-integration` 保留作阶段分支。下一步（Stable 2.0.0 / 1.0.0 或发布决策）由负责人决定：固定空闲设备复跑 perf、Firefox/WebKit 12 项目全量重跑、Vue 3.6 RC 运行时再评估、npm 发布/tag/推送。
- 端口：R03 5151/5431/5441（5392）、R04 5152/5432/5442（5393）、R05 5153/5433/5443（5394）、R07 5155/5435/5445（5396）、R08 5156/5436/5446（5397）、R09 5157/5437/5447（5398）。
- 交付状态（2027-01-01）：负责人指示「合并到 dev-vite8，并清理不需要的本地分支和 Worktree」→ `fit2/rc-integration`（`8b0fc57`）已 `--no-ff` 合并入 `dev-vite8` → `7e4424e`（合并树与验收 tip 完全一致）；`.worktrees/integration`、`.worktrees/beta3-integration`、本地分支 `fit2/rc-integration`、`fit2/beta3-integration` 已清理（保留 `dev-vite8`、`master`、`dev-fit-ui`、`dev_26416`；`.worktrees/` 已移除）；主工作区 `pnpm install --frozen-lockfile` 与 `pnpm check:api-freeze` 通过。**未推送**（负责人本次未指示推送）；推送、发布 npm、打 tag、部署待负责人指示；B07–B10 保持 BACKLOG。

## Beta.2 企业级核心组件增强（2026-12-28，历史）

- 负责人指示「下一步 Beta.2」后启动 Beta.2（C12–C15 串行），按方案第六章。
- 集成分支 `fit2/c00-integration`（从 Beta.1 验收 tip `bcdbf71` 创建），worktree `.worktrees/integration`。
- 契约 `docs/superpowers/decisions/ADR-010-beta2-enterprise-contracts.md`；任务卡 `tasks/C12.md`–`C15.md`；
  端口 C12 5145/5407/5417（docs 5386）、C13 5146/5408/5418（docs 5387）、C14 5147/5409/5419（docs 5388）、C15 5148/5410/5420（docs 5389）。
- 串行顺序：C12（FitTable 企业级能力升级：远程排序/受控选择/固定列/列宽调整/泛型类型/树形数据/虚拟滚动/行展开/列配置）→
  C13（FitForm 表单能力增强：嵌套路径/数组字段/动态规则/局部校验/关联校验/异步竞态/首个错误定位/Drawer-Dialog 联动/readonly 上下文）→
  C14（FitSelect 增强：远程搜索/Loading 与错误态/readonly/防抖示例/虚拟滚动/自定义选项与已选项/标签保留/标签折叠）→
  C15（订单管理参考应用 `apps/admin-example/`：完整订单流程 + tarball 独立消费验证 + 门禁接入）。
- C12 完成并合并：`fit2/c12-table`（603027e）→ `791e875`（`--no-ff`）→ `reports/C12-review.md` ACCEPTED（Lead 复跑 15 项全绿：unit 108/1708、coverage 98.78-94.51-99.14-99.74、package 93、treeshake 37、consumer 35、check:api 41/0/0、e2e 16、visual 128、a11y 385）。集成 tip = `791e875`。C13 已派发（`.worktrees/c13`，`fit2/c13-form`）。
- C13 完成并合并：`fit2/c13-form`（832e89d）→ `97e6767`（`--no-ff`）→ `reports/C13-review.md` ACCEPTED（Lead 复跑：unit 116/1758、coverage 98.52-94.29-99.16-99.56、package 93、treeshake 37、consumer 35、check:api 41/0/0、e2e 16、visual 144；全量 a11y 409 passed / 2 failed 为既有 q04-core avatar/fallback 外部 URL 超时环境抖动，定向 a11y 26 passed）。集成 tip = `97e6767`。C14 已派发（`.worktrees/c14`，`fit2/c14-select`）。
- C14 完成并合并：`fit2/c14-select`（ba83332）→ `949cab3`（`--no-ff`）→ `reports/C14-review.md` ACCEPTED（Lead 复跑：unit 120/1814、coverage 98.54-94.32-99.18-99.58、package 93、treeshake 37、consumer 35、check:api 41/0/0、e2e 10、visual 154；全量 a11y 430 passed / 2 failed 为既有 q04-core avatar/fallback 外部 URL 超时环境抖动，定向 a11y 21 passed）。集成 tip = `949cab3`。C15 完成并合并：`fit2/c15-admin-example`（f64954e）→ `04ffaf8`（`--no-ff`）→ `reports/C15-review.md` ACCEPTED（Lead 复跑：unit 123/1853、coverage 98.54-94.32-99.18-99.58、package 93、treeshake 37、consumer 35（含 admin-example tarball 独立消费）、check:api 41/0/0、e2e 52（4 视口）+ 回归 32、visual 157；全量 a11y 438 passed / 2 failed 为既有 q04-core avatar/fallback 外部 URL 超时环境问题，定向 a11y 8 passed）。集成 tip = `04ffaf8`。Beta.2 全部任务完成，进入阶段验收；阶段验收性能门禁失败（table-render/table-large-render/select-keyboard/form-validate-100 回归，Beta.1 对照全绿），C16 完成并合并：`fit2/c16-perf-fix`（cc7479a）→ `121ba17`（`--no-ff`）→ `reports/C16-review.md` ACCEPTED（Lead 复跑：test-perf 40/40、scenarios 3/3 全绿、unit 126/1868 ×3、coverage 98.37-94.17-98.93-99.51、visual 157、e2e 64 + 52、a11y 定向 79；全量 a11y 438/2 既有 q04-core 环境问题；既有 `form-overlay.test.ts` 两处焦点断言改为 `vi.waitFor` 等待已批准）。集成 tip = `121ba17`。Beta.2 阶段验收通过（2026-12-30）：`reports/beta2-acceptance.md`；C13 全量 e2e 暴露的文档搜索词与 Drawer 滚动测试修复合并 `bd2b1d7`（c13 4 视口 32 + docs 4 视口 72 复跑通过）；阶段门禁 verify 非浏览器 12 步、coverage 98.37-94.17-98.93-99.51、consumer 35、docs 41/0/0、visual 157、a11y 438/2（既有 q04-core 环境问题）、perf 40 + scenarios 3、Chromium 全量 e2e 1284 passed / 36 skipped / 0 failed。worktrees `.worktrees/c12..c16` 保留供审计；crew 线程 FITU-21/23/24/25/26 已归档。B07–B10 保持 BACKLOG。下一步由负责人决定（RC 阶段或另行安排）。
- 每任务流程沿用 Beta.1：crew 线程开发（TDD、两轮评审、报告 `reports/C1X-report.md`）→ Lead 磁盘核验 +
  复跑关键检查 → `--no-ff` 合并入 `fit2/c00-integration` → `reports/C1X-review.md` → TASKS/PROGRESS/HANDOFF 更新 →
  下一任务 worktree 从最新 tip 创建。
- 阶段验收：`pnpm test:coverage`、`pnpm verify`（非浏览器步骤 + Chromium e2e/visual/a11y）、`pnpm test:perf`（环境限制如实记录）→ `reports/beta2-acceptance.md`。
- 禁推送、禁 npm 发布、禁正式 tag、禁部署；不合并至 `dev-vite8`（除非负责人指示）。
- 恢复必读：本文件 + PROGRESS 当前阶段 + ADR-010 + 任务卡 + 实际 git 状态。

## Beta.1 基础组件能力补齐（2026-12-28，已完成）

- 负责人回复「启动」后启动 Beta.1（B01–B06 串行；B07–B10 BACKLOG），按方案第五章。
- 集成分支 `fit2/b00-integration`（从 Alpha.3 验收 tip `659af09` 创建），worktree `.worktrees/integration`。
- 契约 `docs/superpowers/decisions/ADR-009-beta1-component-contracts.md`；任务卡 `tasks/B01.md`–`B10.md`；
  端口 B01 5139/5401/5411（docs 5379）、B02 5140/5402/5412（docs 5380）、B03 5141/5403/5413（docs 5381）、
  B04 5142/5404/5414（docs 5382）、B05 5143/5405/5415（docs 5383）、B06 5144/5406/5416（docs 5384）。
- 串行顺序：B01（FitDatePicker）→ B02（FitDateRangePicker）→ B03（FitTimePicker）→ B04（FitUpload）→
  B05（FitSpace）→ B06（FitGrid/FitGridItem）。B07–B10（P2）待 Beta.2 C15 订单管理参考应用需求验证后派发。
- B01 完成并合并：`fit2/b01-date-picker`（64fbec8）→ `d6d22ac`（`--no-ff`）→ `reports/B01-review.md` ACCEPTED（Lead 复跑 15 项全绿：unit 97/1399、coverage 99.1-95.25-99.28-99.79、package 93、treeshake 37、consumer 35、check:api 36/0/0、e2e 16、visual 98、a11y 311）。集成 tip = `d6d22ac`。
- B02 完成并合并：`fit2/b02-date-range-picker`（793b54d）→ `5e9f2af`（`--no-ff`）→ `reports/B02-review.md` ACCEPTED（Lead 复跑 15 项全绿：unit 98/1468、coverage 98.94-94.8-99.07-99.75、package 93、treeshake 37、consumer 35、check:api 37/0/0、e2e 16、visual 102、a11y 324）。集成 tip = `5e9f2af`。
- B03 完成并合并：`fit2/b03-time-picker`（6316d22）→ `7bdddca`（`--no-ff`）→ `reports/B03-review.md` ACCEPTED（Lead 复跑 15 项全绿：unit 100/1541、coverage 98.76-94.58-99.03-99.71、package 93、treeshake 37、consumer 35、check:api 38/0/0、e2e 14、visual 106、a11y 335）。集成 tip = `7bdddca`。
- B04 完成并合并：`fit2/b04-upload`（8dbe50e）→ `5a26105`（`--no-ff`）→ `reports/B04-review.md` ACCEPTED（Lead 复跑 15 项全绿：unit 101/1593、coverage 98.68-94.46-99.07-99.73、package 93、treeshake 37、consumer 35、check:api 39/0/0、e2e 10、visual 108、a11y 345）。集成 tip = `5a26105`。
- B05 完成并合并：`fit2/b05-space`（428beaf）→ `c8c51d0`（`--no-ff`）→ `reports/B05-review.md` ACCEPTED（Lead 复跑 15 项全绿：unit 102/1616、coverage 98.69-94.52-99.08-99.73、package 93、treeshake 37、consumer 35、check:api 40/0/0、e2e 10、visual 110、a11y 353）。集成 tip = `c8c51d0`。
- B06 完成并合并：`fit2/b06-grid`（cb465ca）→ `3e4deb5`（`--no-ff`）→ `reports/B06-review.md` ACCEPTED（Lead 复跑 15 项全绿：unit 103/1639、coverage 98.7-94.6-99.08-99.73、package 93、treeshake 37、consumer 35、check:api 41/0/0、e2e 10、visual 112、a11y 361）。集成 tip = `3e4deb5`。
- Beta.1 阶段验收通过（2026-12-28）：`reports/beta1-acceptance.md`；集成 tip = `7719cae`；阶段门禁 `gate-logs/beta1-acceptance.log` + `gate-logs/beta1-perf-rerun.log`：verify 非浏览器 11 步 PASS、coverage 98.7-94.6-99.08-99.73 + 公共工具 100%、consumer 35、docs 41/0/0、visual 112、a11y 361、Chromium e2e 1148 passed / 36 skipped / 0 failed、perf 40 用例 + scenarios 3 用例（空闲复跑 PASS）。B07–B10 保持 BACKLOG；worktrees `.worktrees/b01..b06` 保留供审计；crew 线程 FITU-13..FITU-18 已归档。下一步 Beta.2（C12–C15）另行建卡（由负责人决定）。
- 每任务流程沿用 Alpha.3：crew 线程开发（TDD、两轮评审、报告 `reports/B0X-report.md`）→ Lead 磁盘核验 +
  复跑关键检查 → `--no-ff` 合并入 `fit2/b00-integration` → `reports/B0X-review.md` → TASKS/PROGRESS/HANDOFF 更新 →
  下一任务 worktree 从最新 tip 创建。
- 阶段验收：`pnpm test:coverage`、`pnpm verify`（非浏览器步骤 + Chromium e2e/visual/a11y）、`pnpm test:perf`（环境限制如实记录）→ `reports/beta1-acceptance.md`。
- 禁推送、禁 npm 发布、禁正式 tag、禁部署；不合并至 `dev-vite8`（除非负责人指示）。
- 恢复必读：本文件 + PROGRESS 当前阶段 + ADR-009 + 任务卡 + 实际 git 状态。

## Alpha.3 工程体系升级（2026-12-27，已完成）

- 负责人说「继续」后启动 Alpha.3（E01 CI / E02 覆盖率 / E03 性能 / E04 国际化 / E05 设计系统），串行。
- 集成分支 `fit2/e00-integration`（从 Alpha.2 验收 tip `157ac0d` 创建），worktree `.worktrees/integration`。
- 契约 `docs/superpowers/decisions/ADR-008-alpha3-engineering-contracts.md`；任务卡 `tasks/E01.md`–`E05.md`；
  端口 E01 5134/5386/5396、E02 5135/5387/5397、E03 5136/5388/5398、E04 5137/5389/5399（docs 5358）、
  E05 5138/5390/5400（docs 5359）。
- E01 完成并合并：`fit2/e01-ci`（5628e50）→ `d8c9785`（`--no-ff`）→ `reports/E01-review.md` ACCEPTED。
E02 完成并合并：`fit2/e02-coverage`（1a70706）→ `78146d3`（`--no-ff`）→ `reports/E02-review.md` ACCEPTED。
E03 完成并合并：`fit2/e03-perf`（6b1d5ca）→ `f944582`（`--no-ff`）→ `reports/E03-review.md` ACCEPTED（三轮修复：专项守卫稳定性）。
E04 完成并合并：`fit2/e04-i18n`（8c54a78）→ `45fe3fe`（`--no-ff`）→ `reports/E04-review.md` ACCEPTED。
E05 完成并合并：`fit2/e05-design-system`（5df4b72）→ `f7f4cf9`（`--no-ff`）→ `reports/E05-review.md` ACCEPTED。
Alpha.3 阶段验收通过（2026-12-28）：`reports/alpha3-acceptance.md`；集成修正 `f2cde56`（r01 标题断言 `.first()`）。集成 tip = `f2cde56`；E01–E05 全部 ACCEPTED；worktrees `.worktrees/e01..e05` 保留供审计；crew 线程 FITU-8..FITU-12 已归档。下一步 Beta/RC/Stable 另行建卡（由负责人决定）。
- 每任务流程沿用 Alpha.2：crew 线程开发（TDD、两轮评审、报告 `reports/E0X-report.md`）→ Lead 磁盘核验 +
  复跑关键检查 → `--no-ff` 合并入 `fit2/e00-integration` → `reports/E0X-review.md` → TASKS/PROGRESS/HANDOFF 更新 →
  下一任务 worktree 从最新 tip 创建。
- 阶段验收：`pnpm test:coverage`（Statements/Lines ≥95%、Functions ≥97%、Branches ≥90%、公共工具 Lines ≥95%）、
  `pnpm verify`、`pnpm test:perf`（环境限制如实记录）→ `reports/alpha3-acceptance.md`。
- 禁推送、禁 npm 发布、禁正式 tag、禁部署；不合并至 `dev-vite8`（除非负责人指示）。
- 恢复必读：本文件 + PROGRESS 当前阶段 + ADR-008 + 任务卡 + 实际 git 状态。

## Alpha.2 升级（2026-12-27，已完成）

- 负责人交付《FitUI 2.0 组件库全面优化升级与后续开发计划》，归档
  `docs/superpowers/plans/fitui-2.0-upgrade-plan.md`；基准 `dev-vite8` @ `625a4a4`。
- 本轮范围 Alpha.2：U00（基线/任务管理）→ U01（公开声明）→ U02（按需样式依赖）→
  U03（文档示例/检查脚本）→ U04（Table 状态）→ U05（真实 tarball 消费验收），串行。
- 集成分支 `fit2/u00-integration`，worktree `.worktrees/integration`；任务分支/工作树见
  `docs/superpowers/tasks/U0*.md`；契约见 `docs/superpowers/decisions/ADR-007-alpha2-upgrade-contracts.md`。
- 基线命令日志 `gate-logs/u00-baseline.log`（退出码逐条记录）。
- 进度：U00 完成（9f57093/46a4cce）；U01 完成并合并（e2a12dc/409ca25，`reports/U01-review.md` ACCEPTED）；
  U02 完成并合并（6771a9a，`reports/U02-review.md` ACCEPTED，Lead 复跑 `gate-logs/u02-lead-verify.log` 全绿）；
  U03 完成并合并（e5a463a，`reports/U03-review.md` ACCEPTED，Lead 复跑 `gate-logs/u03-lead-verify.log` 全绿）；
  U04 完成并合并（d6439e0，`reports/U04-review.md` ACCEPTED，Lead 复跑 `gate-logs/u04-lead-verify.log` 全绿）；
  U05 完成并合并（8cbfeb2，`reports/U05-review.md` ACCEPTED，Lead 复跑 `gate-logs/u05-lead-verify.log` 15/16 非 e2e PASS +
  table-pagination 3/3；`test:perf` 高负载环境噪声，线程低负载全过）；
  Alpha.2 阶段验收通过（`reports/alpha2-acceptance.md`）；本地候选 `7cb112c`：fit-ui 2.0.0-alpha.2 / fit-ai 1.0.0-alpha.2
  （Changeset 已消费入 `.changeset/pre/`，changelog 已更新）。未执行：全量 e2e/visual/a11y（无 firefox/webkit，约 1.8h）、
  `test:perf` 高负载环境噪声（线程低负载全过，baseline 未改）。下一步 Alpha.3 另行建卡。
- 禁推送、禁 npm 发布、禁正式 tag、禁部署；不合并至 `dev-vite8`（除非负责人指示）。
- 恢复必读：本文件 + PROGRESS 当前阶段 + ADR-007 + 任务卡 + 实际 git 状态。

## 项目收官：I06 验收通过，交付停留本地（历史）

- **第二轮全量 verify 14/14 绿**（gate-logs/lead-final-verify2.log，
  VERIFY_EXIT=0）：unit995/package48/treeshake29/e2e2772 过 108 跳过/
  visual59/a11y294。首轮 e2e 12 失败=D7 回归，已修复（677ea84）。
- **tarball 产物检查 18/18 PASS**（lead-tarball-inspect.log）：
  fit-ui 2.0.0-alpha.1（155795B）/ fit-ai 1.0.0-alpha.1（25132B），
  ai peer=^2.0.0-alpha.1 optional、deps 锁版、无协议残留、dist 齐备。
- **最终验收报告**：docs/superpowers/reports/I06-final-acceptance.md
  （I06 十项清单逐条判定+门禁明细+D7 记录+PERF-01/Q03 M1-M3 遗留）。
- **交付边界（2026-12-27 更新）**：经负责人指示已 `--no-ff` 合并入
  **dev-vite8**（fdc3f30，无冲突，主工作区 install/typecheck/unit995
  冒烟绿）；integration worktree 已回收（prune 绿），fit2/* 分支存档
  保留；证据迁至主工作区 gate-logs/（149 份）与 tarballs/。**禁推送禁
  npm 发布禁部署**，远程集成与发布由项目负责人决定。遗留空壳
  `.worktrees` 目录删除挂起（ACL/过滤驱动占用），git 不受影响，待重试。
- 若后续会话继续：先读 I06-final-acceptance.md 与 PROGRESS 当前阶段节；
  任何新改动须重跑 pnpm verify（fail-fast 14 门禁）并按 Conventional
  中文提交；公共配置/锁文件仅 Lead 可改。
- 以下为 D7 与切换历史（已执行完毕）。

## I06 第二轮全量 verify 在飞；D7 修复已提交（历史）

- **首轮全量 verify 红（lead-final-verify.log，VERIFY_EXIT=1）**：前 10
  门禁绿（unit994/package48/treeshake29/probe/playground/docs:build），
  e2e **12 失败/2760 过（1.9h）=同一用例 c07.spec.ts:177 Popover 嵌套
  ×12 项目**，fail-fast 止于 visual 前。
- **D7 根因与修复（677ea84）**：D5 双监听（pointerdown+click）使同一
  物理点击处理两次——pointerdown 关内层出栈后，click 见外层为顶再关
  外层（连锁关闭）。修复：use-outside-close.ts pointerdown 记录
  event.timeStamp，click 同手势 700ms 窗内跳过+消费即复位（辅助技术
  无前导 pointerdown 的 click 不受影响）。TDD 红→绿：新增嵌套去重
  用例；popover+dropdown 37/37、**unit 995/995**、typecheck 0、
  **c07 定向 132/132（12 项目，6.1m，lead-fix-d7-c07.log）**。
- **第二轮全量 verify 在飞 mbqdaimkbw**：日志 **lead-final-verify2.log**，
  末行 VERIFY_EXIT= 为准。预期 14/14：**unit995**/package48/treeshake29/
  e2e≈2772/visual59/a11y294。
- **verify 绿后按序**：①pnpm pack 双包+产物检查（脚本已就绪：
  Temp/fitui-6-lead/pack-tarballs.sh + inspect-tarballs.mjs，断言
  ai peer=^2.0.0-alpha.1/无 workspace/catalog 残留/dist 入口/元数据）；
  ②复跑 test:package 覆盖元数据变更（24813cb 后未复跑）；③I06 最终
  验收报告 docs/superpowers/reports/I06-final-acceptance.md（14 门禁
  证据+切换清单+候选版本+发布前检查+遗留：PERF-01 处置/Q03 M1-M3
  post-2.0/D7 记录）；④PROGRESS/HANDOFF 收官提交。**禁推送禁发布禁
  部署；交付停留本地 fit2/integration。**
- 以下为切换与裁决历史（已执行完毕）。

## I06 最终切换+候选版本已落盘（历史）

- **裁决执行批次完成（三提交）**：fix(ai) **93490d1**（ai version
  1.0.0-alpha.0 + 可选 peer）、docs(reports) **a85b229**（BC-34 订正撤销
  62→61 编号保留、矩阵 §二.7#6/§二.10#3 改判破坏替代+表下附注、R01
  MINOR-1 五种 close reason/MINOR-2 --verbose、§5.1/5.2/5.3 状态更新）、
  docs(adr) **0067461**（ADR-004 §6 icons 裁决补记）。回归
  **ADJUDICATION_FAIL=0**（lead-adjudication.log：changeset status
  fit-ai→1.0.0-alpha.1/format/docs:build/unit994/treeshake29/r01.spec48）。
- **peer 范围执行订正（重要教训）**：立案字面量 ^2.0.0-alpha.1 与
  ^2.0.0-alpha.0 均致 pnpm autoInstallPeers 转 registry 解析失败
  （ERR_PNPM_NO_MATCHING_VERSION，npm 无此版本）；**最终用
  `workspace:^`**（强制 workspace 链接，pack/publish 自动替换为
  ^<当前 fit-ui 版本>）。R01-report §5.2 已落订正说明。
- **I06 最终切换 6c93d82**（1739 文件：1027 rename/698 delete/14 modify）：
  v2/ 全部 1031 tracked 文件提升根目录（目录 rename 被 node_modules 阻塞→
  逐文件 git mv 脚本）；1.x 根资产移除（packages/fit-ui+fit-test、旧
  package.json/锁/workspace/tsconfig、release.sh、CHANGELOG.md、4 个 1.x
  workflows）；README/CONTRIBUTING 重写 2.0；AGENTS.md 路径订正+切换补记；
  fit2-ci.yml 去 v2 前缀；.husky pre-commit=lint+format:check、
  pre-push=typecheck（commit-msg 不变）；根 package.json 增
  preinstall/prepare+husky/commitlint devDeps（锁文件 Lead 更新）；
  commitlint.config.js→**.cjs**（根 type:module 冲突）；.oxfmtrc 忽略
  .agents/.cursor/.github/.husky/skills/docs/gate-logs/v2/skills-lock.json
  （非工作区资产）；docs 49 文件 188 处 v2/packages/→packages/；4 处代码
  注释订正；.gitignore 并入 v2 条目+LF 规范化。v2 残留 29 个未跟踪门禁
  日志迁移根 gate-logs/ 保全后 rm -rf v2（**用户已批准**）。
- **根冒烟全绿**（lead-switch-smoke.log，SWITCH_SMOKE_FAIL=0：lint/
  format/typecheck/unit994/build:ui/build:ai/package48/docs:build；
  format 首轮红=根资产入 oxfmt scope，忽略+格式化后复检绿）。
  Husky 三钩子提交实战通过。
- **候选版本 835559b**：changeset version 产出 **fit-ui 2.0.0-alpha.1 /
  fit-ai 1.0.0-alpha.1**（changesets 消费移入 .changeset/pre/，pre 模式
  保持）；changelog 标题改「本地候选，未发布 npm」。tracked 干净。
- **发布元数据 24813cb**：双包补 license MIT（LICENSE 实为 MIT，README
  ISC 误写已修）/repository/publishConfig.access public。verify 后须复跑
  test:package 覆盖最终 manifest。
- **worktree 回收已完成**：q03/q04/r01 管理条目注销+物理清理（q03
  rolldown 绑定 ACL 损坏→UAC 提权 q03-cleanup.ps1，Q03_REMOVED_OK，
  用户批准）；c08 同批清理。.worktrees/ 仅剩 integration。分支存档
  fit2/q03-perf@98ca275、fit2/q04-quality@39c54ee、fit2/r01-release@
  aa159d4 保留。
- **全量 verify 在飞 vdivkikulw**：根目录 `pnpm verify`（无 env 默认
  5303/5310），日志 **lead-final-verify.log**，末行 **VERIFY_EXIT=** 为准
  （通知不可信；判决行格式 `=== verify: ... ===`，fail-fast）。已判
  unit994/package48/treeshake29/probe/playground/docs:build 绿，e2e
  1766+ 零失败进行中。预期 14/14：e2e≈2772/visual59/a11y294。
  **treeshake 首装 400s 超时噪音陷阱**：若红先清
  node_modules/.cache/q02-ai-consumer 单独复跑。
- **下一步按序**：①消费 verify（若红按陷阱清单定性复跑）；②pnpm pack
  双包→tarball 产物检查（files/exports/peer：ai tarball peer 应为
  ^2.0.0-alpha.1，workspace:^ 已替换）；③发布前检查清单落报告；④最终
  验收报告 docs/superpowers/reports/I06-final-acceptance.md（含 PERF-01
  处置+Q03 M1-M3 post-2.0 遗留清单）；⑤worktree 回收（q03/q04/r01，
  分支存档 fit2/q03-perf@98ca275、fit2/q04-quality@39c54ee、
  fit2/r01-release@aa159d4）；⑥PROGRESS/HANDOFF 收官。**禁推送禁 npm
  发布禁部署；最终交付停留本地 fit2/integration。**
- **PERF-01 判决（已定）**：71.9ms 改善在噪音区间，baseline 不更新，
  Schwartzian 代码保留。**Q03 评审 M1/M2/M3 post-2.0 minor 落档**：
  M1 v2 侧 4 场景后置负载自检；M2 中位数上中位/n=10 P95=max；M3 安装
  失败清半残 node_modules。

## 阶段 6 修复闭环+R01 合并全绿；裁决执行批次（历史，已执行完毕）

- **修复门禁收口（lead-fix-d.log，FIX_D_FAIL=1 已定性闭环）**：format/unit
  **994**/perf 守卫 3/mobile **36 全绿**/visual **59 全绿（D6 零基准漂移）**；
  a11y 首轮 289 过 5 败=**D3 字面值泄漏 dark**（VP 仅 :root 定义
  --vp-code-color 经 brand-1 间接引用，.dark 不重定义该变量；:root 设
  #0d6963 后 dark 底 #27292f 对比 2.22）。修复：custom.css .dark 补
  `--vp-code-color/--vp-code-link-color: var(--vp-c-brand-1)`；定向复跑
  q04-docs **12/12**（lead-fix-d3-dark.log）→ a11y 全量 294 口径全绿。
- **PERF-01 判决（已定）**：修后 table-sort 中位 **71.9ms** vs 旧 run
  74.6-79.1ms，改善 3.6-9.1% 在跑间波动内，**不更新 baseline.json**
  （守卫口径=中位退化>10%；基线 110.7 维持）；Schwartzian 代码保留。
- **修复三提交**：fix(ui) **f15e7c9**（D1/D5/D6+PERF-01，7 文件）、
  fix(docs) **0273fdb**（D2/D3/D4+dark 恢复）、test(e2e) **e916122**
  （Q04-M1 圆-矩形 clamp≥12）。
- **R01 零冲突合并 278e7ae**（17 文件全新增/文档）+ **门禁全绿
  MERGE_R01_FAIL=0**（lead-merge-r01.log：changeset status/docs:build/
  unit994/r01.spec **48/48**，env 5368/5378）。Q03=abbc237、Q04=ee7464f
  均已合并。**三分支合并完毕，tracked 干净（本 docs 提交除外）**。
- **裁决执行批次（材料全部磁盘核实，精确位置如下，直接执行）**：
  1. **版本线**（R01-report §5.2 方案 1+2+3）：v2/packages/ai/package.json
     L3 version→`1.0.0-alpha.0`；peerDependencies 增
     `"@geniusmanyxh/fit-ui": "^2.0.0-alpha.1"`+`peerDependenciesMeta`
     optional。改后 `pnpm exec changeset status --verbose`（cwd v2）预期
     fit-ai→**1.0.0-alpha.1**、fit-ui→2.0.0-alpha.1；treeshake 回归
     （已核 ai-isolation.test.ts L26 仅断言 ui peer vue，无牵连；首装
     400s 超时噪音陷阱见历史节）。changelog/index.md **L22-27** info 框
     改为「已裁决执行」口径、**L50** 标题「目标线」可改实线。
  2. **BC-34 订正 62→61（保留编号不重排，BC-34 标订正撤销不计入）**：
     R01-breaking-changes.md **L8** 统计、**L284-290** BC-34 条目（改
     「已订正：ea495b5 恢复原生绑定，textarea.vue L190-191+单测 L101-121
     +docs textarea.md L6-7/L69-70 三处一致，非破坏」）、**§五.6
     L542-544**；R01-report.md **L55-56** 统计、**L64-65**、**§七.4
     L244-245**；migration.md **L471-474**；changelog **L61-62**；
     changeset fit-ui-2-0-vapor.md **L25**「BC-01~62」表述同步。已核
     tests/ 无「62 项」断言；r01.spec L152 仅断言 changelog 含
     `2.0.0-alpha.1`（fit-ui 线不受影响）。
  3. **矩阵改判**（Q01-migration-matrix.md）：**L170** §二.7#6
     text inside「等价」→「破坏替代：textInside 受 showText 约束
     （BC-23，Lead 改判）」；**L208** §二.10#3 type variants「等价」→
     「破坏替代：custom/image 语义+Item 变体尺寸（BC-25，Lead 改判）」。
     补行以表下附注披露（不新增编号用例行，332 条计数与全库引用不动）。
     其余 11 条差异按报告补录接受（R01-breaking-changes §五已完整）。
  4. **R01 MINOR-1**：BC-35（R01-breaking-changes.md **L296-297**）+
     migration.md **L120-121** close(reason) 补全五种
     `close-button/overlay/escape/confirm/cancel`（dialog/types.ts L2）。
  5. **R01 MINOR-2**：R01-report.md **L82** 命令标注补 `--verbose`。
  6. **icons**：ADR-004-stage3-contracts.md **§6（L77-84）**补记 Lead
     裁决「2.0.0 维持自备 FitIconData，不发布公开数据集；是否发布留
     post-2.0 minor 决策」（依据 R01-report §5.3）。
  7. **落档**：PERF-01 处置（上文判决）+Q03 评审 M1（v2 侧 4 场景后置
     负载自检）/M2（中位数上中位/n=10 P95=max）/M3（安装失败清半残
     node_modules）post-2.0 minor——落 PROGRESS/I06 验收报告遗留清单。
  - 提交建议：fix(ai) 版本线+changelog、docs(reports) BC 订正+矩阵改判+
    MINOR-1/2+ADR 补记（可分 2-3 个 Conventional 中文提交）。
- **裁决后按序**：①changeset status 复跑+treeshake 回归+定向 docs e2e
  （r01.spec 48，占 5379 错峰）+unit；②**全量 verify 14 门禁**（无 env
  默认 5303/5310；预期 unit994/package48/treeshake29/e2e≈2772/visual59/
  a11y294 全绿）；③**I06**（计划 L1608-1619：全量测试/产物检查/干净消费
  验证/迁移指南/CI+Husky+README 更新/发布前检查/changeset version 本地
  候选 tarball fit-ui 2.0.0-alpha.1+fit-ai 1.0.0-alpha.1/最终验收报告，
  **禁推送禁 npm 发布禁部署**）；④worktree 回收+分支存档
  （fit2/q03-perf@98ca275、fit2/q04-quality@39c54ee、fit2/r01-release@
  aa159d4）。
- 陷阱清单（浏览器/pnpm install 沙箱外、5379 错峰、=missing 重生成、
  test:package 与 treeshake 禁并行、通知不可信须查日志判决行等）见下节。

## 阶段 6 Q03/Q04 合并收口；D1-D6 修复实施与门禁在飞（历史，已闭环）

- **Q03 门禁收口**：treeshake 行1红=首装 400s 预算超时噪音（real-consumer.ts
  L203-213，与 Q03-fix 先例同模式；行2重装 367s 过、perf 3/3 绿）。清
  node_modules/.cache/q02-ai-consumer 后单独复跑 **29/29**
  （lead-merge-q03-treeshake.log，GATE_EXIT=0）。Q03 合并 abbc237 闭环。
- **Q04 合并 ee7464f**（零冲突 68 文件全新增）+ **门禁 MERGE_Q04_FAIL=0**
  （lead-merge-q04.log：lint/format/typecheck/unit992/baseline-sha36/
  visual59 全绿；mobile 31过5败、a11y 276过6败=EXPECTED_RED 与 D1-D6
  立案分布完全一致）。
- **D1-D6/Q04-M1/PERF-01 修复已实施（源码未提交，等门禁绿后提交）**：
  - D1：progress/types.ts 增 ariaLabel?: string；progress.vue 解构默认
    '进度'+根 div :aria-label；TDD 红→绿（progress.test.ts 新增 1 例含
    attrs aria-labelledby 透传断言，17 例）。
  - D5：use-outside-close.ts onDocumentClick 参数 Event，push/pop 对称
    增删 pointerdown 监听；TDD 红→绿（新增 1 例）。
  - D6：table.vue 新增 thStyle(column)={minWidth: normalizeSize(
    column.minWidth ?? column.width)} 绑 th :style；colStyle/is-fit 不动
    （fixed 布局忽略 th min-width）；TDD 红→绿（列宽例扩展 th 断言）。
  - PERF-01：table.vue displayData Schwartzian map {row,v,s}，String()
    每行至多一次，语义不变（既有排序用例覆盖）。
  - D2：custom.css :root 与 .dark 各补 --vp-button-brand-{border,text,bg,
    hover-*,active-*} 9 变量（bg/border #0f766e、text #fff、hover/active
    #115e59）。
  - D3：custom.css :root 补 --vp-code-color/--vp-code-link-color
    #0d6963（dark 沿用 VP 默认 brand-1=#2dd4bf 达标，不覆）。
  - D4：custom.css loading 与 source-status 均 text-3→text-2。
  - Q04-M1：q04-mobile.spec.ts 间距豁免改圆-矩形（中心到其他目标 rect
    clamp 距离 Math.hypot≥12，替换圆心距≥24）。
  - 定向 TDD 81/81 绿；oxfmt 9 文件+lint/typecheck 0 错。
- **修复门禁在飞 fnoqkzcaez**：Temp/fitui-6-lead/run-fix-d.sh，日志
  **lead-fix-d.log**（format-check/unit 预期 **994**/perf 守卫3/mobile
  预期 **36 全绿**/a11y 全量预期 **294 全绿**（含 q04-docs 占 5379）/
  visual 59），env 5367/5377，沙箱外。以末行 **FIX_D_FAIL=** 为准
  （完成通知不可信，前台阻塞 watch 或直接查日志）。
- **下一步按序**：①消费修复门禁——visual 若红先核对是否 D6 table
  advanced 基准漂移（按 5A/5B 先例：备份旧 PNG→删受影响 PNG→=missing
  重生成→逐行判决落档）；a11y/mobile 若红核对修复点；②提交修复
  （Conventional 中文，建议 fix(ui)/fix(docs)/test(e2e) 分提交）；
  ③合并 R01（aa159d4）→门禁（changeset status/docs:build/r01.spec48/
  unit，env 5368/5378；r01.spec 占 5379 须与其他 docs 测试错峰）；
  ④裁决执行提交（版本线/BC 改判补录/BC-34 订正 62→61/R01 MINOR-1+2/
  icons ADR-004§6/PERF-01 处置+Q03 M1-M3 post-2.0 落档，精确行号见下节）；
  ⑤全量 verify 14 门禁（无 env 默认 5303/5310，预期 unit994/package48/
  treeshake29/e2e≈2772/visual59/a11y294 全绿）；⑥I06（计划 L1608-1619）
  +worktree 回收+分支存档（fit2/q03-perf@98ca275、fit2/q04-quality@
  39c54ee、fit2/r01-release@aa159d4）。
- **PERF-01 判决口径**：守卫仅比中位数退化>10%；修后 perf 若 table-sort
  中位明显优于旧 run（74.6-79.1ms）可更新 tests/perf/baseline.json
  （source/date/scenarios 同步新 run），否则仅落档。

## 阶段 6 评审×3 收口+修复设计（历史参考，裁决行号仍有效）

- **评审×3 全部 ACCEPTED_WITH_MINOR（0 major，全新独立代理，报告已提交各分支）**：
  - Q03 tip **98ca275**（评审代理 3d227e9d-8164-47ef-89d8-d6cafa36f98a）：
    M1 v2侧4场景缺后置负载自检；M2 中位数取上中位/n=10时P95=max（PERF-01
    结论稳健）；M3 安装失败仅删锁不清半残 node_modules；M4 results/ 格式化
    脆弱点（gitignore 已消解）。**裁决：M1/M2/M3 落档 post-2.0 minor，不阻塞**。
    评审复跑全绿（unit 首轮 worker 超时→串行 992/992 定性环境噪音）。
  - Q04 tip **39c54ee**（评审代理 8f1d25b5-9ccf-4a2f-ae32-fe646aaf98a4）：
    M1=mobile spec 间距豁免仅圆-圆心距≥24，漏 WCAG 2.5.8 圆-矩形分支
    （q04-mobile.spec.ts:46-49，理论假阴性，实测无违规）。**裁决：Lead 修复期
    一并修（test-only）**：欠尺寸目标中心到其他目标包围盒的 clamp 距离≥12。
    红分布核对完全一致零新红；新增基准确认 **28 张**（非23）；focus 探针
    收口有效；unit 串行 992/992。
  - R01 tip **aa159d4**（评审代理 1eb5df18-bf02-49f2-9df9-6e5a2fac1022）：
    MINOR-1=BC-35+migration.md L120-121 Dialog close(reason) 枚举漏
    confirm/cancel（dialog/types.ts L2 五种）；MINOR-2=报告§5.1 命令标注缺
    --verbose。**裁决：并入 R01 合并后裁决执行提交**。BC 抽样22条全属实；
    BC-34 过时核实（ea495b5 是 base 祖先）；订正后 **62→61 联动**（R01 报告
    有联动位置清单）。复跑抽检全绿（r01.spec 48/48、docs:build ✓、unit 992）。
- **Q03-fix 收口全绿**：treeshake 29/29+perf 守卫 3/3（Q03_FIX_FAIL=0，
  lead-q03-fix.log；table-sort 中位 74.6ms 低于基线 110.7，守卫口径正确）。
- **合并预检四路交集全空**（Q03/Q04/R01 互间+与 integration docs 提交）。
- **Q03 已合并 abbc237**（零冲突，57文件）+ **gitignore 8346313**（裁决⑥
  results/ 落地，v2/.gitignore 增 apps/benchmark/results/）。
- **Q03 合并后门禁在飞（treeshake 相位）**：脚本 Temp/fitui-6-lead/
  run-merge-q03.sh，日志 **lead-merge-q03.log**（env 5125/5366/5376）。
  已判：lint/format/typecheck/unit992/package48 **全 PASS**；treeshake29
  进行中（夹具安装静默段长），perf3 在其后。以日志末行 **MERGE_Q03_FAIL=**
  为准。**通知噪音教训（本窗口实证）**：fawwqlnbry 两次误报 completed 而
  日志仍在增长；后台 sleep 哨兵循环会被静默杀死（输出空）——等待用
  **前台阻塞** `bash Temp/fitui-6-lead/watch-q03.sh`（timeout 600000，
  超时转后台后直接查日志，勿信通知）；进程存活以日志增长+tasklist node 为准。
- **Q04 合并门禁脚本已就绪**：Temp/fitui-6-lead/**run-merge-q04.sh**
  （lint/format/typecheck/unit/基准SHA36（快照目录内执行）/visual59 绿/
  mobile 预期31过5败/a11y 除 q04-docs 预期**276过6败**，env 5367/5377，
  浏览器相位沙箱外）。a11y 排除 q04-docs 用位置参数
  'accessibility/components' 'accessibility/ai' 'accessibility/playground'
  （docs 目录仅 q04-docs.spec 12 例=6页×2主题，294-12=282=276+6 口径已核）。
  日志 lead-merge-q04.log + -mobile/-a11y 分日志，以 MERGE_Q04_FAIL 为准。
- **下一步按序**：①消费 fawwqlnbry；②合并 Q04（39c54ee）→门禁（静态+unit+
  visual59+mobile 预期31过5败+a11y core/manual 预期276过6败，env 5367/5377，
  浏览器沙箱外；q04-docs spec 此阶段可跳过——D2/D3 未修仍红，修复期全量跑）；
  ③**D1-D6 Lead 直修（TDD）+Q04-M1+PERF-01 廉价修**（设计见下节）；④合并 R01
  （aa159d4）→门禁（changeset status/docs:build/r01.spec48/unit）；⑤裁决执行
  提交（版本线/BC 矩阵改判+补录/BC-34 订正 62→61/R01 MINOR-1+2/icons ADR-004§6/
  PERF-01 与 Q03 M1-M3 落档）；⑥全量 verify 14 门禁（无 env 默认 5303/5310）；
  ⑦I06（计划 L1608-1619）+worktree 回收+分支存档。
- **D1-D6 修复设计（预读已完成，目标文件在 integration）**：
  - D1 progress/types.ts 增 `ariaLabel?: string`（中文 JSDoc）；progress.vue
    解构默认 '进度'，根 div 绑 `:aria-label="ariaLabel"`（aria-labelledby 经
    attrs fallthrough 透传，优先级天然更高）。TDD：progress.test.ts 先红。
  - D2 custom.css（v2/apps/docs/.vitepress/theme/custom.css）:root/.dark 补
    --vp-button-brand-{bg,text,border,hover-*,active-*}：bg/border #0f766e、
    text #fff、hover/active #115e59（白字对比≈5.4 过 AA）。**修时先 grep
    vitepress dist 确认变量名**（node_modules/vitepress 是 pnpm 符号链接，
    grep 需走 .pnpm 真实路径）。
  - D3 同文件 light 内联 code 色→#0d6963 级（先确认 VP 内联 code 用的变量/
    规则，axe 红×2 仅 light）。D4 custom.css L101 loading text-3→text-2；
    L149 source-status 同为 text-3 一并改（先核对 Q04-a11y-audit.md 口径）。
  - D5 popover/use-outside-close.ts：onDocumentClick 参数放宽 Event，push/pop
    对称补 pointerdown 监听（栈空移除两监听），注释同步。TDD：
    use-outside-close.test.ts 先红。
  - D6 table.vue：th 增 inline style minWidth（colStyle 的 col width 保留；
    auto 布局 th min-width 参与列最小宽度→表超宽→根 overflow:auto 滚动）。
    is-fit fixed 分支不动。TDD：table.test.ts 断言 th style；mobile e2e
    table-advanced-merge（声明 56/110/100/110）转绿。**注意：D6 可能漂移含
    table advanced 的 visual 基准→按 5A/5B 先例删受影响 PNG 重生成+判决落档**。
  - PERF-01 廉价修：displayData 排序键预提取（Schwartzian：map {row,v,s}，
    number-number 数值比较否则 String 比较，语义不变），避免 O(n log n) 次
    String()。修后跑 perf，若改善则更新 tests/perf/baseline.json（先看
    regression.test.ts 守卫口径），否则落档 post-2.0。
  - Q04-M1：q04-mobile.spec.ts undersizedTargets 间距豁免改圆-矩形：中心
    clamp 到其他目标 rect 后 Math.hypot≥12（替换圆心距≥24）。精确位置
    L46-49（boxes 已含 cx/cy/w/h，clamp 用 other.cx±other.w/2 等）。
- **修复细节磁盘核实（本窗口，变量名/行号已确认）**：
  - D2：vitepress dist vars.css L419-427 确认 --vp-button-brand-{border,
    text,bg,hover-*,active-*}（bg 默认派生 brand-3=#14b8a6 致 2.48）。
    custom.css :root/.dark 补显式值（bg/border #0f766e、text #fff、
    hover/active #115e59）。grep node_modules 须走 .pnpm 真实路径且
    **Grep 工具被 gitignore 屏蔽→用 Shell grep**。
  - D3：--vp-code-color=brand-1（vars.css L377），vp-doc.css L325/328
    `:not(pre) > code` 消费；light 表格底 #e7e9ec 上 4.49→:root 设
    --vp-code-color:#0d6963（--vp-code-link-color 同为 brand-1，一并设）。
  - D4：custom.css **L101**（loading）与 **L149**（source-status）均
    text-3→text-2（审计口径 Q04-a11y-audit.md §5 D4：light #5c5c61、
    dark #9e9ea6 以上）。
  - D1：progress.test.ts 16 例已读（mountVapor/root helper）；types.ts
    37 行无 ariaLabel；progress.vue 根 div L98-105。
  - D6：table.test.ts **L707-719**「列宽」既测 colgroup col style——
    修复加 th minWidth 断言时此例可扩展；table.vue colStyle L103-105、
    th L294-301、displayData 排序 L52-65（PERF-01 Schwartzian 目标）。
  - PERF-01 守卫口径已核：regression.test.ts 仅比**中位数**退化>10%
    （threshold 0.1），baseline.json table-sort=110.7ms；修后跑 perf
    若改善则更新 baseline（source/date/scenarios 同步新 run）。
  - R01 裁决精确行号（R01-review.md §三/§六）：MINOR-1=BC-35
    （R01-breaking-changes.md L296-297）+migration.md L120-121 补
    confirm/cancel；MINOR-2=R01-report.md L82-91 命令标注补 --verbose；
    BC-34 订正=BC 清单 L284-290+§五.6 L542-544、R01-report L64-65+
    §七.4 L244-245；62→61 联动=清单统计/migration.md L471-474/
    changelog L61-62/changeset 正文。版本线=ai package.json
    1.0.0-alpha.0+peer @geniusmanyxh/fit-ui ^2.0.0-alpha.1+
    peerDependenciesMeta optional。
- 修复期定向复跑：unit、mobile **36/36**、a11y 全量 **294/294**（含 q04-docs，
  5379 空闲）、visual 59（D6 漂移按先例判决）。端口 env 5367/5377。

## 阶段 6 Lead 复跑收官（历史，已闭环）

- **Q04 复跑判定=通过（无意外失败）**：静态+unit 992 绿；visual **59 全绿**；
  mobile **31过/5败**、a11y **284过/10败**=与 D1-D6 立案分布完全一致
  （D5×2+D6×3 / D1×6+D2×2+D3×2）=EXPECTED_RED 分类通过。
  baseline-sha 首轮 exit 1=**Lead 脚本 cwd 错误**（.sha 清单裸文件名，
  须在 tests/visual/__snapshots__/visual-chromium/ 内执行）——正确目录
  复核 **36/36 OK**，非回归。日志 lead-q04-{rerun,mobile,a11y}.log。
- **Q03-fix 复跑在飞（机器空闲，沙箱外）**：命令 **joxgzjgrhi**，脚本
  run-q03-fix.sh（清 node_modules/.cache/q02-ai-consumer→treeshake→perf
  串行），日志 **lead-q03-fix.log**，以 GATE_EXIT/Q03_FIX_FAIL 为准。
  预期 treeshake 29/29+perf 守卫 3/3（首轮红=并行负载噪音，见下节）。
- **下一步**：①消费 joxgzjgrhi 通知（失败则再定性）；②**全新独立评审×3
  前台并行派发**（禁 resume 开发代理；各在自己 worktree 审 diff+复跑关键
  门禁；错峰指令见下节；Q03 评审若 fix 仍在飞则消费 lead-q03-fix.log
  勿重复跑 treeshake/perf——同 worktree 同缓存目录会竞态）；③修复闭环
  （D1-D6 Lead 直修，预研定位见下节）；④串行合并→verify→I06。

## 阶段 6 磁盘核验通过；Lead 复跑记录（历史）

- **Lead 磁盘核验通过（本窗口）**：三分支提交链与声明一致、tracked 干净
  （Q03 余未跟踪 apps/benchmark/results/ 运行产物，gitignore 归 Lead 合并后
  处理——Q03 偏差§8 明示）；冻结文件零 diff（Q03 package.json 仅 test:perf
  一行=任务卡 Lead 预批准例外）；改动全在 allowed_paths+gate-logs §7；
  ai-isolation 重构=夹具抽取至 real-consumer.ts，3 条断言原样保留。
- **Lead 复跑在飞（三脚本并行，沙箱外）**：脚本与日志在
  `C:/Users/16245/AppData/Local/Temp/fitui-6-lead/`。命令 Q03=**dlekkximir**
  （lead-q03-rerun.log：lint/format/typecheck/unit992/perf/package48/
  treeshake29，env 5125/5366/5376）；R01=**fkdmwnrpnz**（lead-r01-rerun.log：
  静态+changeset status+docs:build+docs e2e 372，env 5368/5378，浏览器结束
  写 sentinel r01-browser.done）；Q04=**tlxhgrymrd**（lead-q04-rerun.log+
  mobile/a11y 分日志：静态+unit992+基准SHA36→等 sentinel≤90min→visual59 绿/
  mobile 预期红31过5败/a11y 预期红284过10败，env 5367/5377）。
  **5379 冲突**：Q04 q04-docs.spec 与 R01 r01.spec 均硬编码 docs preview
  5379（各自自起自清）→浏览器相位必须错峰（sentinel 机制）。以日志内
  GATE_EXIT/*_FAIL 为准，通知噪音忽略。
- **裁决材料已齐（Lead 决定，待落档执行）**：①版本线从计划 16.2→ai
  package.json 1.0.0-alpha.0+可选 peer fit-ui ^2.0.0-alpha.1（R01§5.2 方案
  1+2+3），合并 R01 后 Lead 执行+changeset status 复跑+treeshake 回归；
  ②BC 差异 13：多数=矩阵未覆盖按报告补录接受；#3 C02 textInside/#4 C03
  skeleton 矩阵改判「破坏替代」+补行；#6 textarea maxlength 查 Input 对齐后
  倾向恢复原生绑定（小修+TDD+BC-34 更新）；③icons 采纳 R01 建议维持自备，
  ADR-004§6 补记 Lead 落盘；④PERF-01：计划 13.7 守卫=后续 vs 基线退化>10%
  阻止集成，初次 v2vs1.x 差距不阻塞，但需有界归因（table 排序行重建/keying，
  与 D6 同查），廉价则修+基线更新，否则落档 post-2.0 minor；⑤D1-D6 Lead
  直修（Q03+Q04 合并后 integration 上 TDD 红→绿）：D1 progress 默认
  aria-label+透传；D2 --vp-button-brand-bg→#0f766e 级；D3 light inline code
  →#0d6963 级；D4 loading→--vp-c-text-2 级；D5 use-outside-close 补
  pointerdown+清理；D6 table auto 列宽 min-width 失守查 colgroup/CSS。
- **评审错峰指令（③派发时）**：R01 评审复跑 r01.spec（占 5379）；Q04 评审
  复跑 a11y core/manual+mobile+visual，**跳过 q04-docs spec**（Lead 全量
  a11y 复跑已覆盖，证据 lead-q04-a11y.log）避免 5379 互撞。
- **复跑消费进展**：R01 **全绿**（372/372，25.6m，R01_FAIL=0，sentinel
  r01-browser.done 已写）。Q03 首轮 **两门禁红（perf/treeshake）已定性为环境噪音非代码回归**：
  ①perf 守卫红（bubble-list +20.7%/streaming +10.8%）=三复跑并行 CPU 争用
  （table-sort p95 飙至 1232ms；Q03 零源码改动不可能真回归）；②treeshake
  size-audit plain 440s≈夹具 400s 安装预算超时被杀→半残 node_modules→
  button-only 重试 ENOENT（real-consumer.ts 单 appDir+哈希失效重装，
  fileParallelism:false 无 worker 竞态）。其余门禁全绿（unit 992/package 48/
  treeshake 26/29）。**修复脚本 run-q03-fix.sh 已就绪**（清消费缓存→
  treeshake→perf 串行），**待 Q04 完成机器空闲后启动**，日志 lead-q03-fix.log。
- **修复预研完成（本窗口，只读）**：
  - **BC-34 已过时（裁决修正）**：textarea 原生 maxlength/minlength 早在
    **ea495b5**（C05 评审期）恢复绑定——textarea.vue L190-191+单测
    L101-121+docs textarea.md L6-7/L69-70 三处一致。#6 **无需代码修**，
    裁决执行时仅订正 R01-breaking-changes.md BC-34 条目+§五.6+
    R01-report.md L64-65 为「已恢复原生绑定，非破坏」。
  - **D1**：progress.vue 根 div role=progressbar 无 aria-label；types.ts
    无 label/ariaLabel prop→新增 ariaLabel?: string 默认「进度」，
    aria-labelledby 经 attrs fallthrough 透传（labelledby 优先级天然高于
    label）。
  - **D2/D3**：docs custom.css :root 仅设 --vp-c-brand-1/2/3，未覆
    --vp-button-brand-*（VP 默认派生致 hero 按钮 2.48）与 light 内联 code
    色（4.49）→在 :root/.dark 补显式变量（#0f766e 级/#0d6963 级）。
  - **D4**：custom.css L99-104 .fit-demo-frame__loading 用 --vp-c-text-3
    →改 --vp-c-text-2（L141-151 source-status 同为 text-3，修时一并核对
    Q04 红测口径）。
  - **D5**：popover/use-outside-close.ts L29/L38 仅 click 监听→push/pop
    对称补 pointerdown（handler 参数放宽为 Event，target 判定逻辑不变；
    栈空移除两监听）。
  - **D6**：table.vue colStyle（L103-105）min-width 落 `<col>`——auto
    布局浏览器忽略 col 的 min-width，width:100% 压缩列致横向滚动永不生效
    →minWidth 同步落到 th（inline style，auto 布局参与列最小宽度计算），
    col width 保留；is-fit fixed 分支不动（style/index.css L21-23）。
  - **PERF-01 归因线索**：displayData 排序比较器每对 String() 转换+
    bodyRows（L166）每次排序重建全部 cell 对象+rowKeyOf 逐行解析——
    修 D6 时同查，廉价优化=比较器预提取键值/缓存。

## 阶段 6 开发完成（历史，核验已过）

- **5B 正式验收通过**（历史）：Q02 合并 306eb85 后全量 verify 14/14
  （5b-q02-verify.log：unit 988/package 48/treeshake 11/e2e 2688 零 flaky/
  visual 31/a11y 212）。q02 已回收，分支存档 fit2/q02-ai-test@36aff09。
- **阶段 6 预置已提交**：fix **05cbaa1**（O-1 form-item 错误来源追踪+
  O-2 input/sender inputId computed，TDD 红 4→绿 95）→chore **155b0f2**
  （@changesets/cli 3.2.0 预装）→docs **d7f5e09**（门禁落盘：unit 992/
  e2e 576/576 24.5m 零 flaky/a11y 55，6-pre.log+6-pre-browser.log）。
- **三 worktree 就绪+开发完成（均 READY_FOR_REVIEW，磁盘核验待做）**：
  base=**d7f5e09**，WORKTREE×3+INSTALL×3 EXIT=0（6-prep.log）。
  - **Q03 tip df48cc4**（fit2/q03-perf，开发=6566b15e-71a6-4e9b-8a3f-b09bac582c3a）：
    perf 8 场景+legacy 6、守卫 3/3、treeshake **29**（matrix 8+ai-isolation 3+
    real-matrix 10+size-audit 8）、package 48、unit 992。**PERF-01 立案**
    （table-sort 110.7ms vs 1.x 69.3 +60%）+OBS-01~03；偏差 8 项报告§8。
  - **Q04 tip 8834cd2**（fit2/q04-quality，开发=17413a25-c0e6-4150-865f-81336227708f）：
    a11y **284 过/10 败**+mobile **31 过/5 败**（缺陷立案保持红）、visual
    **59/0**（既有 36 SHA 零变化）、unit 992。**D1-D6 待 Lead 修**：
    D1 FitProgress 无可访问名称（serious×6）、D2 docs hero 按钮对比度
    2.48（serious×2）、D3 docs light 内联 code 对比度 4.49（serious×2）、
    D4 docs 演示壳 loading 对比度 3.1（稳定态不计红）、D5 use-outside-close.ts:29
    仅监听 click 致 WebKit tap 外部收起失效（major×2）、D6 FitTable auto
    列宽压缩横向滚动永不生效（major×3）。**未新增画廊分片（无需 app.vue
    接线）**；docs preview 自取端口 5379 偏差待定性。
  - **R01 tip d2d8c79**（fit2/r01-release，开发=09a2b496-6d29-423d-b5fe-1f75e274a565）：
    migration 14 行+43 导出、BC-01~62（与 Q01 矩阵差异 13 条待 Lead，含
    C02/C03 改判建议+textarea maxlength）、changeset status ✓（两包→
    2.0.0-alpha.1）、docs e2e **372/372**、unit 992/docs:build ✓。
    待裁决：fit-ai 版本线（报告§5.2）、icons 维持自备建议（§5.3）。
- **下一步按序**：①Lead 磁盘核验（提交链/tracked 干净/冻结零 diff/
  allowed_paths）→②Lead 复跑关键门禁（三 worktree 并行，浏览器沙箱外
  各自串行，端口 Q03 5366/5376、Q04 5367/5377、R01 5368/5378）→③全新
  独立评审×3（禁 resume 开发代理评审）→④修复（minor resume 开发代理
  或 Lead 直修；**D1-D6 源码缺陷 Lead 直修或派修复，修后 Q04 红测转绿，
  合并前必须闭环**）→⑤串行 --no-ff 合并（Q03→Q04→R01，预检交集）+
  门禁+全量 verify（14 门禁）→⑥I06 最终集成/候选 tarball/交付报告
  （计划 L1608-1619，禁推送禁发布）。PERF-01/BC 差异 13/版本线/icons
  裁决落 I06。
- 遗留裁决：PERF-01、D1-D6 修复、BC 差异 13（含 C02/C03 改判+textarea
  maxlength）、fit-ai 版本线、icons。O-1/O-2 已闭环（05cbaa1）。
  G-2 纯移除+G-3 已入 R01 BC 清单。

## 阶段 5B 串行合并+基准判决完成（历史，已闭环）

- **5B 串行合并完成（本窗口）**：A03 **f459d48**（零冲突，预期生成产物冲突
  未出现——integration 自 base fd92a40 后仅 docs 提交）→静态门禁全绿
  （unit **969**、build:ai 幂等、package 48、treeshake 8）→永久接线
  sections/a03 **01c1961**（A02 之后）→浏览器抽检 e2e **120/120**（5.2m）/
  a11y 11/visual 2。D05 **b5f8a96**（零冲突，预检交集为空）→门禁全绿
  （unit **988/988**（70 文件）、docs:build ✓、e2e d05+docs-sync **132/132**
  （9.6m））。日志 5b-merge-{a03,a03-browser,d05}.log。
- **整页基准判决 251efd8**：=missing 仅重生成 4 张（先删，旧版备份
  Temp/fitui-5b-diff/old/）。gallery 16702→17864（+1162px a03 分片），重叠区
  仅尾带 y16686-16701 新旧交接（本轮 c05 漂移未现）；playground 3489→3617
  （+128px），AI 示例链接 11→13 条（+bubble-list×2/chat×2），既有顺序不变。
  目视裁剪零回归。脚本 Temp/fitui-5b-diff/{diff,crop}.cjs（crop 已改 5B 坐标）。
- **全量 verify 后台运行中**：命令 **shunhipzrj**，日志 **5b-verify.log**，
  预期 14/14（unit 988、e2e **2532**=2304+120+108、visual **31**、a11y **207**，
  无 env）。**恢复后先读日志尾部 VERIFY_EXIT 与汇总**；若 docs:build os error 5
  复发→UAC 提权 Temp/fitui-dist-fix.ps1 先例。
- **verify 通过后按序**：①worktree 回收 a03/d05（remove --force+沙箱外残留
  清理 cmd rmdir 先例+prune；分支存档 fit2/a03-chat@b29833c、
  fit2/d05-theme-editor@15cb88b）；②**Q02 派发**（base=届时 tip，绝对路径
  worktree q02，端口 5124/5365/5375，任务卡 tasks/Q02.md 已就绪：只写测试
  禁改组件源码，e2e/ai 三 spec+a11y/ai+treeshake AI 隔离断言）同流程
  （开发→磁盘核验→Lead 复跑→全新评审→修复→合并→verify）；③阶段 6
  Q03/Q04/R01+I06 最终集成/候选 tarball/交付报告。
- 合并/判决脚本 Temp/fitui-5b-lead/merge-{a03-static,a03-browser,d05-gates,
  baseline}.sh；接线工具 Temp/fitui-5a-lead/wire.cjs（注意其锚点为 C11，
  永久接线须手工 Edit 保证 A03 在 A02 后）。
- 遗留裁决不变：O-1/O-2 阶段 6；G-2/G-3 R01 披露；treeshake C11 fixture
  集成期补；fit-ai 版本线 2.0.0-alpha.0 vs 计划 1.0.0 待裁决；icons 数据集留 R01。

## 阶段 5A 验收通过；5B 复跑+评审+修复闭环（A03 b29833c / D05 15cb88b）（历史，已闭环）

- **串行合并全部完成**：A01 b447a02（零冲突）→接线 93e0370→A02 9ea8cd7
  （7 生成产物冲突 theirs+build:ai 重生成）→接线 58b1484→D04 4fe203d（零冲突）。
  每次合并后门禁全绿：unit 912→938→**946**、package 48、treeshake 8、build:ai
  零 diff；浏览器 a01 e2e108/a11y14/visual2、a02 e2e108/a11y11/visual2、
  d04+docs-sync 72/72、docs:build ✓。日志 v2/gate-logs/5a-merge-{a01,a02,d04}*.log。
- **AGENTS §7 证据归档例外+A03 任务卡 O-3/O-4 补记已提交 12ce963**（A03
  allowed_paths 增补 ai/index.md 仅 O-4）。
- **整页基准判决完成 9490461**：4 张 PNG =missing 重生成（先删后生成，仅 4 张
  变更）；visual **29/29**。判决：gallery +2200px（a01/a02 分片）、尾带为新旧
  交接、y7417/7498 已知 c05 亚像素漂移（同 4B）、playground +316px（"暂无示例"
  →11 条 AI 示例链接）。旧版备份+判决脚本 Temp/fitui-5a-diff/{old/,diff.cjs,crop.cjs}。
- **verify 首轮失败已闭环（非代码回归）**：jwmmhnuaip 前 10 门禁 PASS，
  docs:build FAIL——dist 下 ai/assets/changelog/components 四子目录 ACL
  损坏（os error 5，普通/沙箱令牌均拒读拒删，与 c08 同构）。用户批准 UAC
  提权：Temp/fitui-dist-fix.ps1（takeown /r+icacls /reset+grant F+rmdir）
  →DIST_REMOVED_OK→docs:build 单独复跑 exit 0（5a-docsbuild-fix.log）。
- **verify 第二轮 rgfotviugl 通过（5a-verify2.log，VERIFY_EXIT=0，14/14
  PASS）**：unit **946/946**、package 48、treeshake 8、**e2e 2304/2304
  （1.6h 零 flaky）**、visual **29/29**、a11y **196/196**。**5A 正式验收
  通过**。无在飞 verify。清理 ncinwycetn 已核验：.worktrees/ 仅剩 c08
  （inert 勿清）+integration（5B 将新增 a03/d05）。分支存档
  fit2/a01-markdown@6ef3e39、fit2/a02-sender@837a326、fit2/d04-docs-ai@753f69e。
- **5B 端口预核查 ✓**：netsh 排除区间仅 5357+50000 以上高位段，A03/D05/Q02
  全部端口可用。
- **5B 复跑+评审+修复全闭环（详见 PROGRESS「阶段 5 进展」）**：
  - Lead 复跑全绿：A03 unit 969/build:ai 幂等/package 48/treeshake 8/e2e 120/
    a11y 11/visual 2；D05 定向单测 19/docs:build ✓/e2e 348（含 docs-sync）。
    日志 lead-{a03,d05}-rerun.log，脚本 Temp/fitui-5b-lead/run-{a03,d05}.sh。
  - A03 评审 ACCEPTED（0major/1minor，报告 b29833c，代理 07a09ee0-f7af-41fb-
    8eea-777275b650df）；minor-1 .sha 超 §7 字面→Lead AGENTS §7 扩展闭环
    （2a7eb33）。**A03 最终 tip b29833c**。
  - D05 评审 ACCEPTED（0major/4minor，报告 9149d44，代理 24552e70-d0e2-4996-
    abd3-bf200410c515）；五偏差全可接受，Lead 追认落 ADR-006 §6 补记。
    minor 修复 resume 开发代理 fix **15cb88b**（blob 卸载 revoke/措辞精确化/
    删 d05-diag.log/红证据缺口披露），复跑 108/108。**D05 最终 tip 15cb88b**。
- **下一步（按序）**：④串行合并 **A03 先**（--no-ff，Q02 依赖）→静态门禁→
  永久接线 sections/a03→浏览器抽检→D05 合并→门禁→整页基准=missing 判决
  （先删目标 PNG 备份旧版）→全量 verify（14 门禁，e2e 预期 2532=2304+120+108，
  无 env）→⑤**Q02 派发**（A03 合并后，5124/5365/5375，base=届时 tip，
  任务卡 tasks/Q02.md）同流程→⑥阶段 6 Q03/Q04/R01+I06（fit-ai 版本线
  2.0.0-alpha.0 vs 计划 1.0.0 待裁决；icons 公开数据集决策留 R01；
  G-2/G-3/O-1/O-2 披露）。
- 遗留裁决：O-1 form-item 跨 trigger 错误清除判决；O-2 sender+ui/input id prop
  非响应式阶段 6 统一修；G-2 纯移除+G-3 R01 披露；treeshake C11 fixture 集成期补。
- 复跑脚本与接线工具在 Temp/fitui-5a-lead/（wire.cjs 可复用）。
- worktree 创建教训：必须绝对路径（相对路径会嵌套进 integration）。

## 阶段 5 预置完成（历史，已闭环）

- **预置提交 27e904e**：ai/types.ts（计划 8.2）+ 生成器 ai 根类型导出 +
  build ai externals（markdown-it/shiki）+ catalog 锁版 15.2.1/4.8.2 +
  ai deps/composables + ADR-006 §3 修正（取消 @types/markdown-it）。
  门禁全绿（gate-logs/5-pre.log：unit 868、package 48、treeshake 8、
  build:ai 幂等×2、lint/format/typecheck 0 错、ui 产物零变化）。
- **5A worktree 就绪**：顶层 .worktrees/{a01,a02,d04}，分支 fit2/a01-markdown /
  fit2/a02-sender / fit2/d04-docs-ai，base=27e904e，依赖安装中（后台串行
  frozen-lockfile，命令 jzurdmjwdf）。**恢复后先核验安装结果**（各 v2
  node_modules 存在 + INSTALL_*_EXIT=0），再前台 3 并行派发。
- 端口安全已核（netsh 排除区间仅 5357）：A01 5119/5360/5370、
  A02 5120/5361/5371、D04 5121/5362/5372 preview5358。
- **新教训**：worktree 创建必须用绝对路径——integration cwd 下相对
  `.worktrees/<id>` 会嵌套（本轮已纠正重建）。
- 5A 之后：核验→全新代理评审→修复→串行 --no-ff 合并→Lead 接线
  sections/a01|a02→整页基准=missing 判决→verify→5B（a03/d05/q02）同流程。
  详细预置方案与协调要点见 PROGRESS「阶段 5 进展」与下方 4B 节。

## 阶段 4B 验收通过（历史，已闭环）

- **4B 验收通过**：verify 第二轮（4b-verify2.log）**VERIFY_EXIT=0，14/14 PASS**
  ——unit 868/868、package 48、treeshake 8、**e2e 2040/2040（1.2h 零 flaky）**、
  visual 25/25、a11y 171/171。无在飞后台命令、无在飞代理。
- **首轮失败已闭环**：Q01 docs-sync.spec.ts DEMO_BASE 默认 5338 ≠ webServer
  默认 5303（开发期显式注入 FIT_TEST_PORT 掩盖错配）24 条确定性失败；
  Lead 修正 **28a8058**，定向复跑 24/24 后全量重跑通过。
- **worktree 回收完成**：.worktrees/ 仅剩 c08（inert 空壳勿清）+integration，
  prune 已执行。分支存档 fit2/c11-select@a4cbd07、fit2/d03-docs-core@7350022、
  fit2/q01-e2e@0dd8cf2。
- **阶段 5 预置方案已定（verify 通过后执行，预研详见 PROGRESS）**：
  ①ai/src/types.ts 计划 8.2 逐字落地；②生成器 kind='ai' 根入口追加
  `export type * from './types'`；③build ai externals 追加 markdown-it/shiki；
  ④catalog+ai deps：markdown-it **15.2.1**（自带类型，**不装 @types/markdown-it**，
  ADR-006§3 补记修正）、shiki **4.8.2**；ai 补 @fit-internal/composables devDep；
  ⑤pnpm install --no-frozen-lockfile→build:ai 幂等+门禁→提交→建 5A worktree
  （a01/a02/d04，base=届时 tip）装依赖→前台 ≤3 并行派发→5B（a03/d05/q02）
  依赖 5A 合并。任务卡/端口表/ADR-006 契约全部就绪。
- **新教训**：e2e 中 webServer 端口默认值必须与 internal/testing config
  （FIT_TEST_PORT ?? 5303）一致，且须无 env 注入自测一轮。

- **评审修复+补缺+合并全部完成**：C11 修复 tip a4cbd07（IME 双守卫 TDD 红绿+
  highlight .catch；Lead 复核 unit 56/56、浏览器 IME 回归 ok、e2e 11/11+a11y
  18/18）；D03 修复 f0201ce+补缺 7350022（coverage 35/35=100%）；Q01 修复
  f157782+补缺 0dd8cf2（17 条矩阵落定 332 全闭环、场景4 Form×Input×Select
  补完 Lead 复跑 5/5）。
- **integration 合并链**：C11 **6068412**（零冲突）→画廊接线 **f4160ac**→
  D03 **e6af45a**（零冲突）→Q01 **218036d**（docs.spec.ts 1 冲突已解：采 Q01
  globalSetup 一次性 build 架构+保留 D03 test.setTimeout(240_000) 钩子预算；
  docs e2e 14/14 复核）→FitEmpty JSDoc **5149760**（check:api 差异归零）→
  整页基准 **21cd123**（=missing 仅补 gallery/playground 明暗 4 张；gallery
  +790px c11 分片、playground +192px 示例索引；重叠区仅 4A 已知 c05 亚像素
  漂移 y7417/7501；目视裁剪无回归；判决脚本 Temp/fitui-4b-diff/）。
  integration 全量 unit **826/826**、visual **25/25**。
- **历史后台命令均已消费**：verify 首轮 rxltgtftbq（12/14，失败已修）；
  残留清理 hwzdvavzne（CLEANUP_DONE，已核验+prune）。
- **下一步（按序）**：①执行上方阶段 5 预置方案（预置提交后建 5A worktree
  a01/a02/d04+装依赖+前台 ≤3 并行派发）；②5A 核验→评审→修复→串行合并→
  接线→基准判决→verify→5B（a03/d05/q02）同流程（端口见
  AGENTS.md 阶段 5 表：A01 5119/5360/5370、A02 5120/5361/5371、D04
  5121/5362/5372 preview5358、A03 5122/5363/5373、D05 5123/5364/5374
  preview5359、Q02 5124/5365/5375）。
- **新增遗留**：G-3（Select clearable 常驻→悬停、CodeBlock theme prop 移除→
  data-fit-theme）并入 R01 披露；treeshake C11 fixture 集成期补。
- **代理 ID**：C11 开发=c8d560cc-2e04-4ce8-ac00-fd81989913b1、
  C11 评审=8c9d5811-2797-4ea1-9e71-4e5451e2779a；
  D03 开发=1a4acf81-118c-4e53-9565-b03df584c0ce、
  D03 评审=818693db-1f10-4c7d-8355-eb6b0833b904；
  Q01 开发=11aaa04d-5bfc-495a-b190-60e140a92dff、
  Q01 评审=d92e5ed6-d381-420e-a9e0-82e007081d02。
- **本窗口新教训**：①前台代理两次提前收工留"后台跑着"（D03/Q01）——磁盘核验
  发现后台其实已跑完，resume 消费日志即可，禁盲目重跑；②D03 预览端口 5357 被
  Windows http.sys(PID4) 保留→改 5356（e996560 env 覆盖式，默认 5335 不变）；
  ③Playwright 1.66 globalSetup 的 config.projects 恒为全量项目，过滤结果在
  config.filteredProjects（Q01 89a7eac 修复，评审双分支独立确认）。
- **遗留交 Lead**：FitEmpty.imageSize JSDoc 已修（5149760）；O-1 form-item 跨
  trigger 错误清除判决；G-2 纯移除能力（button circle/round/link、icon spin、
  divider content）+G-3 R01 迁移指南集中披露。

### 历史派发记录（4B 已派发完毕，以下仅供追溯）

- **4A 验收通过**：verify 14/14 PASS（VERIFY_EXIT=0）——unit 770/770（54 文件）、
  package 48、treeshake 8、**e2e 1692/1692（59.7m 零 flaky）**、visual 23、
  a11y 153。日志 `v2/gate-logs/4a-verify.log`。合并链与基准判决见 PROGRESS
  「阶段 4A 进展」；ADR-005 契约扩展已补记（8e66a7d 第 8 节第 4 条）。
- **c07/c09/c10 worktree 已注销**（git worktree remove 管理条目已删；残留目录
  用 Temp/fitui-4a-cleanup.cmd 沙箱外清理，后台命令 b5c1e9e7d3d10e0105103ddf4afb7a83，
  完成通知后核验 .worktrees/ 下 c07/c09/c10 消失 + git worktree prune）。
  分支存档：fit2/c07-popup@f9251df、fit2/c09-table@deb24ff、fit2/c10-nav@ddfc754。
  c08 inert 空壳勿再清。
- **4B 就绪待派发（下一步唯一动作）**：worktree .worktrees/{c11,d03,q01}，分支
  fit2/c11-select / fit2/d03-docs-core / fit2/q01-e2e，base=**8e66a7d**，依赖已装
  （INSTALL_ALL_OK）。任务卡 tasks/{C11,D03,Q01}.md；端口 C11 5116/5336/5346、
  D03 5117/5337/5347 preview5357、Q01 5118/5338/5348（AGENTS.md 已同步）。
- **派发方式**：前台一条消息 3 个 general-purpose Agent 并行。prompt 必含：
  worktree 绝对路径（git 在根、pnpm 在 v2/）、分支/base SHA、任务卡路径必读、
  AGENTS.md+ADR-001~005+design-system.md 必读、端口 env 显式注入、TDD 九步、
  Conventional Commits 中文、两轮自检报告（reports/<ID>-report.md）。
- **4B 协调要点（Lead 已定，写进 prompt）**：
  - Q01 预批准：playwright.config.ts 仅加 globalSetup 字段 + 新增
    tests/e2e/global-setup.ts；internal/testing 禁改；禁批量更新快照/放宽断言。
  - **C11 并行未合并**：Q01 矩阵 Select/CodeBlock 17 条先按旧源码+计划审计标
    「待 C11 合并复核」；Form+Input+Select 场景 Select 部分留待 Lead 合并 C11
    后 resume 补完（报告写明）。其余 315 条本轮闭环。
  - D03 覆盖率脚本以 inventory 34 目录为准；select/code-block 开发期标 pending
    （C11 并行），Lead 合并 C11 后复跑须 100%；禁改组件源码，实现侧缺陷只报告。
  - C11 CodeBlock 高亮：新第三方依赖须 Lead 批准（锁文件 Lead 专属），优先
    轻量自研 tokenizer；treeshake 须证明高亮 chunk 异步分离。
  - 通用教训写进 prompt：浏览器测试/pnpm install 沙箱外
    （dangerouslyDisableSandbox:true）、同 worktree 串行先查端口 LISTENING、
    oxfmt 绝对路径从 v2 执行、app.vue 临时接线交付前 git checkout 还原禁提交、
    生成产物只经生成器再生成提交自己分支、禁触碰他人视觉基准（threshold:0）、
    a11y 用例必须入库、pnpm test:e2e 位置参数过滤不生效须 --filter exec playwright。
- **4B 合并顺序（Lead）**：C11→D03→Q01（后两者依赖 C11 产物）；C11 合并后
  resume Q01/D03 补 Select 相关缺口再合并；每次合并后接线 sections/c11.vue、
  重生成、整页基准判决、门禁 verify；随后阶段 5（Lead 预置 ai/types.ts+
  markdown-it/shiki 等依赖+ADR-006）。
- **基准重生成教训**：裸 --update-snapshots 会改写非目标基准（首跑误改 16 张组件
  分片，已还原）；重生成必须显式 =missing 且先删目标 PNG。整页 fullPage 不滚动会
  暴露 locator 截图掩盖的 inline 定位缺陷。像素判决脚本 Temp/fitui-4a-diff/{diff,diff2,crop,probe}.cjs。
- **4A 新教训**：①后台代理可能中途死亡且无通知（C10 二派 5h 无磁盘活动+无
  进程判死，ID 未知无法 resume）——派接管代理从磁盘现状续做；②test:package
  与 treeshake 禁并行（共享 build-probe 产物竞争）；③复跑脚本 trap 还原
  app.vue 须先 cd 回 worktree 根（相对路径陷阱，C09 首跑踩坑已手动还原）。
- **3B 已验收存档**：C05 67a95ac / C06 1c10cf6 / C08 9bfb392，门禁 e2e 1320 +
  a11y 92 + visual 17、verify 14/14、unit 562。c08 留 inert 空目录壳
  （ACL EPERM，勿再尝试清理）。3B 代理 ID 见 PROGRESS 历史节。
- **本窗口新增教训**：①前台代理可能提前收工留下"后台复跑中"声明——进程随代理
  终止消失，必须磁盘核验（git log+进程/端口扫描）+resume 补完；②Agent launch
  报 5300002 可能实际在执行，重派前必查 worktree 磁盘提交；③pnpm test:e2e
  位置参数过滤不生效，定向过滤用 pnpm --filter @fit-internal/testing exec
  playwright test --config=../../playwright.config.ts --project=<p> c0X.spec。
- 沿用教训：整页 a11y 扫描必须 disableAnimations；浏览器测试沙箱外+同 worktree
  串行+先查端口；跨 worktree 端口隔离可并行；oxfmt 绝对路径；git 在 worktree 根。

## 基准与分支

- 原始基线（1.x 对照）：`f50d02d44229`；实际开发起点：`a1b194cd20a6966fc7174b55131b8cfe1498c46e`（dev-vite8 HEAD）
- 集成分支：`fit2/integration`，Worktree：`H:\MyCodeSpace\FitUI\.worktrees\integration`
- `.worktrees/` 已入 `.git/info/exclude`；后续 Lead 在集成分支根 .gitignore 正式维护
- 主工作区停留 dev-vite8 保留 1.x 源码对照，不在其中开发

## 已核实并冻结的版本（npm view 实测，2026-12-23）

- vue / @vue/compiler-sfc：3.6.0-rc.20（vue 包自带同版本 runtime-vapor 与 compiler-sfc，vue 导出 ./compiler-sfc）
- vite：8.4.5；@vitejs/plugin-vue：6.1.2（peer vue ^3.6.0-rc.15 ✓、vite ^8 ✓；vapor 支持方式待装包后查源码验证）
- vitest：4.1.12（peer vite ^8 ✓；勿用 npm latest 5.x）；@vitest/coverage-v8 同版本
- vue-tsc：3.4.4（peer typescript >=5.0.0）；typescript 锁 5.9.3（npm latest 已是 7.1.2 原生版，vue-tsc 兼容性未验证，禁用）
- vitepress：2.0.0-alpha.21（自带 vue ^3.5.43 + vite ^8.3.4，与 Vapor 应用版本边界隔离，docs 不用 catalog vue）
- 辅助：jsdom 31.3.0、unplugin-vue-components 32.1.0、oxlint 1.99.0、oxfmt 0.84.0、@playwright/test 1.66.1、@changesets/cli 3.2.0、axe-core 4.14.1
- Node 24.12.0 / pnpm 10.27.0；@types/node 未定（安装时查 npm view @types/node@24 最新再补）

## 阶段 0 已完成

- 集成 worktree 建立；计划已完整阅读（2227 行，后续按章节分段读）
- v2/ 全部骨架完成：根配置（pnpm-workspace catalog 含 @types/node 24.19.5、package.json 13.1 命令接口+pending.mjs、tsconfig、.gitignore、.oxlintrc.json、.oxfmtrc.json）；packages/ui|ai（@geniusmanyxh/fit-ui|fit-ai 2.0.0-alpha.0，publishConfig 切 dist）、theme|icons|composables|shared（@fit-internal/*，shared 禁 vue）；internal/build|generators|testing|config；apps/playground（createVaporApp+vapor SFC，FIT_PLAYGROUND_PORT??5100）、docs（vitepress，FIT_DOCS_PORT??5200，components/ai 占位页）、benchmark；tests/fixtures/vapor-probe 完整夹具；tests 各目录
- pnpm install 完成（独立锁文件；注意本环境默认 frozen-lockfile，改依赖用 --no-frozen-lockfile）
- vitest.config.ts：vue+@vue 全链正则 alias 到 esm-bundler + deps.inline（Node 入口无 Vapor API，详见 ADR-001 第2条，不得回退）；tests/unit/vapor-probe.test.ts + probe-host.vue
- 技术验证通过（证据见 ADR-001）：test:unit 4/4、typecheck 0错、probe:build（CSS 分割 dist/style.css）、playground:build（gzip 16.87kB 基线）、docs:build 2.9s、lint/format 全过
- docs/superpowers/decisions/ADR-001-toolchain-versions.md 已写（版本冻结+兼容矩阵+Vapor defineModel 同步读回陷阱）

## 阶段 0 完成（全部步骤）

- 步骤1/2：浏览器实测 PASS；auto-import 负面结论（ADR-001 第 8 条）；verify.mjs 7/7 PASS；
  fit2-ci.yml；根 .gitignore 加 .worktrees/
- 步骤3：AGENTS.md（根）；specs/{architecture,design-system,migration-inventory}.md；
  plans/execution-plan.md；tasks/{TASKS,P01,P02,P03}.md。
  迁移基线已核实：34 目录/43 导出/332 用例（35 文件，位于 packages/fit-ui/src/F*/**tests**/；
  packages/fit-test 是演示应用不含测试）
- 步骤4：阶段0已按 Conventional Commits 中文提交至 fit2/integration
- 步骤5：p01/p02/p03 worktree 已建，3 个 general-purpose 子代理并行派发
  （P01=Agent A 端口 5101/5201/5301；P02=Agent B 5102/5202/5302；P03=Agent C 5103/5203/5303）

## 阶段 1 完成（集成与验收）

- 串行合并完成：P02（2f36f72）→ P03（64e357e）→ P01；两轮评审 ACCEPTED，
  结论 reports/P0{1,2,3}-review.md；冻结契约 ADR-002（meta 契约/主题机制/覆盖率豁免/
  内部包消费规则/集成修正）。
- Lead 接线完成：scripts（build:ui/ai、test:package/treeshake/e2e/visual/a11y）、
  verify.mjs 14 步、ui/ai 构建 devDeps 与样式源、config-provider workspace 导入与 meta。
- 集成实测：unit 86/86、package 48/48、treeshake 8/8、e2e 36/36（3 浏览器×4 视口）、
  visual 2/2、a11y 2/2、lint/format/typecheck/build:ui/build:ai 全过。
- **浏览器测试必须在沙箱外运行**（Playwright 浏览器写用户 profile/IME 目录，
  沙箱内会被拦截）；其余命令沙箱内即可。
- 遗留：dark 视觉基准与 light 像素一致，阶段 2 D02 接 ConfigProvider 后重生成（ADR-002 第6节）。
- p01/p02/p03 worktree 已注销（验证干净+0未合并后 remove）。
  **残留目录已彻底清理**（阶段2收尾时）：git worktree remove 在 Windows 被
  node_modules junction/长路径打断，留下部分已合并文件副本（非仅缓存，上轮记录有误）；
  用 `rmdir /s /q "\\?\<绝对路径>"`（cmd 脚本落盘执行，bash 内联转义会被吃）清完。
- 阶段1验收提交：9f25824（verify 14/14 PASS）。

## 阶段 2 启动（Lead 公共件已提交）

- ADR-003-stage2-contracts.md 冻结全部跨任务契约；任务卡 tasks/{C01,D01,D02}.md。
- 公共件：shared/demo-protocol.ts（事件名对齐计划9.5）、component-gallery 夹具骨架、
  Playwright 双 webServer（FIT_GALLERY_TEST_PORT??5310）、AGENTS.md 端口表。
- 分支：fit2/c01-button、fit2/d01-docs-shell、fit2/d02-playground（自阶段2启动提交）；
  worktree：.worktrees/{c01,d01,d02}；各 worktree 独立 pnpm install。
- 端口：C01 5104/5314/5324；D01 5105/5315/5325/preview5335；D02 5106/5316/5326。
- 合并后 Lead 验收：docs:build（含 C01 三页）、DemoFrame↔Playground 真实联调、
  dark≠light 基准、全量 verify；随后冻结 C01 设计参考供阶段3+ 引用。
- 阶段2启动提交：beb3c80。三 worktree 依赖已装好。
- 已派发并行开发子代理（general-purpose，后台）：
  C01=6e93e6af-fa76-4d5e-8f42-1e4aa00503b4；
  D01=28a9a302-da1c-4e75-ab3c-08ce0bb7d226；
  D02=5ab6b0f8-b1a7-47ca-99f4-d542209d0ec9。
  完成通知到达后：先核对其报告证据（git log/diff + 复跑关键测试，浏览器测试沙箱外），
  再派独立评审（两轮：需求符合性+工程质量），修复后串行 --no-ff 合并
  fit2/integration（顺序建议 D02→D01→C01 或按依赖），Lead 联调验收+全量 verify，
  更新 PROGRESS/HANDOFF/ADR，回收 worktree，进入阶段3A（C02/C03/C04）。

## 阶段 2 关键约定

- C01/D01/D02 并行（≤3 开发智能体），任务卡 tasks/C01.md、D01.md、D02.md。
- C01 样板（Button/Icon/Divider）通过视觉/交互/无障碍/构建验收后冻结组件开发参考；
  其他组件智能体不得自创视觉规范（design-system.md + C01 样板为准）。
- D02 必须接 FitConfigProvider 主题并重生成 dark 视觉基准。
- 基础组件与 AI 组件文档导航/侧边栏/分类强制隔离（D01 验收项）。

## 阶段 2 评审进展（恢复必读）

- **阶段 2 三任务已串行合并进 integration**：D02（93bed12）→ D01（2ad61d7）→
  C01（4e84758），均 --no-ff 零冲突；每次合并后重跑生成器，最终 4 组件、工作区干净。
  任务分支 tip 存档：C01=a914254、D01=27608f0、D02=1a1ba2d。
- **Lead 全量 verify（合并后）**：前 11 步 PASS（lint/format:check/typecheck/unit/
  build:ui/build:ai/package/treeshake/probe:build/playground:build/docs:build）；
  test:e2e FAIL 于 pnpm 层瞬时错误 ERR_PNPM_RECURSIVE_EXEC_FIRST_FAIL
  "playwright not found"（internal/testing），但 playwright 实际跑完：
  **410 passed + 39 webkit docs.spec 用例 flaky（重试全过），耗时 1.2h（异常偏长）**。
  事后 pnpm --filter @fit-internal/testing exec playwright --version 正常（1.66.1），
  .bin/playwright 存在 → 当时判定瞬时故障（**已被推翻**：见下「阶段 2 收尾已完成项」，
  实为 pnpm 对测试失败退出码的误报 + 82 确定性失败，已修复 214c6cd）。
- ADR-004（阶段 3 启动契约）已写：C01 设计参考冻结、画廊 sections/<task>.vue 分片
  （app.vue Lead 专属接线）、生成产物纪律、端口 env 注入、协同教训、图标消费维持现状、
  docs 单测并入根 projects 决定。
- C01 评审：三独立实例结论一致 ACCEPTED（01b3541 主体 + 325eec2 复核补记 +
  9cf17b3 第三实例补记，均仅改 C01-review.md）。
- C01 三项 minor 已修复（c9ffd81/4564693/50a4785/617c847/a914254）：
  1. 报告 active 75%→70%、neutral 向 bg-surface 混合（CSS 未动）。
  2. registry.ts warn 加 import.meta.env.DEV 守卫（必须规范成员表达式，断言写法
     绕过 vitest env 注入使 stubEnv 失效）+ 顶部三斜线 vite/client 引用 + 生产静默单测。
  3. icon.md 改契约内公开消费方式（自备 FitIconData 经 icon prop/registerIcons）；
     遗留决策项：是否发布公开图标数据集（待 Lead 阶段3+ 决策）。
- Lead 最终复跑（a914254）：unit 125/125、lint 0/0、typecheck ✓、build:ui ✓ 干净、
  package 48/48（首跑偶发失败复跑过）、treeshake 8/8、e2e 132/132（4.8m）、
  a11y 5/5、visual 4/4 基准未变、format:check 仅 2 基线。**C01 验证通过待合并**。
- 端口事实更正：playwright 端口由 env 注入——FIT_TEST_PORT 默认 5303、
  FIT_GALLERY_TEST_PORT 默认 5310（internal/testing/src/playwright/config.ts L11/L14）。
  各 worktree 分配值须以 env 显式传入（C01=5314/5324）；不传则全 worktree 共用默认端口会冲突。
- 观察项（不立案）：test:package Windows 偶发失败（复跑即过，疑并发资源争用）；
  e2e firefox-tablet fixture-host 偶发 flaky；spinner 0.8s 硬编码；types.ts 未集中 Emits/Slots/Expose。
- 代理基础设施教训（本窗口实证）：后台 Agent 可能 launch 报 5300002 却实际执行、
  或虚报中间 SHA（d493a54/9137b56 对象库无）；同 worktree 曾出现多实例并发覆盖战
  （最终收敛一致）。规则：修复/评审优先前台派发；后台代理须等完成通知后以磁盘
  git log/cat-file 核验，勿信中间声明；派发前确认无同 worktree 活跃实例。
- 评审已完成：D01 ACCEPTED（复审报告 27608f0，dist 懒加载取证 + e2e 10/10）；
  D02 ACCEPTED（f077979）+ minor 修复 Lead 验证通过（1a1ba2d，复跑 e2e 21/21 +
  a11y 4/4 + visual 3/3 差异 1296000 基准未变）。C01 Lead 核验：unit 124、e2e 132、
  a11y 5、visual 4、package 48、treeshake 8、lint/typecheck/build:ui 全过。
- C01 md 格式修复（08109ba）Lead 已核验：diff 仅 3 md + C01-report.md（md 部分
  64 insertions/64 deletions 纯表格对齐，代码块/frontmatter 零改动）；复跑
  format:check 仅剩 2 个基线文件（full.ts/whitelist.ts）；git diff --check 通过。
- 合并预演已按最新 tip 重跑（只读 merge-tree）：D02/D01/C01 对 2d49116 均零冲突。
- 收件箱旧通知「阶段2 worktree 创建沙箱失败」为历史残留——4 个 worktree 均已核实健康，
  无需处理。
  integration=650082c（含 a415a95 生成器格式修复、6ce5e0e 阶段3A任务卡、合并预演零冲突结论）。
- 运行中后台代理：无（全部已完成并核验）。
- 代理存档 ID（如需修复/追问再 resume）：D01 开发=28a9a302-da1c-4e75-ab3c-08ce0bb7d226；
  D01 评审=748d6661-0936-429c-ae5a-a47fc3763953；D02 评审=6db162a8-533e-4605-b4e5-984c758b6ec9；
  D02 开发/修复=5ab6b0f8-b1a7-47ca-99f4-d542209d0ec9（已完成）；
  C01 开发/修复=6e93e6af-fa76-4d5e-8f42-1e4aa00503b4（已完成 a914254）；
  C01 评审实例=116b9f5d-576f-4020-ae49-db195697c1b8 / 9492994d-af70-41d3-9c1f-e2563c3993e6 /
  821fdf4d-01e3-4507-ab07-4e3981b02c3a（均已完成）。
- D01 评审详情与 D02 偏差清单见 PROGRESS.md「阶段 2 评审与修复记录」。
- 本窗口新增陷阱：新文件先 pnpm exec oxfmt（拒绝含 .. 的路径，用绝对路径）；
  同一 worktree 禁并发浏览器测试进程（跨 worktree 端口隔离可并行）；Read 偶发陈旧，
  以 git diff 为准；任务分支 format:check 会报 packages/ai/src/full.ts 与
  generated/whitelist.ts 两文件（基线既有，integration a415a95 已修复，不计入子代理问题）。
- 阶段 2 收尾已完成项（Lead，提交 1fb384c + 214c6cd）：
  1. **e2e 复跑判决**：492 用例 410 passed / 82 failed，全确定性：80 例 clipboard
     权限仅 Chromium 支持（firefox/webkit newContext 抛 Unknown permission）+
     2 例 VPSwitchAppearance 窄视口双实例/隐藏。D01 自检只跑 chromium-desktop 所致。
  2. **pnpm "playwright not found" 已破**：对照实验证明是 pnpm recursive exec 对子进程
     非零退出的误报措辞，bin 从未丢失；无需查 shim/回收站。上轮记录不完整。
  3. **修复 214c6cd**（仅 docs.spec.ts）：clipboard 仅 chromium grantPermissions，
     firefox/webkit 注入 writeText 决议桩（拒绝用例后注册桩覆盖）；主题开关取
     :visible 实例，无则先点 button.VPNavBarHamburger。
  4. **画廊分片 1fb384c**：sections/c01.vue（fragment 根 DOM 等价）+ app.vue Lead
     接线层；docs-bridge 并入根 vitest projects、删 apps/docs 本地配置。
     unit 142/142、typecheck/lint/format 全过、画廊 build ✓。像素等价待 visual 验证。
  5. 观察项留 Q01：docs.spec 每项目 beforeAll 重复 build docs（12 次）是 1.1h 主因。
- **门禁链 begqiaiido 已完成**（exit 0 为链尾 a11y；e2e/visual 各自非零，见下）：
  e2e 489/492（仅 tablet-768 主题联动×3 浏览器）、visual 3/5（playground 主题基准
  过期）、a11y 7/7。**画廊 visual 2/2 且基准未重生成＝分片像素等价成立**。
- **两项根因已判决修复（Lead 集成修正，待提交）**：
  1. e2e tablet-768：768px 恰为 VitePress 断点——汉堡按钮 <768 才显示、主题开关
     ≥768 收进 VPNavBarExtra「更多」flyout。214c6cd 只覆盖 desktop/mobile。
     修复 docs.spec.ts：无可见开关时先查可见汉堡，无则点 `.VPNavBarExtra button`。
     定向复跑 chromium/firefox/webkit-tablet 3/3 过。
  2. visual playground light/dark 各 6669px(1%)：demos.ts glob 扫描 examples，
     C01 合并使首页索引 2→9 条，D02 基准为合并前内容。diff 图实证差异仅列表区，
     页头/开关/背景像素一致＝合法内容增长非回归。Lead 重生成基准后 visual 5/5、
     明暗差异 1296000。规则补入 ADR-004 §2（playground 主题基准归 Lead 维护）。
     修改文件 lint 0/0、typecheck ✓、format:check 全 clean。
- 下一步：
  1. 最终全量 e2e 复跑确认 492/492（后台）→ 提交 Lead 集成修正 + 进度落盘。
  2. 建 c02/c03/c04 worktree（base=当时 integration tip）+ pnpm install（frozen）
     → **前台并行**派发 3A 三代理（一条消息三个 Agent 调用；任务卡
     tasks/C02/C03/C04.md 已就绪，必读 ADR-004；派发消息含 base SHA + 端口 env +
     落盘纪律；端口 C02 5107/5317/5327、C03 5108/5318/5328、C04 5109/5319/5329）。
  3. ~~回收 c01/d01/d02 worktree~~ **已完成**（门禁链等待期执行）：三分支
     0 未合并提交核验后 remove；junction/长路径残留用 `\\?\` 前缀 rmdir 清完；
     p01/p02/p03 同类残留一并清理。`.worktrees/` 现仅剩 integration。
     分支 fit2/{c01-button,d01-docs-shell,d02-playground,p01-build,p02-theme,p03-testing}
     保留作存档（tip 见上）。

## 阶段 3A 启动记录（Lead）

- 门禁修正提交 **a0d54a5**（docs.spec tablet flyout + playground 基准重生成 +
  ADR-004 §2 基准所有权 + 进度落盘）。
- worktree 已建（base=a0d54a5）：.worktrees/{c02,c03,c04}，分支
  fit2/{c02-display,c03-content,c04-form}；三 worktree pnpm install 全部完成
  （c04 Done in 10m 6.5s），git status 干净、HEAD=a0d54a5 已核验。
- **后台命令全部完成，无运行中命令**：最终全量 e2e（integration/v2，沙箱外，
  默认端口，retries=0）**492/492 passed（17.5m，===E2E_FINAL_EXIT=0===）**。
  阶段 2 门禁全绿，验收完成。
- 3A 三代理已**前台并行**派发（一条消息三个 Agent 调用，general-purpose；
  派发消息含 base SHA a0d54a5 + worktree 路径 + 任务卡路径 + 必读 ADR-001~004 +
  端口 env 显式注入 + 落盘纪律 + 禁改 app.vue/公共配置/锁文件 +
  报告路径 reports/C0X-report.md）。
  端口 env：FIT_TEST_PORT / FIT_GALLERY_TEST_PORT（C02 5317/5327、C03 5318/5328、
  C04 5319/5329；dev 5107/5108/5109 经 FIT_PLAYGROUND_PORT）。
- 3A 回收后流程：独立评审（全新代理两轮）→ minor 可 resume 原开发代理 →
  串行 --no-ff 合并（每次合并后 Lead 重跑生成器 + 接线 sections + 统一维护
  画廊整页与 playground 主题基准）→ 3B（C05/C06/C08）。

## 阶段 3A 评审与修复完成（Lead，恢复必读）

- 三任务最终 tip（修复 diff 已 Lead 磁盘核验合规、工作区干净、端口无残留）：
  **C02=c0fd113、C03=233e80f、C04=b5c9f04**；评审提交 376a6d1/fd62df9/57e6485。
  判决与修复详情见 PROGRESS.md「阶段 3A 评审与修复记录」。
- 首轮派发 C03 调用未实际执行（返回无关内容），重派完成；并行派发后必须逐一
  磁盘核验。C02 修复轮误用 5328 端口、C03 避让用 5338——Lead 复跑必须用正确
  分配端口（C02 5317/5327、C03 5318/5328、C04 5319/5329）。
- Lead 决策：C03 icons 内联可接受（补同步测试）；C04 radio 只读逐项 aria-disabled
  （e2e force click 适配）；C03 自己的 c03 明暗基准已合法重生成（旧基准固化缺陷）。
- 代理存档 ID（修复可 resume）：C02 开发=aaeb3959-f11f-4d51-8fc2-b279ec6cd60e；
  C03 开发=62e5572f-16cf-4bf3-9653-932c4a42c3cb；
  C04 开发=3a34877e-3a4a-4492-b201-8f71128b8073；
  评审：C02=e3859993-03fb-4870-bf4e-4a56e671e28d、
  C03=fc439993-60f8-48a4-b11e-fb2e4c5240f4、C04=92a36415-4154-4dd6-8d2e-1c0254b3cd0b。
- 阶段 3A 合并完成：C02 57122bf → C03 bcd34e3 → C04 8f300b3（生成产物冲突以
  theirs + build:ui 重生成解决），接线 15ae9b9/6fd4a95/94435aa，tip 94435aa；
  静态门禁全绿（unit 373/373、package 48、treeshake 8、lint/format/typecheck/三构建）。
  3B 公共件就绪：ADR-005+任务卡 8af186e、overlay 模块 e97ad8c（单测 7/7）。
- 上述①③④的静态部分已完成，详见下节「阶段 3A 收尾与 3B 预建」。

## 阶段 3A 收尾与 3B 预建（Lead，恢复必读）

- **基准重生成完成（5fb5a1c）**：gallery/playground 明暗 4 张合法内容增长；
  c04 明暗 2 张为合并后 CSS 集合变化致 1404→1405 的 1px 均匀漂移（diff 图实证
  判合法）。visual 11/11、画廊明暗差异 2265120。
  **陷阱：Playwright 1.66 --update-snapshots 默认 = missing 只补缺不覆盖，
  重生成必须先删旧 PNG**。
- **3A 门禁已完成全绿**（sckdiccild）：e2e 864/864（30.6m）+ a11y 36/36，
  E2E_EXIT=0 / A11Y_EXIT=0；日志 `.worktrees/integration/gate-logs/
  {3a-e2e.log,3a-a11y.log}`（在 integration 下）。日志含 ANSI，用 tr -d
  控制字符 + sed 去 ANSI 读取。通知面板曾报 sandbox 字体警告为日志头部
  历史残留，非本次失败。
- **运行中后台命令 oujtjajayu**（沙箱外，integration/v2）：全量 verify 14 步，
  日志 gate-logs/3a-verify.log（尾行 VERIFY_EXIT=）；3B 三 worktree
  pnpm install 并行后台（bejiyixtuq/tbbqchwhtu/nuyjtwialo）。
- c02/c03/c04 worktree 已回收（干净+0 未合并 → remove → cmd `\\?\` rmdir 清残留）。
- **阶段 4 预置（09cfc86 = 当前 integration tip）**：任务卡
  tasks/{C07,C09,C10,C11,D03,Q01}.md + ADR-005 §8 补记（C07 overlay/position.ts
  纯函数、C09 benchmark 两场景、Q01 playwright.config.ts 仅 globalSetup 例外、
  新依赖须 Lead 批准）+ TASKS/AGENTS 端口表（C07 5113/5333/5343 等）。
- **3B worktree 已预建**（base=09cfc86）：.worktrees/{c05,c06,c08}，分支
  fit2/{c05-input,c06-overlay,c08-feedback}；**pnpm install 尚未跑**（等门禁结束）。
- verify.mjs 固定 14 步无步骤选择；全量 verify 须沙箱外后台跑（含浏览器 3 步）。
- 遗留决策项：icons 公开数据集留 R01；docs.spec 重复 build（12 次）留 Q01。
- **阶段 6 任务卡已写（d28eebe）**：tasks/{Q03,Q04,R01}.md + AGENTS 端口续表
  （Q03 5125/5366/5376、Q04 5126/5367/5377、R01 5127/5368/5378）。预批准/待办：
  Q03 package.json 仅 test:perf 一行例外；R01 派发前 Lead 预装
  @changesets/cli@3.2.0（锁文件 Lead 专属）；**fit-ai 版本线差异立案**
  （骨架 2.0.0-alpha.0 vs 计划 16.2 的 1.0.0 线，R01 提案 Lead 裁决）；
  Q04 维持 threshold:0 不得放宽、既有视觉基准禁改（ADR-004 §2）。
- **3A 权威验收通过**：verify 14/14 PASS（VERIFY_EXIT=0，gate-logs/3a-verify.log）。
- **3B 已交付**（base 09cfc86）：C05=269872a、C06=9469485、C08=91e18d3；
  三 worktree 干净。开发代理 ID 与待评审偏差清单见 PROGRESS「阶段 3B 交付与复跑记录」。
- **运行中后台命令**：C05 补跑 lkkrplgrry、C08 补跑 bfxtzwewxy、C06 全链 ptyxqzfosp
  （均沙箱外；日志在各 worktree recheck2.log/recheck.log，尾行 RECHECK*_EXIT=）。
  **三 worktree app.vue 现为 Lead 临时接线（未提交），复跑判决后必须还原**。
- 下一步：
  1. 复跑判决（C05 画廊 24 例 + a11y 55 + visual 13；C08 画廊 12 + a11y + visual；
     C06 全链 unit 428/e2e 132/a11y/visual）→ git checkout 还原三 app.vue → 落盘。
  2. 独立两轮评审（全新代理，禁 resume 开发代理；一条消息 ≤3 并行；
     评审须看实际 diff + 复跑关键验证；偏差清单交评审判决）。
  3. minor 修复（可 resume 开发代理）→ Lead 核验 → 串行 --no-ff 合并
     （每次合并后重生成幂等 + 永久接线 sections/c05|c06|c08.vue）→
     基准重生成（先删 PNG）→ 全量门禁 + verify → 回收 worktree。
  4. 阶段 4：4A 派发 C07/C09/C10（卡已就绪）→ 4B C11/D03/Q01 →
     阶段 5 A01-A03+D04/D05+Q02（**卡已写**：ADR-006 + tasks/{A01,A02,A03,
     D04,D05,Q02}.md，端口表已更新；5A 启动前 Lead 须预置 ai/types.ts +
     生成器 ai 根类型导出扩展 + 安装 markdown-it/@types/markdown-it/shiki/
     composables 并 npm view 锁版本补记 ADR-006 §3）→
     阶段 6 Q03/Q04/R01 + I06 最终集成/候选 tarball/交付报告
     （**卡已写** d28eebe；启动前 Lead 预装 @changesets/cli、裁决 fit-ai
     版本线与 icons 数据集决策，阶段 6 启动 ADR 待冻结）。

## 恢复会话时

1. 读本文件 + PROGRESS.md + tasks/TASKS.md 状态表
2. `git worktree list`、各 worktree `git status --short --branch`、`git log --oneline -5`
3. 若子代理中断：查各 worktree 分支提交与 reports/P0*-report.md，按任务卡续派
   （Agent resume 或新代理带上任务卡+已完成进度）
4. 阶段2进行中：按上方「阶段 2 评审进展」推进评审→合并→联调验收→阶段3A

## 关键计划章节行号（docs/FitUI 2.0 全面重构与多智能体协同开发计划.md）

- 架构/包边界/工具链 81-218；Vapor 规范/禁止项/迁移重点 219-313；目录/命名/API/TS 314-441
- 设计系统（色板/语义色/尺寸/tokens/主题 API）442-612；构建/按需加载 613-761
- 组件清单 C01-C11 762-831；AI 832-959；文档 960-1132；worktree/端口/所有权/任务卡 1133-1342
- 阶段 0-6 排期 1402-1622；测试/命令表/覆盖率/性能 1623-1784；提交规范 1785-1873；评审集成 1874-1968；CI/发布 1969-2050；交付报告模板 2051-2114；最终标准 2115-2227

## 恢复命令

```bash
cd /h/MyCodeSpace/FitUI
git worktree list
git -C .worktrees/integration status --short --branch
```
