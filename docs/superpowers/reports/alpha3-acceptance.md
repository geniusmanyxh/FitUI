# Alpha.3 阶段验收报告 — FitUI 2.0 工程体系升级（E01–E05）

- 阶段：Alpha.3（工程体系升级：CI / 覆盖率 / 性能 / 国际化 / 设计系统）
- 分支：`fit2/e00-integration`（本地，未合并至 `dev-vite8`）
- 基准：`157ac0d`（Alpha.2 验收 tip）
- 验收日期：2026-12-28
- 方案依据：`docs/superpowers/plans/fitui-2.0-upgrade-plan.md` 第四章；契约：`docs/superpowers/decisions/ADR-008-alpha3-engineering-contracts.md`
- 结论：**通过**（E01–E05 全部 ACCEPTED；阶段门禁全部通过；未推送、未发布、未部署）

## 一、任务与集成记录

| 任务 | 分支 | 最终 SHA | 合并提交 | 评审 | 结论 |
|---|---|---|---|---|---|
| E01 优化 CI 持续集成 | `fit2/e01-ci` | `5628e50` | `d8c9785` | `reports/E01-review.md` | ACCEPTED |
| E02 提高测试覆盖质量 | `fit2/e02-coverage` | `1a70706` | `78146d3` | `reports/E02-review.md` | ACCEPTED |
| E03 性能基准制度化 | `fit2/e03-perf` | `6b1d5ca` | `f944582` | `reports/E03-review.md` | ACCEPTED |
| E04 国际化体系 | `fit2/e04-i18n` | `8c54a78` | `45fe3fe` | `reports/E04-review.md` | ACCEPTED |
| E05 设计系统完善 | `fit2/e05-design-system` | `5df4b72` | `f7f4cf9` | `reports/E05-review.md` | ACCEPTED |
| 集成修正 | — | `f2cde56` | — | 见 §3.3 | — |

集成 tip：`f2cde56`（`test(e2e): 修复更新日志标题断言在 alpha.2 版本节下的严格模式冲突`）。

## 二、Alpha.3 验收表

| 验收项 | 目标 | 结果 | 证据 |
|---|---:|---|---|
| CI 五类流程与触发 | 覆盖 `dev-vite8` / `fit2/**` / PR；变更检测纳入根测试/构建/Changesets/工作区配置；Playwright 1.66.1 + 系统依赖；Changesets `baseBranch=dev-vite8`；保留 `pnpm verify`；共享消费夹具串行；失败保留报告/截图/trace/退出码 | ✅ | E01：4 个 workflow（`fit2-ci`/`fit2-nightly`/`fit2-perf`/`fit2-release`）+ `scripts/ci.mjs` 五类流程 + `ci-changes.mjs` + `ci-playwright.mjs` + `step-runner.mjs` + `ci-job-status.mjs`；40 单测；Lead 复跑 YAML 解析 4 文件、verify/verify-release/ci 静态步骤、Chromium 冒烟 1 passed |
| 覆盖率目标 | Statements ≥95%、Lines ≥95%、Functions ≥97%、Branches ≥90%、公共工具 Lines ≥95%（目标 98%） | ✅ | E02：Statements 99.21% / Lines 99.85% / Functions 99.36% / Branches 95.45%；公共工具 13/13 = 100%；阈值固化 `vitest.config.ts` 95/95/97/90；include/exclude 零改动 |
| 性能基准制度化 | 保留 8 场景 + 10% 中位数限制；M1/M2/M3；6 类新场景；真实基准；禁止自动覆盖既有 baseline | ✅ | E03：M1 断言（8+20 场景）、M2 `methodology.mjs`（warmup 3 + runs 10、上中位、nearest-rank P95、best-of-3、局部对照）、M3 消费夹具清理/重装；20 专项场景 + `scenarios-baseline.json`；`tests/perf/baseline.json` 零 diff（sha256 `86babe38…`）；`test:perf` 40 用例、`test:perf:scenarios` 3 用例通过 |
| 国际化体系 | 类型化字典 zh-CN/en-US；默认 zh-CN；嵌套 Provider + 运行时切换；显式 props 优先；未知回退中文；覆盖清单；AI 独立配置 | ✅ | E04：UI 19 组文案 + ARIA；`useLocale`；AI `FitAiConfigProvider`/`useFitAiLocale`（零 Core 导入）；`CONFIG_CONTEXT_KEY` = `Symbol.for('fit-config-context')`；单测 1286 用例；e2e 16 passed；a11y 294 passed |
| 设计系统完善 | 保留深海青；统一语义变量；补齐 7 类状态；暗色检查；品牌色传递到 Teleport；减少动效；状态矩阵共用 | ✅ | E05：primitive +13 令牌、`semantic-tokens.css`、`state-matrix.ts`（8 状态 × 25 组件）；33 UI + 6 AI 组件 CSS 迁移；暗色/品牌色/reduced-motion e2e；docs `/theme/states` + 主题编辑器状态预览；视觉 94 passed、a11y 300 passed |
| 新增跳过测试 | 0 | ✅ | 各任务报告与 diff 核对：无新增 `.skip/.only/.todo`，无删除/弱化既有断言 |
| 未授权依赖升级 | 0 | ✅ | `pnpm-lock.yaml`、`pnpm-workspace.yaml`、`packages/*/package.json` 依赖零 diff；根 `package.json` 仅新增/调整 scripts（E01 5 个、E02 2 个、E03 1 个） |
| 既有门禁保持 | 全部通过 | ✅ | 见 §3.1 阶段验收门禁 |

## 三、门禁与验证证据

### 3.1 阶段验收门禁（`.worktrees/integration`，tip `6ab0ae3` + `f2cde56` 修正后）

日志：`gate-logs/alpha3-acceptance.log`（2026-12-28 02:00–02:19 +08:00）

| 检查 | 结果 |
|---|---|
| `node scripts/verify.mjs --steps=lint,format:check,typecheck,test:unit,build:ui,build:ai,test:package,test:treeshake,probe:build,playground:build,docs:build` | PASS 11/11（unit 95 文件 / 1326 用例；package 93；treeshake 37；overall exit=0） |
| `pnpm test:coverage` | PASS（95 文件 / 1326 用例；Statements 99.21% / Branches 95.45% / Functions 99.36% / Lines 99.85%；公共工具 13/13 100%） |
| `pnpm test:consumer` | PASS（types 9 / styles 14 / examples 4 / size-audit 8） |
| `docs check:api` / `check:coverage` | PASS（35 组件，缺页 0，差异 0；35 covered / 0 pending / 0 missing） |
| `FIT_PLAYGROUND_PORT=5138 pnpm test:perf` | PASS（6 文件 / 40 用例；8 场景中位数 8.8/6.5/3.3/42.4/53.4/28.3/25.4/2.2ms 全部低于基线） |
| `FIT_PLAYGROUND_PORT=5138 pnpm test:perf:scenarios` | PASS（1 文件 / 3 用例；20 场景；sort-10000 归一化 min 228.6 vs 基线 252） |
| `pnpm test:visual` | PASS（94 passed，1.1m） |
| `pnpm test:a11y` | PASS（300 passed，3.2m） |
| `FIT_TEST_PORT=5390 FIT_GALLERY_TEST_PORT=5400 pnpm test:e2e:chromium` | 992 passed / 4 failed（16.1m）：4 个失败均为 `tests/e2e/docs/r01.spec.ts:137` 同一用例（更新日志页新增 alpha.2 版本节后 `getByRole('heading', { name: /基础组件/ })` 严格模式命中 2 个标题）→ 见 §3.3 集成修正；修正后定向复跑 `r01.spec.ts` × 4 Chromium 视口 16 passed（48.5s，`gate-logs/alpha3-r01-rerun.log`） |

### 3.2 各任务 Lead 复跑（任务 worktree，合并前）

| 任务 | 日志 | 结果 |
|---|---|---|
| E01 | `gate-logs/e01-lead-verify.log` | 18 项全绿（lint/format/typecheck/ci-unit 40/unit 1058/build/package 89/treeshake 37/consumer 35/docs 构建+API 0 差异+覆盖 35/35/ci-changes/ci-playwright/verify+verify-release+ci 静态步骤/Chromium 冒烟 1 passed/YAML 解析 4 文件） |
| E02 | `gate-logs/e02-lead-verify.log` | 12 项全绿（coverage 84 文件 1231 用例 99.18/95.43/99.32/99.84；公共工具 100%；package 93/treeshake 37/consumer 35/docs 35） |
| E03 | `gate-logs/e03-lead-verify.log` / `e03-lead-verify2.log` / `e03-lead-verify3.log` | 三轮：首轮 13/14（专项守卫 2 次失败）→ 第一轮修复 9/10（sort-10000 仍失败）→ 第二轮修复 9/9 全绿（perf 40 用例、perf:scenarios 连续 3 次、coverage 99.18/95.43/99.32/99.84、package 93） |
| E04 | `gate-logs/e04-lead-verify.log` | 15 项全绿（unit 91 文件 1286 用例/coverage 99.21/95.45/99.35/99.85/visual 59/a11y 294/e2e-e04 16） |
| E05 | `gate-logs/e05-lead-verify.log` | 15 项全绿（unit 95 文件 1326 用例/coverage 99.21/95.45/99.36/99.85/visual 94/a11y 300/e2e-desktop 201） |

### 3.3 集成修正（`f2cde56`）

- **问题**：`tests/e2e/docs/r01.spec.ts:137` 断言 `getByRole('heading', { name: /基础组件/ })` 唯一匹配；Alpha.2 本地候选 `7cb112c` 在 `apps/docs/changelog/index.md` 新增 `2.0.0-alpha.2` 版本节（含「基础组件」「AI 组件」标题）后，页面出现 2 个匹配标题，Playwright 严格模式报错（4 个 Chromium 视口各 1 次）。Alpha.2 阶段验收未运行全量 e2e，故当时未暴露；非产品回归。
- **修正**：`tests/e2e/docs/r01.spec.ts` 两处标题断言改为 `.first()`（注释说明多版本节），仅测试文件 3 行改动。
- **验证**：`FIT_TEST_PORT=5390 FIT_GALLERY_TEST_PORT=5400 pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --project=chromium-* tests/e2e/docs/r01.spec.ts` → 16 passed（48.5s）。

### 3.4 未执行 / 环境限制（如实记录）

1. **Firefox / WebKit 未安装**：本机仅 Playwright `chromium-1260` / `chromium_headless_shell-1260` / `ffmpeg-1013`；`pnpm verify` 默认全量（12 项目 e2e）与 `verify:release` 默认全量（含三浏览器 e2e）未执行。已执行：Chromium 4 视口全量 e2e（996 用例，修正后全部通过）、visual 94、a11y 300、消费侧真实浏览器验证。三浏览器矩阵由 E01 `fit2-nightly.yml` / `fit2-release.yml` 在安装浏览器与系统依赖后执行。
2. **GitHub Actions 未真实触发**：本地无远程推送；E01 workflow 经 YAML 解析 + 脚本真实执行 + 静态断言验证；GitHub 表达式与 `fitui-perf` self-hosted runner 配置待首次推送后观察。
3. **`run.mjs --legacy`**：主工作区无 1.x 预构建 dist，未运行（环境限制）。
4. **`test:perf` 环境敏感**：本机共享负载存在间歇性 4–6 倍慢窗口；既有 8 场景保持绝对 10% 中位数口径（高负载窗口可能误报），专项场景使用局部对照归一化 + best-of-3/最小样本 + 逐场景门槛；本次阶段验收运行全部通过，`tests/perf/baseline.json` 未修改。
5. **固定设备性能 runner**：`fit2-perf.yml` 默认 `runs-on: fitui-perf`（self-hosted），可用仓库变量 `FIT_PERF_RUNNER` 覆盖；新场景基线来自 Intel i9-14900HX，固定设备硬件不同时首次运行后需复核门槛。

## 四、实际解决的问题

1. **CI 体系**：从单 `verify` 作业升级为 PR / 集成 / 夜间 / 固定设备性能 / 发布候选五类流程；变更检测（根测试/构建/Changesets/工作区配置触发 full）；Playwright 冻结版本校验与 `--with-deps`；Changesets `baseBranch` → `dev-vite8`；共享串行执行器保留失败步骤实际退出码与汇总日志；失败产物上传。
2. **覆盖率质量**：Statements 93.11→99.21%、Lines 93.49→99.85%、Functions 96.64→99.36%、Branches 85.97→95.45%；公共工具 76.92→100%；阈值固化 95/95/97/90；新增 173 单测 + 4 包验收用例（七类优先领域 + 生成入口 + 边界分支）。
3. **性能基准制度化**：M1 后置负载断言（8+20 场景 + 静态守卫 + 负向注入）；M2 统一口径（warmup 3 + runs 10、上中位、nearest-rank P95、best-of-3、局部对照）；M3 消费夹具失败清理/重装；6 类 20 个专项场景 + 真实基线 + 负载归一化守卫；既有 8 场景 baseline 零改动。
4. **国际化体系**：UI 19 组组件文案与 ARIA 接入 zh-CN/en-US 类型化字典（默认 zh-CN、嵌套 Provider、运行时切换、显式 props 优先、未知回退中文）；AI 独立 `FitAiConfigProvider`/`useFitAiLocale`（零 Core 导入）；`CONFIG_CONTEXT_KEY` 全局 Symbol 跨包互操作；长文案布局防护；i18n 指南与 25+ 文档更新。
5. **设计系统完善**：primitive +13 令牌与 `semantic-tokens.css`（排版/动效/状态层/明暗阴影/遮罩）；33 UI + 6 AI 组件 CSS 迁移语义令牌并补齐 Focus/Hover/Active/Disabled/Loading/Readonly/Error 与 reduced-motion；修复暗色光晕与 hover 覆盖 focus/校验边框；共享状态矩阵数据源（8 状态 × 25 组件）接入 docs `/theme/states`、主题编辑器状态预览与视觉回归（34 张新基准）。

## 五、剩余风险与下一阶段建议

- **跨浏览器矩阵**：Firefox/WebKit 未在本地运行；首次推送后需在 CI 观察 `fit2-nightly.yml` / `fit2-release.yml` 全量结果（e2e 颜色断言已用正则兼容 `color-mix` 序列化差异）。
- **PERF-02**：Table 10 列 × 10000 行排序首轮实测中位数 14.5s / P95 38.3s（5 列 2.8s、3 列 ~1.0s），疑似 Vapor keyed diff/行重建；组件源码未改，建议作为 Beta 前性能专项归因。
- **固定设备性能 runner**：`fitui-perf` self-hosted runner 尚未配置；新场景基线来自 Intel i9-14900HX，固定设备硬件不同时需复核门槛。
- **e2e 失败自动截图**：`internal/testing/src/playwright/config.ts` 未启用 `screenshot: 'only-on-failure'`（E01 报告建议），可后续评估。
- **i18n 语言范围**：仅 zh-CN / en-US，其他语言标记回退 zh-CN；后续扩展需同步字典类型与测试。
- **本地候选版本**：Alpha.3 为工程体系阶段，未新增 Changeset；是否产出 alpha.3 本地候选版本由负责人决定。
- **交付边界**：全部本地 `fit2/e00-integration`；`dev-vite8` 未动（`625a4a4`）；未推送、未发布、未部署。worktrees `.worktrees/e01..e05` 保留供审计；crew 线程 FITU-8..FITU-12 已归档。

## 六、Alpha.3 验收结论

E01–E05 全部 ACCEPTED；阶段门禁（verify 非浏览器 11 步、coverage、consumer、docs 检查、perf、perf:scenarios、visual、a11y、Chromium 4 视口 e2e 996 用例）全部通过；未授权依赖升级 0、新增跳过测试 0。**Alpha.3 阶段验收通过。**
