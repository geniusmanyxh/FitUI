# R08 评审报告 — 升级指南、FAQ、版本变更说明与已知限制（RC.1）

- 评审人：Lead（Captain FitUI）
- 评审日期：2027-01-01
- 被评审分支：`fit2/r08-release-docs`（tip `a8b8871`，提交 `dba323f`、`d554768`、`36e3e3e`、`a8b8871`，基准 `c4ec117`）
- 合并提交：`dbe0f8e`（`--no-ff` 合并入 `fit2/rc-integration`）
- 结论：**ACCEPTED**

## 一、需求符合性评审

| 任务卡 R08 要求 | 判定 | 证据 |
| --- | --- | --- |
| `guide/migration.md` 升级为完整 1.x → 2.0 升级指南 | ✅ | 新增「前置条件」「样式契约」「Vapor 约束与陷阱」「参考应用」章节；43 导出行补 RC 审计分类（等价 4 / 改名 0 / 破坏替代 39 / 移除 0）与逐项要点；纳入 332 旧测试计数（241/50/41）、2.0 新增 17 导出与 Beta.1 新增 7 组件；常见迁移错误 11→19 条；保留 r01.spec 依赖的 8 个 h2 与 `#r01-export-coverage` 43 行表 |
| 纳入 RC 审计 §五 R01 勘误 9 项 | ✅ | `### RC.1 核对结论与 R01 勘误`（migration.md:474）逐项覆盖：BC-58 `remote`/`loading` 由 C14 重新提供、BC-48 旧 `table.sort` 本不 emit `sort`、BC-23/BC-54/BC-55/BC-56 来源行勘误、Breadcrumb 可选 `router` prop（无 router 降级纯文本）、CheckboxGroup/RadioGroup `label`/`validateEvent` 移除、Select 未知值回退 `String(value)`、Beta.1/Beta.2 未新增 BC 编号、其余来源行核对 |
| 新增 `guide/faq.md` | ✅ | 210 行、11 个主题（安装与 peer 依赖、样式不生效/重复、按需与全量、Vapor 模板约束、Table 浅层响应式、Form/Select 增强、主题与暗色、SSR/构建、AI 与核心关系、版本线与发布状态、反馈渠道），每条结论 + 文档链接 |
| 新增 `guide/known-limitations.md` | ✅ | 171 行；覆盖任务卡 §目标 3 全部条目：B07–B10 BACKLOG、Vue 3.6 RC 运行时与仅本地候选、浏览器兼容范围（引用 R07 实测：Chromium 1492/36/0、visual 169、a11y 514/2、12 项目首跑 4458/18/108、14 项测试基础设施修复、R07F 修复与「修复后未重跑全量」如实披露）、四档视口、Table 浅层响应式、性能基准环境依赖与 Node patch 偏差、Beta.3 已知限制（99.9% parsedChars、BubbleList 25.55ms/283.3ms 且无虚拟列表、LocaleMessages +4 键、`removable` 默认 false、首屏 JS gzip +1751B）、Vite `--configLoader runner` 弃用警告、R03 非运行时残留（ui 59/56、ai 18/16 注释，去注释引用 0）、参考应用本地模拟边界、其他组件能力边界；每项附证据路径 |
| `changelog/index.md` 新增 `2.0.0-rc.1` / `1.0.0-rc.1` 条目 | ✅ | +96 行：基础组件（Beta.1 B01–B06、Beta.2 C12–C16、R07F TimePicker 修复、C15 订单应用）、AI 组件（Beta.3 8 个新组件、Markdown/BubbleList 优化、A09 工作台）、破坏性变更与迁移指引（61 项 BC、43 导出/332 测试、R01 勘误链接、参考应用）、已知限制与 RC.1 验证；保留 alpha.2/alpha.1 条目与既有链接 |
| 导航与交叉链接 | ✅ | `config.ts` `/guide/` 侧栏在「迁移参考应用」后追加「常见问题」「已知限制」（既有顺序不变）；`introduction.md`、`installation.md`、`reference-app.md`、`migration-example.md`、`ai/workspace-example.md`、`ai/index.md`（仅加 `/guide/*` 链接，组件链接集合未改）、`migration.md` 互链 |
| 允许路径 / 禁止路径 | ✅ | 合并 diff 25 文件全部在允许范围：`apps/docs/**` 11 个文件、`tests/accessibility/docs/q04-docs.spec.ts` +2 行、`R08-report.md`、12 个 `gate-logs/r08-*.log`；`packages/**`、冻结基线、`scripts/check-api-freeze.mjs`、依赖/锁文件/`.changeset`/版本号、既有基线、d03/d04 既有断言、`apps/docs/ai/index.md` 组件链接集合零改动 |
| 文档契约（代码块规则 / 搜索分区 / 导航隔离） | ✅ | `test:package` 12/107 通过（含 `example-source.test.ts` 与 `style-deps.test.ts`）；core 文档已无「单独」（`installation.md`「单独安装」→「独立安装」）；d03/d04/docs/r01 四视口 108 + 16 passed |
| 12 节 `R08-report.md`、两轮自评审、门禁日志 | ✅ | 报告 224 行 12 节（含两轮自评审发现：锚点 slug 不一致修复并脚本校验 11 锚点 0 失效、FAQ 事实措辞修正、覆盖补齐）；`gate-logs/r08-*.log` 12 个随分支归档 |

**Lead 抽查事实核对**：`packages/ai/package.json` 对 `@geniusmanyxh/fit-ui` 为可选 peer（`peerDependenciesMeta.optional=true`）与 FAQ 一致；`CONTRIBUTING.md` 存在于仓库根；视觉基准 PNG 实数 170 与已知限制一致；`changelog` 计数（1492/36/0、169、514/2、4458/18/108、14、4、ui 55/179/89/80、ai 15/37/35/19）与 `RC-compatibility-matrix.md`、冻结基线输出一致；migration.md 锚点 `#rc-1-核对结论与-r01-勘误` 与 FAQ 链接一致。

## 二、Lead 在集成分支 tip `dbe0f8e` 复跑证据

日志：`gate-logs/r08-lead-verify.log`（`FIT_CONSUMER_CACHE_DIR=.../fitui-lead-cache-r08`；运行前确认 5356/5358/5359/5379/5436/5446 空闲，主工作区 5100/5385 未受干扰）。

| 步骤 | 结果 | 退出码 |
| --- | --- | ---: |
| `pnpm lint` | 0 warnings / 0 errors | 0 |
| `pnpm format:check` | All matched files use the correct format | 0 |
| `pnpm typecheck` | 通过 | 0 |
| `pnpm check:api-freeze` | 基线一致，差异 0 条（ai 15/37/35/19；ui 55/179/89/80） | 0 |
| `pnpm test:unit` | 155 files / 2189 tests passed | 0 |
| `pnpm test:package` | 12 files / 107 tests passed | 0 |
| `pnpm docs:build` | build complete in 16.20s | 0 |
| `pnpm --filter @fit-apps/docs check:api` | 41 组件，缺页 0，差异 0 条 | 0 |
| `pnpm --filter @fit-apps/docs check:coverage` | 35 目录：covered 35 / pending 0 / missing 0 | 0 |
| docs e2e（`chromium-*` 四视口，d03/d04/d05/docs） | 108 passed（7.9m） | 0 |
| docs e2e 回归（`chromium-*`，r01） | 16 passed（1.7m） | 0 |
| a11y docs（`a11y-chromium`，9 页 × 明暗） | 18 passed（1.7m） | 0 |

## 三、Captain 决策（对 R08 线程提出事项的裁决）

1. **接受 `tests/accessibility/docs/q04-docs.spec.ts` 追加常见问题、已知限制两页**（+2 行、+4 用例，既有 7 页与断言零改动）：新增文档页纳入既有 axe 明暗审计，新页 0 serious/critical、0 minor/moderate；`a11y-chromium` 全量计数由 514 用例相应 +4，R09 验收按新计数记录。
2. **版本号与措辞由 R09 落盘后核对**：changelog / FAQ / 已知限制中 `2.0.0-rc.1` / `1.0.0-rc.1` 为文档先行条目，当前 `packages/*/package.json` 仍为 `2.0.0-alpha.2` / `1.0.0-alpha.2`；R09 执行 changesets `pre exit` → `pre enter rc` → changeset → `changeset version` 后核对一致（若 changesets 产出不同措辞以 R09 为准并回写文档）。
3. **接受报告 §十 剩余风险**：数字为 R07/R07F 时点快照（后续重跑需同步）；Firefox/WebKit 沿用 R07/R07F 实测证据且已知限制如实披露「修复后未重跑 12 项目全量」；docs e2e spec 硬编码预览端口不读取 5397；SSR 未验证边界已如实说明。
4. **`test:treeshake` 未运行可接受**：本任务无组件/包/依赖/构建产物改动，`test:package` 已覆盖文档规则与 style-deps 契约；R09 验收将运行 `verify:release` 非浏览器步骤补齐全量证据。

## 四、遗留与后续

1. R09（Lead）：本地候选版本 `2.0.0-rc.1` / `1.0.0-rc.1`（changesets pre rc）、`verify:release` 可行步骤、`pnpm pack` 候选 tarball 记录、`reports/rc1-acceptance.md`、TASKS/PROGRESS/HANDOFF 更新。
2. 任务 worktree `.worktrees/r08` 与分支 `fit2/r08-release-docs` 在合并后清理；FITU-40 归档。
3. B07–B10 保持 BACKLOG；交付停留本地 `fit2/rc-integration`，不推送、不发布、不打 tag、不合并 `dev-vite8`。

## 五、结论

**ACCEPTED** — R08 文档内容与 RC.1 各项证据一致、覆盖任务卡全部交付项，改动全部在允许路径内且未触碰公开 API、依赖、基线或既有断言；合并 tip `dbe0f8e` Lead 复跑 12 项门禁（lint/format/typecheck/check:api-freeze/unit 155/2189/package 12/107/docs:build/check:api 41/0/0/check:coverage 35/35/docs e2e 108/r01 16/a11y docs 18）全绿，合并入 `fit2/rc-integration`。
