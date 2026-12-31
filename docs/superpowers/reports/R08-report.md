# R08 交付报告 — 升级指南、FAQ、版本变更说明与已知限制（RC.1）

## 一、任务信息

| 项目     | 内容                                                                                                                                                                                                                           |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 任务编号 | R08（FITU-40，RC.1，方案 §8.1「升级指南、常见问题、版本变更说明及已知限制」）                                                                                                                                                 |
| 分支     | `fit2/r08-release-docs`                                                                                                                                                                                                        |
| worktree | `F:/CodeSpace/FitUI/.worktrees/r08`                                                                                                                                                                                            |
| 基准 SHA | `c4ec117`（`fit2/rc-integration` tip，含 Beta.3、R03、R04、R05、R07、R07F、R08T）                                                                                                                                              |
| 提交 SHA | `dba323f`（指南/FAQ/已知限制/导航交叉链接）、`d554768`（更新日志 rc.1 条目）、`36e3e3e`（a11y 新页用例）；报告与 `gate-logs/r08-*.log` 提交紧随其后，最终 HEAD 以 `git log -1` 为准 |
| 状态     | **READY_FOR_REVIEW**                                                                                                                                                                                                           |

**目标**：升级 `apps/docs/guide/migration.md` 为完整 1.x → 2.0 升级指南（纳入 RC 审计 §五 R01 勘误与
43 导出/332 旧测试核对结论）；新增 `guide/faq.md` 与 `guide/known-limitations.md`；在
`apps/docs/changelog/index.md` 新增 `2.0.0-rc.1` / `1.0.0-rc.1` 条目；注册 `/guide/` 侧边栏并补充
交叉链接；不改公开 API、依赖、锁文件、`.changeset`、包版本号与既有测试断言。

## 二、原始问题与复现

RC.1 各项交付（Beta.1 B01–B06、Beta.2 C12–C16、Beta.3 A04–A09、R02 API 冻结、R03 包审计、R04 迁移核对、
R05 迁移参考应用、R07 兼容矩阵、R07F TimePicker 修复）落地后，发布文档仍停留在 Alpha 阶段：

- `ls apps/docs/guide` 只有 `i18n / installation / introduction / migration-example / migration /
  quick-start / reference-app / vapor`，无 FAQ、无已知限制页。
- `grep -n "2.0.0-rc.1" apps/docs/changelog/index.md` 仅命中「版本策略」代码块，无 rc.1 版本节；
  最新版本节仍为 `2.0.0-alpha.2` / `alpha.1`。
- `apps/docs/.vitepress/config.ts` 的 `/guide/` 侧边栏只有「从 1.x 迁移」与「迁移参考应用」，
  无 FAQ / 已知限制入口。
- `apps/docs/guide/migration.md`（520 行）只有 R01/R04 基础版：无独立「前置条件」「样式契约」
  「Vapor 约束与陷阱」「参考应用」章节，43 导出表只有「改名/特例改名」列、无 RC 审计分类
  （等价 4 / 改名 0 / 破坏替代 39 / 移除 0），未纳入 RC 审计 §五 9 项 R01 勘误，未说明 332 条旧测试
  结论（241 / 50 / 41）与 Beta.1 新增 7 个导出。
- `tests/accessibility/docs/q04-docs.spec.ts` 的 `pages` 枚举 7 个既有页面，未覆盖新增页面。

以上为任务卡 §背景 所述现状，可在基准 SHA `c4ec117` 直接复核。

## 三、根因

发布文档更新未随 RC.1 各交付任务同步排期（R08 为 RC.1 独立文档任务）；同时 `apps/docs` 的
文档代码块规则（`tests/package/example-source.test.ts`）、搜索分区断言（`d03`/`d04`/`docs.spec`）、
文档导航生成与无障碍页面枚举都需要新增页面按既有契约接入，不能只新增 Markdown。

## 四、修改范围

| 文件                                             | 变更                                                                                                                                                                                                                                                                                                                                                                                 |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `apps/docs/guide/migration.md`（修改，+344/-74） | 升级为完整 1.x → 2.0 升级指南：新增「前置条件」（Node 24 / pnpm 10.27.0 / Vue ^3.6.0-rc.20 / Vite 8.4.5 + plugin-vue 6.1.2 / TS 5.9.3 / 仅 ESM / Vapor / `.fit-*` 等）；「包名与导入变更」补充根入口纯 JS、AI 包独立版本线与可选 peerDependency；新增「样式契约」章节（五种方式、根入口 + `/style`、`/theme` 仅令牌、`/full`、自动导入插件与 `unplugin-vue-components` 不兼容说明）；43 导出行逐项补「RC 审计分类」与「关键破坏项与迁移要点」；新增「2.0 新增导出（17 项）与 Beta.1 新增组件」；新增「RC.1 核对结论与 R01 勘误」（§五 9 项全量）；新增「Vapor 约束与陷阱」（ADR-001 三项陷阱等）；「常见迁移错误」由 11 条扩至 19 条（Breadcrumb `router` prop、CheckboxGroup/RadioGroup `label`/`validateEvent` 移除、Select 未知值回退 `String(value)`、Table 浅层响应式、`sort-change`、Vapor 自动导入、样式重复、Vite 配置加载器等）；新增「参考应用」章节（迁移参考应用、订单管理、AI 工作台 + 6 个参考应用说明）。保留 r01.spec 依赖的 8 个 h2 标题、`#r01-export-coverage` 43 行表与全部既有代码对照。 |
| `apps/docs/guide/faq.md`（新增）                 | 11 个主题：安装与 peer 依赖、样式不生效/重复、按需与全量选择、Vapor 模板约束、Table 浅层响应式、Form / Select 增强能力启用、主题与暗色模式、SSR/构建问题、AI 组件与核心组件关系、版本线与发布状态、如何反馈问题；每条结论 + 具体文档链接。                                                                                                                                       |
| `apps/docs/guide/known-limitations.md`（新增）   | 如实列出：B07–B10 BACKLOG；Vue 3.6 RC 运行时与仅本地候选；浏览器兼容范围（引用 `RC-compatibility-matrix.md`：Chromium e2e 1492/36/0、visual 169、a11y 514/2 既有外部 URL 环境问题；Firefox/WebKit 12 项目首跑 4458/18/108、14 项测试基础设施修复、4 项 Firefox TimePicker 缺陷由 R07F 修复、b03 12 项目 84 通过、修复后未重跑 12 项目全量；Firefox/WebKit 不覆盖视觉/无障碍）；四档视口；Table 浅层响应式；性能基准环境依赖（AMD Ryzen AI 9 365 / Node 24.12.0 基线 vs i9-14900HX / Node 24.11.1 patch 偏差、负载敏感）；Beta.3 已知限制（99.9% parsedChars 尾部重解析、BubbleList 25.55ms avg / 283.3ms max 且本轮无虚拟列表、`FitAiBubbleListLocaleMessages` +4 键、`FitAiAttachments.removable` 默认 false、首屏 JS gzip +1751B）；R05 `--configLoader runner` 弃用警告；R03 dist 注释 `@fit-internal/`（ui 59/56、ai 18/16，去注释引用 0）与 packed `devDependencies` 内部包名（dev-only）；AI 工作台/订单/迁移参考应用本地模拟边界；其他组件能力边界（日期时间无键入输入、Upload 表单提交、Form 自动滚动时序、Grid 样式体积、SSR 未验证）。 |
| `apps/docs/changelog/index.md`（修改，+96）      | 新增 `2.0.0-rc.1 / 1.0.0-rc.1（本地候选，未发布 npm，2026-12-31）` 条目：基础组件（Beta.1 B01–B06、Beta.2 C12–C16 与 C15 订单应用、R07F TimePicker 修复、兼容性说明）、AI 组件（Beta.3 8 个新组件、Markdown/BubbleList 优化、AI 工作台）、破坏性变更与迁移指引（61 项 BC、43 导出/332 测试、R01 勘误链接、参考应用）、已知限制与 RC.1 验证（冻结基线、包审计、迁移核对、兼容矩阵）；保留 `alpha.2` / `alpha.1` 条目与既有链接。 |
| `apps/docs/.vitepress/config.ts`（修改，+2）     | `/guide/` 侧边栏在「迁移参考应用」后注册「常见问题」`/guide/faq` 与「已知限制」`/guide/known-limitations`，既有顺序不变。                                                                                                                                                                                                                                                              |
| `apps/docs/guide/introduction.md`（修改，+4）    | 「下一步」追加迁移参考应用、常见问题、已知限制、更新日志入口。                                                                                                                                                                                                                                                                                                                       |
| `apps/docs/guide/installation.md`（修改）        | 末尾追加常见问题与迁移指南指引；「AI 组件单独安装」改为「AI 组件独立安装」（满足「单独」仅 AI 分区约束）；保留 style-deps 测试依赖的子路径 / `/style` / `/theme` 字符串。                                                                                                                                                                                                            |
| `apps/docs/guide/reference-app.md`（修改，+1）   | 「相关参考应用」追加已知限制、常见问题、迁移指南链接。                                                                                                                                                                                                                                                                                                                               |
| `apps/docs/ai/index.md`（修改，+2/-1）           | 安装说明后追加 `/guide/faq`、`/guide/known-limitations`、`/guide/migration` 链接；未改动组件链接集合（未新增任何 `/ai/*` 链接）。                                                                                                                                                                                                                                                   |
| `apps/docs/guide/migration-example.md`（+2）     | 「相关文档」追加常见问题、已知限制链接。                                                                                                                                                                                                                                                                                                                                             |
| `apps/docs/ai/workspace-example.md`（+1）        | 「限制」追加已知限制、常见问题链接。                                                                                                                                                                                                                                                                                                                                                 |
| `tests/accessibility/docs/q04-docs.spec.ts`（+2）| 仅在 `pages` 末尾追加 `常见问题`（`/guide/faq.html`）与 `已知限制`（`/guide/known-limitations.html`）两页用例；既有 7 页与断言零改动。                                                                                                                                                                                                                                              |
| `docs/superpowers/reports/R08-report.md`（新增） | 本报告（12 节）。                                                                                                                                                                                                                                                                                                                                                                    |
| `gate-logs/r08-*.log`（新增，12 个，`git add -f`） | 全部门禁与浏览器验证原始日志（见 §六/§七）。                                                                                                                                                                                                                                                                                                                                        |

**未改动（逐项确认）**：`packages/ui/src/**`、`packages/ai/src/**`、`docs/superpowers/api/public-api-freeze.json`、
`scripts/check-api-freeze.mjs`、`packages/*/package.json`、依赖、`pnpm-lock.yaml`、`pnpm-workspace.yaml`、
`.changeset/**`、既有视觉/性能基线、`tests/e2e/docs/d03.spec.ts`、`d04.spec.ts` 既有断言、
`apps/docs/components/**` 既有内容、`apps/docs/ai/index.md` 组件链接集合、CI 计数断言；主工作区与其他
worktree 未触碰；未 push / 合并 / tag / 发布 / 部署。

## 五、公共 API 与兼容影响

- **公开 API 零改动**：`pnpm check:api-freeze` 输出「公开 API 冻结基线一致（差异 0 条）：@geniusmanyxh/fit-ai
  （15 组件 / 37 类型 / 35 导出子路径 / 19 公开值）；@geniusmanyxh/fit-ui（55 组件 / 179 类型 / 89 导出子路径 /
  80 公开值）」，exit 0。
- **文档契约**：`pnpm --filter @fit-apps/docs check:api` 41 组件 / 缺页 0 / 差异 0 条；`check:coverage`
  35 目录 covered 35 / pending 0 / missing 0；`pnpm docs:build` 通过（无死链，锚点见 §九）。
- **包与版本**：不改 `package.json` 与 `.changeset`；changelog 的 `2.0.0-rc.1` / `1.0.0-rc.1` 文档条目
  待 R09 用 changesets 落盘后核对一致（任务卡约定）。
- **搜索分区与导航隔离**：新增/修改的 core 文档（`guide/*`、`changelog/*`）不含「单独」；`ai/index.md`
  仅新增 `/guide/*` 链接、未改组件链接集合；d03/d04/docs/r01 的搜索与导航隔离断言全部通过。
- **无障碍**：docs 页面审计由 7 页 × 明暗扩为 9 页 × 明暗（新增常见问题、已知限制），新增页 axe
  serious/critical 与 minor/moderate 均为 0。

## 六、测试命令、结果与退出码

所有命令在工作树根 `F:/CodeSpace/FitUI/.worktrees/r08` 执行；最终树（全部文档与用例提交后）复跑结果：

| #   | 命令                                                                                                   | 结果                                                                                         | exit | 日志                                |
| --- | ------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------- | ---: | ----------------------------------- |
| 1   | `pnpm lint`                                                                                            | 0 warnings / 0 errors（1138 文件，96 rules）                                                 |    0 | `gate-logs/r08-lint.log`            |
| 2   | `pnpm format:check`                                                                                    | All matched files use the correct format（1369 文件）                                        |    0 | `gate-logs/r08-format.log`          |
| 3   | `pnpm typecheck`                                                                                       | vue-tsc 无错误                                                                               |    0 | `gate-logs/r08-typecheck.log`       |
| 4   | `pnpm check:api-freeze`                                                                                | 差异 0 条（fit-ai 15/37/35/19；fit-ui 55/179/89/80）                                         |    0 | `gate-logs/r08-api-freeze.log`      |
| 5   | `pnpm test:unit`                                                                                       | **155 文件 / 2189 测试通过**（与基线一致，未增删/跳过测试）                                   |    0 | `gate-logs/r08-unit.log`            |
| 6   | `FIT_CONSUMER_CACHE_DIR="C:/Users/16245/AppData/Local/Temp/fitui-r08-cache" pnpm test:package`         | **12 文件 / 107 测试通过**（含 `example-source.test.ts` 文档代码块规则与 `style-deps.test.ts`） |    0 | `gate-logs/r08-package.log`         |
| 7   | `pnpm docs:build`                                                                                      | build complete（无死链）                                                                     |    0 | `gate-logs/r08-docs-build.log`      |
| 8   | `pnpm --filter @fit-apps/docs check:api`                                                               | 合计 41 组件，缺页 0，差异 0 条                                                              |    0 | `gate-logs/r08-docs-check-api.log`  |
| 9   | `pnpm --filter @fit-apps/docs check:coverage`                                                          | 35 目录：covered 35 / pending 0 / missing 0                                                  |    0 | `gate-logs/r08-docs-check-coverage.log` |
| 10  | `FIT_TEST_PORT=5436 FIT_GALLERY_TEST_PORT=5446 pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --project=chromium-* tests/e2e/docs/d03.spec.ts tests/e2e/docs/d04.spec.ts tests/e2e/docs/d05.spec.ts tests/e2e/docs/docs.spec.ts` | **108 passed（4.4m）**（27 用例 × Chromium 四视口）                                          |    0 | `gate-logs/r08-docs-e2e.log`        |
| 11  | 同上 `--project=chromium-* tests/e2e/docs/r01.spec.ts`（额外回归：迁移页/更新日志页结构与复制）        | **16 passed（49.6s）**（4 用例 × 四视口）                                                     |    0 | `gate-logs/r08-docs-e2e-r01.log`    |
| 12  | `FIT_TEST_PORT=5436 FIT_GALLERY_TEST_PORT=5446 pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --project=a11y-chromium tests/accessibility/docs/` | **18 passed（47.8s）**（9 页 × 明暗；新页 0 serious/critical、0 minor/moderate）              |    0 | `gate-logs/r08-a11y-docs.log`       |

- `test:package` 与 `test:unit` 使用独立缓存目录 `fitui-r08-cache`；`test:treeshake` 非任务卡必跑项，
  未运行（本任务无组件/包/依赖/构建产物改动，`test:package` 内文档规则与 style-deps 已覆盖本次变更）。
- 锚点校验：对修改/新增文档中的全部 11 个 hash 锚点在 `docs:build` 产物 HTML 中逐项核对，0 失效
  （脚本核对输出 `checked anchors: 11 bad: 0`）。
- 说明：`test:unit` 在最终文档措辞修订前已通过一次，修订后按最终树复跑仍为 155 文件 / 2189 通过。

## 七、浏览器验证

- **docs e2e（必跑）**：`d03`（组件链接/子组件锚点/搜索分区/分类隔离）、`d04`（AI 总览/安装/双侧搜索
  互斥/分类隔离/代码块复制）、`d05`（主题编辑器 9 用例）、`docs.spec`（文档壳布局/响应式/导航隔离/
  分区搜索/DemoFrame/DemoPanel/主题联动/错误态）在 Chromium desktop-1440 / laptop-1280 / tablet-768 /
  mobile-390 四项目共 **108 passed / 0 failed**，exit 0（`gate-logs/r08-docs-e2e.log`）。
- **迁移页/更新日志回归（额外）**：`tests/e2e/docs/r01.spec.ts` 四视口 **16 passed**，验证迁移页
  8 个必备 h2、43 行导出表、关键旧/新名称、代码块复制，以及更新日志导航入口、无「占位页面」、
  基础/AI 分节与迁移指南链接（`gate-logs/r08-docs-e2e-r01.log`）。
- **无障碍（新增页面用例）**：`a11y-chromium` 运行 `tests/accessibility/docs/` **18 passed / 0 failed**；
  日志显示 `docs /guide/faq.html` 与 `docs /guide/known-limitations.html` 在 light / dark 下均为
  `serious/critical=0 minor/moderate=[]`（`gate-logs/r08-a11y-docs.log`）。
- **端口**：运行前确认 5436 / 5446 / 5356 / 5358 / 5359 / 5379 / 5335 / 5148 / 5153 / 5163 / 5303 / 5310
  空闲；每次运行后 `netstat -ano | findstr LISTENING` 确认无残留监听；未占用/干扰主工作区 5100 / 5385
  （运行前后仅见主工作区既有 5100/5385 监听）。
- **截图/视觉**：docs 无视觉基准，本任务未新增/修改截图或视觉基准；页面渲染经 preview 下真实浏览器
  e2e 与 axe 扫描验证。

## 八、性能与体积变化

- **组件库**：零改动（`packages/ui/src`、`packages/ai/src`、构建产物、包 tarball、依赖与锁文件均未变），
  无运行时性能/体积影响；`test:package` 12/107 与冻结基线一致。
- **文档站**：新增 2 个 Markdown 页面并扩充 4 个既有页面/更新日志，VitePress 构建通过（最终树
  15.66s）；未改 docs 依赖或站点配置结构（仅侧边栏 2 项）。
- **测试**：新增 a11y docs 2 页 × 明暗 4 个用例（18 = 既有 14 + 新增 4），运行 47.8s。

## 九、两轮评审发现与修复

**第一轮（事实准确性 / 覆盖）**

1. **锚点 slug 不一致（已修复）**：手写链接 `#rc1-核对结论与-r01-勘误五-9-项` 与
   `#全局反馈-api-message--notification--loading` 与 VitePress 实际生成的 id 不一致（实际为
   `rc-1-核对结论与-r01-勘误-§五-9-项` / `全局反馈-api-message-notification-loading`）；`docs:build`
   不校验 hash 锚点，靠 `ignoreDeadLinks` 无法发现。修复：标题精简为「RC.1 核对结论与 R01 勘误」，
   统一链接为 `#rc-1-核对结论与-r01-勘误` 与 `#全局反馈-api-message-notification-loading`；
   对全部 11 个 hash 锚点在构建产物 HTML 中逐项校验，0 失效。
2. **事实核对与措辞修正（已修复）**：
   - FAQ「常见迁移错误 #19」原写「AI 包提示缺少 peer」不准确（AI 包为**可选** peerDependency，
     缺省不会告警），改为有证据的「工作区源码入口下 Vite 报配置加载失败（`--configLoader runner`）」。
   - FAQ 版本线由简写改为与更新日志一致的完整策略（`alpha.1 → alpha.N → beta.1 → rc.1 → 最终版`）；
     「库内单测」改为「在 FitUI 仓库内运行单测」，避免消费者误解；FAQ 中 `defineModel`/单测说明补充
     仓库内上下文。
   - 已知限制开头明确 `reports/...` 指代 `docs/superpowers/reports/...`；去掉「任务卡分配 5396」等
     内部流程措辞，改为「docs e2e spec 固定使用 5356/5358/5359/5379，不读取外部端口环境变量」。
   - `guide/installation.md` 将既有「AI 组件单独安装」改为「AI 组件独立安装」，使修改/新增的 core
     文档不含搜索隔离关键词「单独」。
3. **覆盖核对（已补齐）**：逐项对照任务卡 §目标 1–5 与证据（`RC-migration-audit.md` §二/§三/§五、
   `R01-breaking-changes.md`、`beta3-acceptance.md` §二–§六、`R03-report.md` §三/§5.3/§十、
   `R05-report.md` §十一、`RC-compatibility-matrix.md` §1–§8、`R07F-report.md`）：
   - 43 导出表补 RC 分类（等价 4 / 改名 0 / 破坏替代 39 / 移除 0）与逐项关键破坏项；
   - 补 332 旧测试计数（241 等价 / 50 改名 / 41 破坏替代，329 定位 + 3 纯移除）、17 个 2.0 新增导出与
     Beta.1 新增 7 组件；
   - 纳入 RC 审计 §五 9 项 R01 勘误（BC-58 `remote`/`loading` 由 C14 重新提供、BC-48 旧 `table.sort`
     expose 本不 emit `sort`、BC-23/BC-54/55/BC-56 来源行勘误、Breadcrumb 可选 `router` prop、
     CheckboxGroup/RadioGroup `label`/`validateEvent` 移除、Select 未知值回退 `String(value)`、
     Beta.1/Beta.2 未新增 BC 编号、其余来源行核对）；
   - 已知限制逐项覆盖任务卡 §目标 3 全部条目并标注证据来源。

**第二轮（契约 / 可维护性）**

1. **文档代码块规则**：所有代码块中根入口值导入（`@geniusmanyxh/fit-ui` / `@geniusmanyxh/fit-ai`）
   均在同块包含精确 `import '@geniusmanyxh/fit-ui/style'`；所有 `<script>` 标签含 `vapor`；
   1.x 包根 ESM 示例仅放在行内反引号中。`pnpm test:package` 12 文件 / 107 通过。
2. **既有断言与导航契约**：保留 r01.spec 检查的 8 个 h2、`#r01-export-coverage` 43 行表、
   `FToolTip/FitTooltip/FModal/FitDialog/--f-*/--fit-*` 文本、`pnpm add @geniusmanyxh/fit-ui` 代码块；
   保留 style-deps 测试对 `migration.md`/`installation.md` 的子路径、`/style`、`/theme` 字符串；
   `ai/index.md` 仅新增 `/guide/*` 链接，未改组件链接集合（D04 `linkedPages` 断言通过）；
   d03/d04/docs 既有断言未改且全部通过；`/guide/` 侧边栏仅在末尾追加 2 项，既有顺序稳定。
3. **无障碍用例接入**：`tests/accessibility/docs/q04-docs.spec.ts` 仅在 `pages` 数组末尾追加两页，
   未改既有 7 页与断言；`a11y-chromium` 18/18 通过，新页明暗均无 serious/critical 与 minor/moderate。
4. **路径与提交纪律**：仅修改/新增任务允许路径；`oxfmt` 已格式化全部 md/ts 改动，lint/format:check/
   typecheck 通过；`git diff --cached --check` 干净；提交信息为 Conventional Commits 中文、
   subject 不以大写字母开头；`gate-logs/r08-*.log` 仅归档本任务日志（`git add -f`）。
5. **发现与处理**：评估过是否把 FAQ/已知限制加入 docs e2e 的显式页面断言（任务卡不允许改 d03/d04
   既有断言），改由 a11y 页面枚举追加两页 + r01.spec 回归验证页面可达；`docs:build` 不校验锚点，
   已用脚本单独校验全部 hash 锚点并记录。无未解决项。

## 十、剩余风险

1. **版本号由 R09 落盘**：changelog 的 `2.0.0-rc.1` / `1.0.0-rc.1` 与 FAQ/已知限制中的候选版本号为
   文档先行条目；当前 `packages/*/package.json` 仍为 `2.0.0-alpha.2` / `1.0.0-alpha.2`，R09 用
   changesets 落盘后需核对措辞与版本号一致（若 R09 产出不同措辞，以 R09 为准）。
2. **数字为 R07/R07F 时点快照**：浏览器兼容矩阵与性能数字引用 `RC-compatibility-matrix.md` /
   `beta3-acceptance.md` / `A07` / `A08` / `R03` 报告；若后续重跑 12 项目全量或刷新基线，需同步
   更新已知限制与更新日志中的计数。
3. **a11y docs 用例数变化**：`q04-docs.spec.ts` 追加 2 页使该 spec 由 14 例增至 18 例（`a11y-chromium`
   全量计数随之 +4）；如需保持既有枚举不变，可由 Lead 指示回退该 2 行（文档本身不受影响）。
4. **Firefox / WebKit 未在本任务重跑**：沿用 R07/R07F 实测证据；修复后 12 项目全量未重跑，已在
   已知限制中如实披露（推算 4472 未作为实测宣称）。
5. **文档预览端口**：docs e2e spec 仍硬编码 5356/5358/5359/5379/5335，不读取任务卡 `docs_preview: 5397`；
   本次运行确认端口空闲且无残留，偏差已记录在已知限制。
6. **SSR 未验证**：RC.1 未提供或验证完整 SSR 方案；FAQ/已知限制已明确说明边界，未夸大组件级
   守卫能力。

## 十一、提交记录

| 顺序 | SHA       | 提交                                                                   | 范围                                                                                                             |
| ---- | --------- | ---------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| 1    | `dba323f` | `docs(guide): 完善 1.x 迁移指南并新增常见问题与已知限制文档`           | `apps/docs/guide/{migration,faq,known-limitations,introduction,installation,reference-app,migration-example}.md`、`apps/docs/ai/{index,workspace-example}.md`、`apps/docs/.vitepress/config.ts` |
| 2    | `d554768` | `docs(changelog): 新增 2.0.0-rc.1 与 1.0.0-rc.1 版本变更说明`          | `apps/docs/changelog/index.md`                                                                                   |
| 3    | `36e3e3e` | `test(a11y): 为常见问题与已知限制文档页追加无障碍用例`                 | `tests/accessibility/docs/q04-docs.spec.ts`                                                                      |
| 4    | 见 git log -1 | `docs(report): 新增 R08 交付报告并归档门禁日志`                    | `docs/superpowers/reports/R08-report.md`、`gate-logs/r08-*.log`（`git add -f`）                                  |

- 仅本地提交，停留在 `fit2/r08-release-docs`；未 push、未合并、未打 tag、未发布、未部署；
  未 amend/rebase 既有提交；pre-commit（lint + format:check）每次均通过。

## 十二、状态

- **状态：READY_FOR_REVIEW**
- 失败项：0（任务卡必跑门禁全部 exit 0；额外 r01 docs e2e 16/16 通过）。
- 需 Lead 决定事项（均非阻塞）：
  1. R09 changesets 落盘后核对 `apps/docs/changelog/index.md` 与 FAQ/已知限制中的版本号/措辞一致；
  2. 确认 `tests/accessibility/docs/q04-docs.spec.ts` 追加常见问题与已知限制两页（+4 用例，既有断言
     零改动）可接受。
- 最终 HEAD 以 `git log -1` 为准（本报告与 `gate-logs/r08-*.log` 的文档提交位于代码/文档提交
  `dba323f`、`d554768`、`36e3e3e` 之后）。
