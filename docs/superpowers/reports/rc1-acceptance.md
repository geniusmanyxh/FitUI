# RC.1 发布候选验收报告 — 本地候选 2.0.0-rc.1 / 1.0.0-rc.1

- 验收人：Lead（Captain FitUI）
- 验收日期：2027-01-01
- 阶段：RC.1（方案 `docs/superpowers/plans/fitui-2.0-upgrade-plan.md` §8.1 八项清单；契约 `docs/superpowers/decisions/ADR-011-rc1-release-candidate-contract.md`）
- 集成分支：`fit2/rc-integration`（从 `dev-vite8` @ `cbd07f3` 创建）；验收代码 tip `5305ef2`（版本落盘 `5018bc4`、冻结基线版本字段刷新 `5305ef2`；本报告与门禁日志提交紧随其后）
- 候选版本：`@geniusmanyxh/fit-ui@2.0.0-rc.1`、`@geniusmanyxh/fit-ai@1.0.0-rc.1`（**本地候选**：不发布 npm、不打正式 tag、不推送远程、不部署、不合并 `dev-vite8`）
- 结论：**RC.1 验收通过（ACCEPTED）** — 方案 §8.1 八项清单逐项达标（§二）；非浏览器发布门禁 20 步中 19 步一次通过，`test:perf` 在设备负载下失败后于空闲时复跑通过（归因见 §4.3）；Chromium 浏览器门禁 e2e 1492/36/0、visual 169/0、a11y 518/2（2 项为既有外部 URL 环境问题）通过。

## 一、任务完成情况

| 任务 | 内容 | 分支 | 合并提交 | 评审 | 结论 |
| --- | --- | --- | --- | --- | --- |
| R02 | 公开 API 冻结清单与变更对比检查 | fit2/r02-api-freeze | `9d9010a`（基线按 Beta.3 刷新 `d73bbc1`） | `reports/R02-review.md` | ACCEPTED |
| R03 | 公开包声明与 exports 审计 | fit2/r03-package-audit | `06263fd` | `reports/R03-review.md` | ACCEPTED |
| R04 | 旧公开导出（43）与旧测试（332）迁移核对 | fit2/r04-migration-audit | `5d12c3d` + 复核修复 `2c3f6eb` | `reports/R04-review.md` | ACCEPTED |
| R05 | 1.x → 2.0 迁移参考应用 `apps/migration-example/` | fit2/r05-migration-example | `91ee4ff` | `reports/R05-review.md` | ACCEPTED |
| R06 | AI 工作台参考应用 `apps/ai-workspace-example/` | 移交 Beta.3 A09 | `64243f8`（经 Beta.3 合并 `07cafd0`） | `reports/A09-review.md` | DONE（A09 ACCEPTED，R09 复验） |
| R07 | 工具链与浏览器兼容矩阵 | fit2/r07-compat-matrix | `8f45245` | `reports/R07-review.md` | ACCEPTED |
| R07F | 修复 Firefox 下 `FitTimePicker` 列容器进入 Tab 序列 | fit2/r07f-timepicker-tab | `85c6b95` | `reports/R07F-review.md` | ACCEPTED |
| R08T | 测试稳定性：api-freeze CLI 用例显式超时（断言不变） | fit2/r08t-api-freeze-timeout | `d7460f4` | `reports/R08T-review.md` | ACCEPTED |
| R08 | 升级指南、FAQ、版本变更说明与已知限制 | fit2/r08-release-docs | `dbe0f8e`（评审 `0cd3bc3`） | `reports/R08-review.md` | ACCEPTED |
| R09 | 本地候选版本 2.0.0-rc.1 / 1.0.0-rc.1 与 RC.1 验收 | fit2/rc-integration（Lead） | `5018bc4`（版本）+ `5305ef2`（基线版本字段） | 本报告 | ACCEPTED |

- Beta.3（A04–A09，`fit2/beta3-integration` @ `4116857`）先于 RC.1 执行并已验收（`reports/beta3-acceptance.md`），已 `--no-ff` 合并入 `fit2/rc-integration`（`07cafd0`），冻结基线随后刷新（`d73bbc1`）。
- 全部任务 worktree 与分支已清理（保留 `fit2/beta3-integration` 阶段分支与 `fit2/rc-integration` 集成分支）；crew 线程 FITU-27..FITU-40 已归档。

## 二、方案 §8.1 八项清单逐项结论

| # | 方案 §8.1 清单 | 结论 | 证据 |
| --- | --- | --- | --- |
| 1 | 冻结公开组件名称、属性、事件、插槽及类型 | **达标** | `docs/superpowers/api/public-api-freeze.json` 冻结基线：`@geniusmanyxh/fit-ui` 55 组件 / 179 类型 / 89 导出子路径 / 80 公开值；`@geniusmanyxh/fit-ai` 15 组件 / 37 类型 / 35 导出子路径 / 19 公开值。R07F 缺陷修复不改公开 API；`pnpm check:api-freeze` 在 R09 验收 tip 差异 0 条（`gate-logs/r09-lead-verify.log`）。 |
| 2 | 对 Core 和 AI 生成公开 API 清单，建立变更对比检查 | **达标** | `scripts/check-api-freeze.mjs`（纯函数 + CLI，`--write` 仅 Lead 重建基线）+ 根脚本 `check:api-freeze` 接入 `verify`（16 步）、`verify:release`（21 步→23 步）、`scripts/ci.mjs` integration；`tests/unit/scripts/api-freeze.test.ts` 16 项（基线一致、差异检测正反例、CLI/临时副本真实差异）；R08T 为 6 个全量快照/CLI/临时副本用例设 30s 显式超时（断言零改动）。R09 版本落盘后刷新基线仅两包 `version` 记录字段变化（`5305ef2`）。 |
| 3 | 审计所有公开包声明和 exports | **达标** | R03 `tests/package/package-audit.ts` + `package-audit.test.ts`（14 测试纳入 `test:package` → 12 文件/107）：`@geniusmanyxh/fit-ui` 41 组件 / 89 子路径 / 134 目标，`@geniusmanyxh/fit-ai` 14 组件 / 35 子路径 / 53 目标；tarball 洁净（无 `workspace:`、无私有运行时依赖、无源码/测试残留）；**未发现需修复的真实缺陷**，`package.json` 零改动。R09 候选 tarball 复核见 §三。 |
| 4 | 重新核对原有 43 个公开导出的迁移结果及 332 条旧测试对应关系 | **达标** | R04 `reports/RC-migration-audit.md`：43/43 导出（等价 4 / 改名 0 / 破坏替代 39 / 移除 0）、332/332 旧测试（241 等价 / 50 改名 / 41 破坏替代）、4 条改判（progress#10 / table#21 / tabs#8 / breadcrumb#5）、R01 勘误 §五 9 项；`tests/unit/docs-api-check/migration-audit.test.ts`（7 项）机器一致性校验；`Q01-migration-matrix.md` 顶部核对说明；`guide/migration.md` 事实修正并由 R08 写入升级指南「RC.1 核对结论与 R01 勘误」。 |
| 5 | 提供一个可运行的 1.x → 2.0 迁移参考项目 | **达标** | R05 `apps/migration-example/`（`@fit-apps/migration-example`，27 文件 / 4,242 行，「用户资料与权限设置」）：三种样式契约、8 项迁移前后对照 + 3 样式契约卡、`FitConfigProvider` 明暗持久化、Table 浅层响应式、本地模拟异步；接入 `verify`（18 步）/`verify:release`（23 步）/`ci.mjs`（20 步）与 Playwright webServer；`tests/consumer/migration-example.test.ts`（仓库外 tarball 独立消费 + 严格 `vue-tsc` + 默认配置加载器 `vite build`）；`apps/docs/guide/migration-example.md`。R09 复验：`migration-example:build` PASS、consumer 通过、Chromium e2e 四视口、visual 3、a11y 7 全通过。 |
| 6 | 完成订单管理和 AI 工作台完整流程验收 | **达标** | 订单管理：C15 `apps/admin-example/`（Beta.2 已验收，`reports/beta2-acceptance.md`）；AI 工作台：A09 `apps/ai-workspace-example/`（Beta.3 已验收，`reports/beta3-acceptance.md` §3.4 八项流程全覆盖，使用全部 14 个 AI 组件 + 本地模拟流式服务）。R09 复验：两应用 `admin-example:build` / `ai-workspace-example:build` PASS；`tests/consumer/admin-example.test.ts` / `ai-workspace-example.test.ts` 随 `test:consumer:types` 通过；Chromium 全量 e2e（含两应用 spec × 四视口）、visual 169（含两应用基准）、a11y 518 全部通过（除既有 2 项环境问题）。 |
| 7 | 输出真实验证过的工具链和浏览器兼容矩阵 | **达标** | R07 `reports/RC-compatibility-matrix.md`：工具链逐项精确命中（Node v24.11.1 对 ADR-001 记录 24.12.0 为 patch 偏差，已记录）；Chromium 全量 e2e 1492/36/0、visual 169/0、a11y 514/2（既有 `q04-core` 外部 URL 环境问题）；12 项目首跑 4458/18/108（3.1h）→ 14 项测试基础设施最小修复 + 4 项 Firefox `FitTimePicker` Tab 焦点缺陷（R07F 修复：三列 `.fit-time-picker__list` 加 `tabindex="-1"`，b03 12 项目 84/84、visual 4/4、a11y 11/11）；修复后 12 项目全量未重跑已如实披露。R09 复验见 §4.2。 |
| 8 | 提供升级指南、常见问题、版本变更说明及已知限制 | **达标** | R08：`apps/docs/guide/migration.md` 升级为完整 1.x → 2.0 升级指南（前置条件、样式契约、Vapor 约束与陷阱、参考应用；43 导出行 RC 分类；RC 审计 §五 9 项 R01 勘误；常见迁移错误 11→19）；新增 `guide/faq.md`（11 主题）与 `guide/known-limitations.md`（任务卡全部条目 + 证据）；`changelog/index.md` 新增 `2.0.0-rc.1 / 1.0.0-rc.1` 条目；侧栏与交叉链接；docs e2e 108 + r01 16、a11y docs 18（9 页 × 明暗）通过。 |

## 三、本地候选版本与包产物

### 3.1 changesets 落盘（提交 `5018bc4`）

- 流程：`pnpm exec changeset pre exit` → `pnpm exec changeset pre enter rc` → 新增 `.changeset/rc-1-release.md`（`'@geniusmanyxh/fit-ui': minor`、`'@geniusmanyxh/fit-ai': minor`，描述 Beta.1/Beta.2/Beta.3/RC.1 变更）→ `pnpm exec changeset version`。
- **预发布计数说明**：冻结的 `@changesets/cli@3.2.0` 在切换预发布 tag 时不重置计数（`getPreVersion` = 当前版本 prerelease 第二段 + 1；上游 changesets#2324 行为），直接从 `2.0.0-alpha.2` / `1.0.0-alpha.2` 运行会产出 `2.0.0-rc.3` / `1.0.0-rc.3`（已在临时目录复现）。为落盘方案与 ADR-011 目标 `2.0.0-rc.1` / `1.0.0-rc.1`，Lead 在 `changeset version` 前将两包 `package.json` 版本临时置为 `2.0.0-rc.0` / `1.0.0-rc.0`（不提交），由 `changeset version` 产出：
  - `packages/ui/package.json`：`"version": "2.0.0-rc.1"`；`packages/ai/package.json`：`"version": "1.0.0-rc.1"`，`peerDependencies` 保持 `"@geniusmanyxh/fit-ui": "workspace:^"`（`peerDependenciesMeta` 可选），未引入其他 package.json 改动。
  - `.changeset/pre.json`：`{ "mode": "pre", "tag": "rc" }`；变更集移入 `.changeset/pre/rc-1-release.md`（与既有 3 个 `.changeset/pre/*.md` 并列）。后续变更集将产出 `rc.2`（临时目录已验证）。
  - 该偏离已记入 ADR-011 §1 修订与 `tasks/R09.md` 执行记录。
- `apps/docs/changelog/index.md` 的 `2.0.0-rc.1 / 1.0.0-rc.1` 条目、`guide/faq.md` 与 `guide/known-limitations.md` 中的候选版本号与 `package.json` 一致（核对无差异）。

### 3.2 冻结基线版本字段刷新（提交 `5305ef2`）

- 版本号变更后 `pnpm check:api-freeze` 仍差异 0 条（CLI 比较忽略 `version`），但 `tests/unit/scripts/api-freeze.test.ts` 两项断言（快照与已提交基线深度一致、基线 `version` 与 `package.json` 一致）因基线记录仍为 `alpha.2` 失败。
- Lead 执行 `pnpm check:api-freeze --write`：`docs/superpowers/api/public-api-freeze.json` 仅两处 `version` 记录变化（`1.0.0-alpha.2` → `1.0.0-rc.1`、`2.0.0-alpha.2` → `2.0.0-rc.1`），公开 API 结构零变化；`api-freeze.test.ts` 16/16 通过。

### 3.3 候选 tarball（本地 `pnpm pack`，不入库）

产物位于 `C:/Users/16245/.capy/work/resolve/r09-pack/`（工作区外，未提交）：

| 包 | 文件 | 字节 | sha256 | packed manifest 摘要 |
| --- | --- | ---: | --- | --- |
| `@geniusmanyxh/fit-ui@2.0.0-rc.1` | `geniusmanyxh-fit-ui-2.0.0-rc.1.tgz` | 244,817 | `82ff4640a26b72b63bdee6b241500f5d17b1f5f51c52fb9acc6f490246aee024` | version 2.0.0-rc.1；peer `vue ^3.6.0-rc.20`；无 dependencies |
| `@geniusmanyxh/fit-ai@1.0.0-rc.1` | `geniusmanyxh-fit-ai-1.0.0-rc.1.tgz` | 69,073 | `f312921332b5ffe8e15ef85c2ef22dfbda60a7062c2edb7495ef53dee73e4a74` | version 1.0.0-rc.1；peer `vue ^3.6.0-rc.20` + `@geniusmanyxh/fit-ui ^2.0.0-rc.1`（optional）；dependencies `markdown-it 15.2.1`、`shiki 4.8.2` |

与 R03 审计记录（ui 244,724 B / ai 69,080 B）差异来自版本字符串长度与 gzip 波动，无结构变化；tarball 洁净性由 `test:package`（12 文件/107，含 `package-audit.test.ts`）与 `test:consumer` 真实 tarball 独立消费夹具复验通过。

## 四、验证证据（Lead 在验收 tip `5305ef2` 复跑）

日志：`gate-logs/r09-lead-verify.log`（主日志）、`gate-logs/verify-release-summary-attempt2.log`（20 步汇总）、`gate-logs/verify-release-summary-test-perf-rerun.log`（`--steps=test:perf` 单步复跑汇总）、`gate-logs/r09-lead-verify-attempt1-killed.log`（首次尝试，见 §4.4）。环境：Windows 11 / Node v24.11.1 / pnpm 10.27.0 / Playwright 1.66.1（chromium-1260 等）。

### 4.1 非浏览器发布门禁（`pnpm verify:release --steps=<20 个非浏览器步骤>`）

`FIT_CONSUMER_CACHE_DIR=.../fitui-lead-cache-r09`；步骤串行。汇总（`verify-release-summary-attempt2.log`）：

| 步骤 | 结果 | 耗时 | 关键计数 |
| --- | --- | ---: | --- |
| lint | PASS | 1.5s | 0 warnings / 0 errors |
| format:check | PASS | 1.5s | All matched files use the correct format |
| typecheck | PASS | 42.3s | vue-tsc 无错误 |
| check:api-freeze | PASS | 1.7s | 差异 0 条（ai 15/37/35/19；ui 55/179/89/80） |
| test:unit | PASS | 310s | 155 文件 / 2189 测试通过 |
| test:coverage | PASS | 294s | 155 文件 / 2189 通过；All files 98.36 / 94.25 / 98.94 / 99.57；公共工具 13/13（100%，阈值 95%） |
| build:ui | PASS | 24s | 生成 41 个组件入口并构建完成 |
| build:ai | PASS | 14s | 构建完成 |
| test:package | PASS | 351s | 12 文件 / 107 测试通过（含 `package-audit.test.ts`、`example-source.test.ts`、`style-deps.test.ts`） |
| test:treeshake | PASS | 290s | 6 文件 / 37 测试通过 |
| test:consumer | PASS | 617s | types 5 文件/12（含 `admin-example` / `ai-workspace-example` / `migration-example` 真实 tarball 消费）；styles 4/14；examples 1/4；size-audit 1/8 |
| probe:build | PASS | 7.7s | Vapor 探针构建通过 |
| playground:build | PASS | 8.0s | 通过 |
| admin-example:build | PASS | 5.1s | 通过 |
| ai-workspace-example:build | PASS | 6.0s | 通过 |
| migration-example:build | PASS | 6.1s | 通过 |
| docs:build | PASS | 19.3s | VitePress 构建完成（无死链） |
| docs:check:api | PASS | 1.4s | 合计 41 组件，缺页 0，差异 0 条 |
| docs:check:coverage | PASS | 1.2s | 合计 35 目录：covered 35 / pending 0 / missing 0 |
| test:perf | FAIL（负载）→ 复跑 PASS | 46s → 8.8s | 首次运行 1 failed / 39 passed（8 场景统一变慢，见 §4.3）；空闲复跑 `pnpm test:perf` 40/40 通过（button-mount 9.3ms、button-update 7.1ms、input-update 3.3ms、table-render 37.5ms、table-sort 62.1ms、bubble-list 28.8ms、streaming 37.5ms、dialog-cycle 2.7ms）；`pnpm verify:release --steps=test:perf` 单步复跑 PASS exit=0 |

`test:perf:scenarios`（不在 verify:release 23 步内，额外执行）：负载下两次失败（controlMedian 9.3–10.9ms）→ 空闲复跑 **3/3 通过**（20 场景全部基线内，controlMedian 2.0–2.7ms）。`tests/perf/*` 基线与门槛零改动。

### 4.2 浏览器门禁（Chromium，R09 验收 tip）

| 命令 | 结果 | 耗时 | 退出码 | 说明 |
| --- | --- | ---: | ---: | --- |
| `pnpm test:visual` | **169 passed / 0 failed** | 1.9m | 0 | `visual-chromium`，1440×900 明/暗，170 PNG 基准零改动 |
| `pnpm test:a11y` | **518 passed / 2 failed** | 5.4m | 1 | 2 项为既有 `q04-core` `avatar/fallback` 明/暗外部 URL（`https://invalid.example.com/broken.png`）5s 内未 404 回退的环境问题（Beta.2 / R07 已记录，未改测试）；较 R07（514 通过）新增 4 例来自 R08 的 FAQ / 已知限制两页（明/暗）；无新增 serious/critical 违规 |
| `pnpm test:e2e:chromium` | **1492 passed / 36 skipped / 0 failed** | 23.7m | 0 | Chromium 四视口全量（组件、AI、集成、画廊、docs、6 个参考应用、移动专项）；36 跳过为 `q04-mobile` 在非 mobile-390 视口按设计跳过 |

- 端口：`FIT_TEST_PORT=5437`、`FIT_GALLERY_TEST_PORT=5447`、`FIT_ADMIN_TEST_PORT=5148`、`FIT_AI_WORKSPACE_TEST_PORT=5163`、`FIT_MIGRATION_TEST_PORT=5153`；docs e2e spec 自启预览 5356/5358/5359/5379；运行前后无残留监听，未干扰主工作区 5100/5385。
- **Firefox / WebKit**：未在 R09 重跑全量 12 项目（约 3.1h）。沿用 R07 实测（12 项目首跑 4458 passed / 18 failed / 108 skipped；14 项测试基础设施修复后定向 48/48 + WebKit 重复 10/10 + Chromium 全量回归 1492/36/0；4 项 Firefox TimePicker 缺陷由 R07F 修复，b03 12 项目 84/84、visual 4/4、a11y 11/11；R07F Lead 复跑 4 个修复 spec × 12 项目 432 passed）。修复后 12 项目全量未重跑，按修复推算 4472/0/108 未作为实测宣称，已在 `guide/known-limitations.md` 如实披露。

### 4.3 性能门禁失败归因（环境，非代码回归）

- **现象**：`test:perf` 首次（02:03）与复跑（02:15）全部 8 个场景统一变慢约 3.5–4 倍（button-mount 48–50ms 对基线 14ms、dialog-cycle 14–15ms 对基线 4.4ms、table-render 236–247ms 对基线 68.5ms 等）；`test:perf:scenarios` 两次运行的 `controlMedian` 为 9.3–10.9ms（空闲基准 2.0–2.7ms），归一化后仍超门槛 4–5 项。同机采样 `\Processor Information(_Total)\% Processor Performance` 70–84%（约 1.6–1.8GHz，低于 2.2GHz 基频）。
- **归因**：设备级降频/并发负载，非代码回归——(1) 自 Beta.3 验收（`64243f8`，perf 40/40、scenarios 3/3，controlMedian 2.2–2.4ms）以来 `packages/ui/src`、`packages/ai/src`、`apps/benchmark`、`tests/perf` 仅 R07F 的 `0a6740d`（`time-picker.vue` +4 行 `tabindex="-1"`）与对应单测；(2) R09 仅版本字符串、changeset 与基线 `version` 字段；(3) 同设备 02:16 起另有其他项目线程（NEST-85 长稳 20 并发、NEST-84 依赖治理）运行，02:03 时段亦有 Trae CN / Robocopy / MsMpEng 等活动；(4) 03:15 起机器空闲（perf% ~150%）后，03:17 `pnpm test:perf` 40/40、03:22 `pnpm test:perf:scenarios` 3/3（controlMedian 2.0–2.7ms）、`pnpm verify:release --steps=test:perf` PASS 均一次通过。
- 处置沿用 Beta.1/Beta.3 先例：空闲复跑通过即判定通过，不刷新任何基线或门槛；在已知限制中保留「性能门禁对机器负载/频率敏感」说明。

### 4.4 首次尝试与中断记录

- 首次运行（00:46–01:16）在 `test:unit` 失败：`tests/unit/scripts/api-freeze.test.ts` 2 项版本断言（基线 `version` 记录 `alpha.2` vs 包 `rc.1`），其余 154 文件 / 2187 用例通过。修复：`5305ef2` 刷新基线版本字段（§3.2）。
- 同一后台命令因 30 分钟运行上限被终止（Chromium e2e 进行至 521 passed 时中断，850 未运行）；该次日志保留为 `gate-logs/r09-lead-verify-attempt1-killed.log`。后续以更长时限分段执行（非浏览器 19 步、性能复跑、浏览器门禁），结果见 §4.1/§4.2。

## 五、已知限制与未验证项

完整清单见 `apps/docs/guide/known-limitations.md`（R08），与本阶段验收相关的要点：

- **未交付组件**：B07 FitTree、B08 FitTreeSelect、B09 FitCascader、B10 FitLayout 保持 BACKLOG（P2）。
- **运行时与发布状态**：Vue `^3.6.0-rc.20` 预发布运行时；RC.1 仅本地候选（`2.0.0-rc.1` / `1.0.0-rc.1`），未发布 npm、未打 tag、未部署。
- **浏览器覆盖**：Chromium 全量 e2e/visual/a11y；Firefox/WebKit 仅 e2e（R07/R07F 证据），不覆盖视觉与无障碍；修复后 12 项目全量未重跑。
- **无障碍**：`q04-core` avatar/fallback 明/暗 2 项既有外部 URL 环境失败（5s 内未 404 回退），非产品违规；其余 518 项通过。
- **性能**：`test:perf` / `test:perf:scenarios` 对设备频率与并发负载敏感（本次验收实录：controlMedian 2.0–2.7ms 时通过，9.3–10.9ms 时失败）；基线环境为 AMD Ryzen AI 9 365 / Node 24.12.0（场景基线为 Intel i9-14900HX），本机 Node v24.11.1 为 patch 偏差；Beta.3 已知限制（巨大代码块/表格尾部全量重解析、BubbleList 3000 条并发流式+滚动 25.55ms/283.3ms 无虚拟列表、`FitAiBubbleListLocaleMessages` +4 键、`FitAiAttachments.removable` 默认 `false`、首屏 JS gzip +1751B）见已知限制页。
- **参考应用与工具链**：`apps/migration-example/` 使用 `--configLoader runner`（Vite 8 弃用警告，Vite 9 前需调整）；R03 审计的非运行时残留（dist 注释 `@fit-internal/`、packed devDependencies 内部包名）；参考应用均为本地模拟数据、无真实网络。
- **文档与 SSR**：docs 预览 spec 固定端口 5356/5358/5359/5379；SSR 未在 RC.1 验证范围。

## 六、Captain 决策记录（R02–R09）

- R02：接受冻结基线结构与 `check:api-freeze` 接线；Beta.3 合并后由 Lead 执行 `--write` 刷新基线（`d73bbc1`）。
- R03：Playwright revision 不匹配在环境层解决（安装冻结 1.66.1 对应 chromium-1260 / firefox-1589 / webkit-2413）；dist 注释与 packed devDependencies 内部名视为非运行时残留交 R08 记录；无浏览器门禁。
- R04：接受 4 条改判与 43 导出分类（4/0/39/0）；R01 原文不回写，`RC-migration-audit.md` §五为权威勘误交 R08 写入；改 `apps/docs/**/*.md` 必跑 `pnpm test:package`；首轮合并后发现 docs 代码块回归由线程修正后重合并（`2c3f6eb`）。
- R05：接受 `pnpm-lock.yaml` +16 行 importer 与测试端口默认 5153；接受 `--configLoader runner` 弃用警告为已知限制；合并新增 workspace importer 的分支后须在集成 worktree `pnpm install --frozen-lockfile`。
- R07：接受 4 项测试基础设施最小修复与偏差（Node patch、docs 预览端口 5396 未用）；4 项 Firefox TimePicker 缺陷开 R07F 修复（不改公开 API / 文档契约 / b03 断言）。
- R07F：接受修复与矩阵更新；`test:coverage` 偶发超时开 R08T。
- R08T：接受 6 个全量快照/CLI/临时副本用例 30s 显式超时（含 describe 1 进程内快照用例）；接受剩余风险。
- R08：接受 FAQ/已知限制两页追加 a11y docs 用例（+4，既有断言零改动）；changelog/FAQ 中 rc.1 版本号由 R09 落盘后核对（已一致）；接受数字为 R07/R07F 时点快照等剩余风险。
- R09：接受冻结 changesets 3.2.0 预发布计数不重置的事实，按方案目标落盘 `2.0.0-rc.1` / `1.0.0-rc.1`（临时 `rc.0` 种子，不提交；ADR-011 修订记录）；版本变更后刷新冻结基线仅 `version` 字段；性能门禁按空闲复跑结论判定通过，不改基线。

## 七、遗留与 Stable 建议

1. **待负责人决定**：`fit2/rc-integration` 是否合并入 `dev-vite8` 并推送（当前 `dev-vite8` 仍为 `cbd07f3`，RC.1 全部提交停留本地）；是否发布 npm / 打 tag / 部署（方案规定均由负责人决定）。
2. **Stable（2.0.0 / 1.0.0）前建议**：在空闲的固定设备 runner 上复跑 `test:perf` + `test:perf:scenarios`（本次验收已确认空闲即通过，但环境依赖需固定环境复核）；重跑 Firefox/WebKit 全量 12 项目 e2e 以获得修复后的实测计数（替换推算值）；重新评估冻结的 Vue 3.6 RC 运行时与兼容性（方案 §8.2）；将 `q04-core` avatar/fallback 的 5s 外部 URL 依赖改为本地夹具以消除环境抖动（测试改造，需任务卡授权）。
3. **后续批次**：B07–B10（树/级联/布局）保持 BACKLOG；`@fit-internal/icons` 是否发布公开图标数据集留待 2.0 后 minor 决策（R01 立案）；`apps/migration-example/` 的 Vite `--configLoader runner` 需在 Vite 9 前调整；`guide/known-limitations.md` 中 Beta.3 性能数字如后续重跑需同步更新。
4. 清理：`.worktrees/beta3-integration` 与 `fit2/beta3-integration` 保留作阶段分支，可在负责人确认后清理。

## 八、结论

**RC.1 验收通过（ACCEPTED）**。方案 §8.1 八项清单逐项达标；本地候选版本 `@geniusmanyxh/fit-ui@2.0.0-rc.1` 与 `@geniusmanyxh/fit-ai@1.0.0-rc.1` 已由 changesets 落盘（`5018bc4`）并完成冻结基线版本字段刷新（`5305ef2`）；验收 tip `5305ef2` 上非浏览器发布门禁 20 步（19 步一次通过 + `test:perf` 空闲复跑通过，`test:perf:scenarios` 空闲复跑 3/3）、Chromium 浏览器门禁 e2e 1492/36/0、visual 169/0、a11y 518/2（既有环境问题）全部通过；候选 tarball 已本地打包并记录 sha256/大小。交付停留本地 `fit2/rc-integration`，不推送、不发布、不打 tag、不合并 `dev-vite8`，等待负责人指示。
