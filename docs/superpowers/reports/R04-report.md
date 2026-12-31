# R04 交付报告 — 旧公开导出（43）与旧测试（332）迁移核对（RC.1）

## 一、任务信息

| 项目     | 内容                                                                                                                                                                                                 |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 任务编号 | R04（FitUI 2.0 RC.1，旧公开导出 43 与旧测试 332 迁移核对；FITU-35）                                                                                                                                  |
| 分支     | `fit2/r04-migration-audit`                                                                                                                                                                           |
| worktree | `F:/CodeSpace/FitUI/.worktrees/r04`                                                                                                                                                                  |
| 基准 SHA | `817bd90`（`fit2/rc-integration` tip，含 Beta.3 `07cafd0`、R03 `06263fd`、R02 冻结基线刷新 `d73bbc1`）                                                                                               |
| 代码提交 | `5a32056`（`test(migration): 新增 RC.1 迁移核对数据与一致性单测`）；`c38c6db`（`docs(migration): 新增 RC.1 迁移审计并修订迁移指南事实与 Q01 核对说明`）；`f185112`（`docs(migration): 修正 1.x 包根导入示例以通过文档代码块检查`）                                              |
| 日志提交 | `069faf9`（`chore(gate-logs): 归档 R04 门禁与 TDD 证据日志`）；`44a6733` 在最终树复跑文档门禁并更新日志；`05f6c27` 补跑 build:ui/build:ai/test:package 与文档门禁并归档日志                                                                                                                                        |
| 报告提交 | 本文件所在提交（分支 tip，最终 SHA 见 `git log` 与 Captain 完成总结）                                                                                                                                |
| 依据     | `AGENTS.md`、`CREW.md`、`docs/superpowers/tasks/R04.md`、`specs/migration-inventory.md`、`reports/Q01-migration-matrix.md`、`reports/R01-breaking-changes.md`、`reports/R03-report.md`、ADR-001/011 |
| 状态     | `READY_FOR_REVIEW`                                                                                                                                                                                   |

## 二、问题复现（原始目标与核对发现）

R04 要求按当前 HEAD 重新核对 1.x 的 43 个公开导出与 332 条旧测试，而 Q01 矩阵产出于 C11 合并时点（`218036d`），此后 Alpha.2/Alpha.3/Beta.1/Beta.2/Beta.3 与 R03 已改变入口行号、测试定位与组件能力。本轮实测发现并处理：

1. **43 导出入口行号全部过时（部分）**：Q01 §一「新入口」列中 32 个导出行号已下移（Beta.1 新增 6 个组件目录 + `config-provider` 插入到字母序 `index.ts`），仅 11 个导出（8 行）不变；例如 `FitDialog` L20→L24、`FitSelect` L56→L62、`FitTooltip` L70→L80。
2. **332 条旧测试定位漂移**：Q01 §二 382 处定位引用中 128 处行号已移动（Q01 之后新增 coverage 补测、C12–C16 与 Beta 测试插入在前），1 处重复引用（`code-block#2` 的 L50/L57 同属一个测试块），1 处定位不完整（`textarea#8 minlength` 仅引 invalid 断言，缺原生 `maxlength/minlength` 绑定断言）。
3. **4 条结论误挂破坏项**：`progress#10 custom background color`、`table#21 expose methods`、`tabs#8 tabs without keys`、`breadcrumb#5 item slot` 被 Q01 标为「破坏替代」，但核对旧用例断言与 1.x 源码后确认其行为保留，应为「等价」。
4. **R01 与文档事实偏差**：R01 BC-58 称 Select `remote`/`loading` 等 11 个 props 移除，而 C14 已以新语义重新提供 `remote`/`loading`（移除项实为 9 个）；BC-48 称旧 `table.sort` 会触发 `sort` 事件，但 1.x `defineExpose.sort` 本就不 emit；另有 Breadcrumb 全局 Router→`router` prop、CheckboxGroup/RadioGroup 组 `label`/`validateEvent` 移除、Select 未知值回退 `String(value)` 未在 R01 单列。`apps/docs/guide/migration.md` 仍有旧包名 `fit-ui`、1.x AI 同包、旧样式路径、AI 6 组件、新增导出清单缺 7 项、「全部保留能力」等错误表述。
5. **缺少机器一致性校验**：43 导出映射与 332 测试定位无单测约束，行号/用例/结论漂移无法自动发现。

**新增一致性单测 TDD 红证据**（先确认失败再落地数据/测试）：

| 步骤 | 结果 | 退出码 | 日志 |
| --- | --- | ---: | --- |
| 数据文件未落地（临时移走 `migration-audit-data.json`）运行 `pnpm exec vitest run tests/unit/docs-api-check/migration-audit.test.ts` | 0 test，`Error: ENOENT ... migration-audit-data.json` | 1 | `gate-logs/r04-red-migration-audit.log` |
| 变异负向（把 `exports[0].newName` 改为 `FitButtonX`） | 3 failed / 4 passed（index/freeze/规则断言检出） | 1 | `gate-logs/r04-red-migration-audit.log` |
| 恢复数据后 | 7 passed (7) | 0 | `gate-logs/r04-migration-audit.log` |

## 三、根因

1. **时点快照自然漂移**：Q01 矩阵与迁移指南在 C11 时点落盘；后续 `f722ece`（coverage 补测）、i18n `6130b14`、C12–C16、Beta.1 B01–B06 向既有测试文件插入新用例、向 `index.ts` 插入新组件导出，行号随之移动，但映射关系与旧测试断言未变。
2. **Q01 结论口径混入未覆盖破坏项**：Q01 对部分行将「组件级破坏项」挂到相关但未断言该行为的旧用例上（如 item slot 行挂 separatorIcon 移除、自定义 backgroundColor 行挂默认色变更），未区分「旧用例断言是否保留」。
3. **R01 与迁移指南早于 Beta.1/Beta.2/Beta.3**：R01 写于 Beta.1 前，C14 重新提供 Select `remote`/`loading` 并改变未知值回退，R03/Beta.3 更新了 AI 组件与导出规模，但 R01 与指南未同步；且 R01 中 `table.sort` 旧行为描述与 1.x 源码不符。
4. **缺少数据驱动一致性测试**：43 导出与 332 条映射仅存在于报告文本，无法由单测校验符号/用例存在性与计数。

## 四、修改范围

| 文件 | 变更 |
| --- | --- |
| `docs/superpowers/reports/RC-migration-audit.md`（新增，908 行） | RC.1 迁移审计报告：核对方法、43 导出核对表（当前 index 行号/子路径/结论/指引 + 行号变化表 + 新增导出清单）、332 条按组件汇总 + 差异明细（4 条改判、1 条补全、128 处行号变化清单）+ 332 条逐条当前定位表、C12–C16/Beta.1–Beta.3 影响核查、R01 差异与勘误（9 项）、覆盖缺口与处置、可核验统计、结论。 |
| `docs/superpowers/reports/R04-report.md`（新增） | 本 12 节交付报告。 |
| `docs/superpowers/reports/Q01-migration-matrix.md`（修改，仅顶部追加） | 顶部追加「RC.1 核对说明与勘误（R04）」：43 导出行号变化与新增导出清单更正、332 结论计数 241/50/41 与 4 条改判、18.8 补全、行号移动统计、R01 勘误指针；不重写 §一/§二历史原文。 |
| `apps/docs/guide/migration.md`（修改，事实修正） | 旧包名 `fit-ui`→`@geniusmanyxh/fit-ui`（1.x 即此包名，2.0 主版本升级）；1.x 无 AI 组件同包、AI 为 2.0 新增独立包；1.x 样式路径改 `@geniusmanyxh/fit-ui/style.css`；「全部保留能力」改「全部有对应导出并完成改名映射」；新增导出清单补 7 个 Beta.1 组件；AI 组件 6→14 `FitAi*` + `FitAiConfigProvider`；Button `#icon` 插槽说明；Select C14 新能力与 BC-58 9 项移除口径；RC.1 核对报告引用；`单独` 改 `另行`（避免 AI 分区词）；Lead 复核修正：1.x 包根 ESM 导入移出代码块为正文行内说明（`import { FButton, FModal } from '@geniusmanyxh/fit-ui'`），避免触发 `example-source.test.ts` 根入口值导入必须配 `/style` 的规则，2.0 子路径示例不变。未重写 R08 升级指南。 |
| `tests/unit/docs-api-check/migration-audit-data.json`（新增，153,210 B） | 43 导出映射数据（old/new/dir/subpath/conclusion）+ 332 条旧测试映射数据（旧文件/序号/原文、当前测试文件+用例名、结论），供一致性单测解析。 |
| `tests/unit/docs-api-check/migration-audit.test.ts`（新增，7 项） | 43 导出映射规则/特例/分类计数、与 `index.ts` 当前导出集合无矛盾、与 R02 冻结基线/R03 manifest/`package.json` exports 一致；332 条旧测试 35 文件计数、结论计数、唯一键、仅 3 条纯移除无定位、329 条定位文件与用例名真实存在（不锁行号）。 |
| `gate-logs/r04-*.log`（新增，16 个文件，`git add -f` 归档） | TDD 红/绿证据、审计统计与全部门禁原始日志（含复核补跑的 build:ui/build:ai/test:package）。 |
| 未修改 | `packages/ui/src/**`（组件实现与测试均未改）、公开 API、`docs/superpowers/api/public-api-freeze.json`、`scripts/check-api-freeze.mjs`、`docs/superpowers/reports/R01-breaking-changes.md`（不在允许路径，勘误见 RC 审计 §五）、依赖/`pnpm-lock.yaml`/`pnpm-workspace.yaml`、`tests/perf/*` 基线、视觉基准、CI 计数断言。 |

## 五、公共 API / 兼容影响

- **无公开 API / 包声明 / 依赖 / 锁文件变化**：`pnpm check:api-freeze` 差异 0 条（ai 15 组件 / 37 类型 / 35 子路径 / 19 公开值；ui 55 组件 / 179 类型 / 89 子路径 / 80 公开值）；R03 包声明与 exports 审计结论不变（无修复项）。
- **43 导出**：43/43 映射到 `packages/ui/src/index.ts` 当前导出（34 目录 / 34 子路径 + style.css），与 R02 冻结基线、R03 manifest/包审计无矛盾；分类：等价 4 / 改名 0 / 破坏替代 39 / 移除 0。`index.ts` 行号变化仅为 Beta.1 新组件插入导致，非 API 变更。
- **332 条旧测试**：332/332 闭环，结论计数 等价 241 / 改名 50 / 破坏替代 41（Q01 237/50/45）；4 条改判与 1 条补全均为核对口径修正，不改变组件实现/公开 API。C12–C16 与 Beta.1–Beta.3 未修改旧映射测试体，仅新增能力与测试；Beta.3 对 `packages/ui` 零改动。
- **R01 勘误（交 Lead 决定是否更新 R01/BC 清单）**：BC-58 Select `remote`/`loading` 由 C14 重新提供（移除 11→9 项 + 新增能力）；BC-48 旧 `table.sort` 不 emit 描述不准确（§二.28#21 改判等价，C12 新增 `sort-change`）；BC-23/54/55/56 来源行随改判需改引；漏列 Breadcrumb router 注入、组组件 `label`/`validateEvent` 移除、Select 未知值回退 `String(value)`。R01 有效 BC 计数 61 不变（未新增 1.x→2.0 BC 编号）。
- **迁移指南**：仅修正事实错误与 RC.1 审计引用；43 项覆盖表结构与锚点 `#公开导出覆盖核对表-43-项`、`#r01-export-coverage` 保留，未改 `apps/docs/ai/index.md` 组件链接集合。

## 六、测试命令、结果与退出码

所有门禁均在冻结工具链下执行（工作树根 `F:/CodeSpace/FitUI/.worktrees/r04`）；未修改 `packages/ui/src` 测试/实现。Lead 复核发现 `migration.md` 1.x 包根 ESM 示例触发 `test:package` 文档代码块规则失败，修正后补跑 `build:ui`/`build:ai`/`test:package` 及 lint/format/typecheck/docs 门禁/e2e，全部通过。

| 命令 | 结果 | 退出码 | 日志 |
| --- | --- | ---: | --- |
| `pnpm lint` | 0 warnings / 0 errors（1112 文件） | 0 | `gate-logs/r04-lint.log` |
| `pnpm format:check` | All matched files use the correct format（1335 文件） | 0 | `gate-logs/r04-format.log` |
| `pnpm typecheck` | vue-tsc 无错误 | 0 | `gate-logs/r04-typecheck.log` |
| `pnpm build:ui` | 生成 41 个组件入口，构建完成（41 个组件） | 0 | `gate-logs/r04-build-ui.log` |
| `pnpm build:ai` | 生成 14 个组件入口，构建完成（14 个组件） | 0 | `gate-logs/r04-build-ai.log` |
| `pnpm check:api-freeze` | 基线一致（差异 0 条）：ai 15/37/35/19；ui 55/179/89/80 | 0 | `gate-logs/r04-api-freeze.log` |
| `pnpm test:unit` | 149 文件 / 2126 测试通过（含新增 1 文件 / 7 测试） | 0 | `gate-logs/r04-unit.log` |
| `pnpm test:coverage` | 通过；All files 98.37% stmts / 94.25% branch / 98.98% funcs / 99.57% lines；公共工具 13/13（100%）PASS | 0 | `gate-logs/r04-coverage.log` |
| `FIT_CONSUMER_CACHE_DIR="C:/Users/16245/AppData/Local/Temp/fitui-r04-cache" pnpm test:package` | 12 文件 / 107 测试通过（含 `example-source.test.ts` 22 项「文档代码块：SFC 均声明 vapor，根入口值导入均配合 /style」） | 0 | `gate-logs/r04-test-package.log` |
| `pnpm docs:build` | VitePress 构建通过（4.46s） | 0 | `gate-logs/r04-docs-build.log` |
| `pnpm --filter @fit-apps/docs check:api` | 合计 41 组件，缺页 0，差异 0 条 | 0 | `gate-logs/r04-docs-api.log` |
| `pnpm --filter @fit-apps/docs check:coverage` | 35 目录：covered 35 / pending 0 / missing 0 | 0 | `gate-logs/r04-docs-coverage.log` |
| `pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --project=chromium-desktop-1440 tests/e2e/docs/d03.spec.ts tests/e2e/docs/d04.spec.ts` | 8 passed（35.6s；d03 4 + d04 4，含搜索分区「单独」/基础独有词互斥、分类隔离、导航一致性） | 0 | `gate-logs/r04-docs-e2e.log` |
| `pnpm exec vitest run tests/unit/docs-api-check/migration-audit.test.ts` | 7 passed (7) | 0 | `gate-logs/r04-migration-audit.log` |
| TDD 红证据（缺数据文件 / 变异负向） | ENOENT 0 test；变异 3 failed / 4 passed | 1 | `gate-logs/r04-red-migration-audit.log` |

说明：复核修正 `migration.md` 后已在最新树复跑 `lint`（0/0，1112 文件）、`format:check`（1335 文件）、`typecheck`、`docs:build`（4.46s）、`check:api`（41 组件/缺页 0/差异 0）、`check:coverage`（35/35）、docs d03/d04 e2e（8 passed，35.6s）、`build:ui`/`build:ai` 与 `test:package`（12 文件 / 107 测试），日志为最新提交版本；`check:api-freeze`/`test:unit`/`test:coverage` 在前一轮已通过且其后仅改文档/报告/日志，未再重跑。新增单测已纳入 `pnpm test:unit` 与 `test:coverage`；`test:unit` 文件数 148→149、测试数 2119→2126（+7）；覆盖率与 R03 门禁基线一致（98.37/94.25/98.98/99.57）。未运行：`test:treeshake`、`test:consumer`、视觉/无障碍/性能全量套件（本任务未改组件源码/测试/依赖/基线；`test:treeshake` 与 `test:package` 串行约束下未运行）。

## 七、浏览器验证与截图

- 修改了 core 文档 `apps/docs/guide/migration.md`（含复核修正 1.x 包根导入示例），运行 docs 搜索分区与导航一致性 e2e（`d03.spec.ts`、`d04.spec.ts`，`chromium-desktop-1440`）：**8 passed / 0 failed**，日志 `gate-logs/r04-docs-e2e.log`。
- 运行前确认 5356/5358 端口空闲；d03 自行构建并启动 preview（5356），d04 启动 preview（5358）；结束后 netstat 仅见 `TIME_WAIT` 套接字、无 `LISTEN` 残留进程。
- 未改组件实现/样式/示例，无需组件级浏览器截图或视觉/a11y 回归；未修改视觉基准。未新增图片/渲染产物。

## 八、性能 / 体积变化

- 无运行时/组件代码变化，无依赖/锁文件/构建产物变化，无性能基线改动；未运行 perf 套件（任务卡不要求）。
- 新增仓库文件：审计报告 109,992 B（908 行）、数据文件 153,210 B、单测 8,930 B、16 个门禁日志；单测耗时 21ms（新增 7 项），全量 unit 77.53s、coverage 162.1s、build:ui+build:ai 9.6s、test:package 81.91s（与既有量级一致）。
- 覆盖率未下降（All files 98.37/94.25/98.98/99.57，tools 100%）。

## 九、两轮评审发现与修复

### Round 1（正确性 / 覆盖）

1. **43 导出行号重测**：逐个解析当前 `packages/ui/src/index.ts`（60 值导出），确认 43/43 映射、34 目录、子路径与 R02/R03 一致；记录 11 导出/8 行不变、32 导出行号下移，更新 RC 审计 §二与 Q01 顶部勘误。
2. **332 条定位精确重测**：按 Q01 时点（`218036d`）解析每个引用的用例名，再按用例名精确匹配当前 HEAD；发现 128 处行号移动、1 处重复引用、1 处定位不完整；逐块对比映射测试体 0 修改；补全 `textarea#8`（L102 + L116），合并 `code-block#2` 重复引用。
3. **4 条结论改判**：逐条核对旧用例断言与 1.x 源码：`progress#10`（旧用例传自定义 backgroundColor，默认色变更未被覆盖）、`table#21`（1.x `defineExpose.sort` 仅写 `currentSort` 不 emit，L516-521）、`tabs#8`（旧数据无 key、以 name 标识）、`breadcrumb#5`（item 作用域插槽保留）→ 等价；计数 241/50/41，R01 来源行勘误写入 RC 审计 §五。
4. **R01/指南事实核查**：核对 1.x `dev-fit-ui` package.json（包名 `@geniusmanyxh/fit-ui` 1.1.1、无 AI 组件、README 样式路径 `@geniusmanyxh/fit-ui/style.css`）、当前 Select/Card/Textarea/Group/ConfigProvider/Breadcrumb 类型与实现、AI index（15 导出）；修正 `migration.md` 与 RC 审计 R01 勘误清单；未越权修改 R01 原文与公开 API。
5. **C12–C16/Beta 覆盖核查**：对比 Q01 与 HEAD 全部目标测试文件测试块（含 e2e），确认映射测试体 0 修改、仅新增；核对 C14 未知值回退、C12 `sort-change`、C16 滚动时序等变化并记录；确认 Beta.3 对 `packages/ui` 零 diff。

### Round 2（契约 / 可维护性）

1. **一致性单测在 jsdom 下路径解析失败**：初版用 `fileURLToPath(new URL('../../../', import.meta.url))` 触发 `TypeError: The URL must be of scheme file`；改用仓库既有 `v2Root`（`tests/package/helpers.ts`）后 7 项通过，无 `any`/`@ts-ignore`/`skipLibCheck`。
2. **单测契约取舍**：不锁行号（避免后续合法新增测试导致脆弱失败），改为断言 43 导出与 index/freeze/manifest/package exports 的符号集合一致性、332 条映射的文件与用例名真实存在、旧文件计数与结论计数闭环；数据文件经 oxfmt 格式化，注明行号以 RC 审计报告为准。
3. **Markdown 渲染安全**：RC 审计表内 `<i>`/`<svg>`/`Record<string,string>` 等尖括号内容统一加反引号，避免被当作 HTML；核对表格列数与转义；Q01 只追加顶部说明不改历史表；`migration.md` 避免 AI 分区词「单独」（改「另行」）并保留锚点/导航链接。
4. **门禁纪律**：`pnpm check:api-freeze` 差异 0；未改冻结基线、检查脚本、组件实现、依赖/锁文件、性能/视觉基线；未删除/跳过/弱化既有测试；R01 不在允许路径仅记录勘误；提交只 `git add` 本任务文件，`gate-logs/r04-*.log` 用 `git add -f` 归档。
5. **红证据与恢复**：新增单测的缺数据/变异红证据均已落盘并恢复数据文件；全部门禁在最终树（文档与测试改动后）执行并归档日志。

### Round 3（Lead 复核回归修复）

1. **回归**：Lead 在合并 tip 复核发现 `pnpm test:package` 的 `tests/package/example-source.test.ts`「文档代码块：SFC 均声明 vapor，根入口值导入均配合 /style」失败：`apps/docs/guide/migration.md: 根入口值导入缺少 /style`。原因是 1.x 示例代码块把 `import { FButton, FModal } from '@geniusmanyxh/fit-ui'` 作为行首包根值导入，而规则要求同代码块出现 `import '@geniusmanyxh/fit-ui/style'`（2.0 根入口样式），1.x 示例不应伪造 `/style`。
2. **修复**：代码块仅保留 1.x CJS `require` 与 2.0 子路径示例；1.x 包根 ESM 写法移出代码块，改为正文行内说明并注明配合 1.x 样式 `@geniusmanyxh/fit-ui/style.css`，2.0 根入口说明配合 `@geniusmanyxh/fit-ui/style` 或子路径。未修改/削弱 `tests/package/example-source.test.ts` 规则，未在 1.x 示例中伪造 `/style`。
3. **自查与验证**：按同一规则扫描 `apps/docs/**/*.md` 74 个文件全部代码块，0 问题；复跑 `pnpm build:ui`（41 组件）、`pnpm build:ai`（14 组件）、`FIT_CONSUMER_CACHE_DIR=... pnpm test:package` 12 文件 / 107 测试通过（`example-source.test.ts` 22 项），并复跑 lint/format/typecheck/docs:build/check:api/check:coverage/docs d03+d04 e2e（8 passed），全部 exit 0；日志归档 `gate-logs/r04-*.log`（16 个）。

## 十、剩余风险与依赖

1. **R01 未修改（允许路径限制）**：RC 审计 §五 列出 9 项 R01 差异/勘误（BC-58、BC-48、BC-23/54/55/56 来源、Breadcrumb router、组 label/validateEvent、Select 未知值回退、Beta.1/2 新增能力），需 Lead 决定是否修订 R01 或补 BC/文档；本轮未改 R01 原文与 BC 计数（61 项）。
2. **行号快照属性**：RC 审计中的行号是 `817bd90` 时点实测；后续任务新增测试/组件会导致行号继续漂移，新增一致性单测有意不锁行号，仅锁符号/用例/计数；如未来需要自动校验行号，需在后续任务扩展数据。
3. **43 导出分类口径**：按「等价（仅前缀+全局约定）/改名/破坏替代/移除」定义得到 等价 4 / 改名 0 / 破坏替代 39 / 移除 0；`migration.md` 覆盖表仍用「改名/特例改名」表示符号映射（已加注说明表内改名仅表示导出名映射）。若 Lead 希望采用不同归类口径，可基于 RC 审计 §二数据调整。
4. **浏览器矩阵范围**：按任务卡仅运行 docs 搜索/导航 e2e 的 `chromium-desktop-1440`（8 passed）；Firefox/WebKit 与全量 e2e/visual/a11y 未运行（未改组件实现/样式，无视觉基准变化）。
5. **无环境/访问阻塞**：未使用 Playwright 消费类测试，无浏览器 revision 依赖；未启动持久服务，端口已释放。`test:package` 已补跑通过（12/107）；`test:treeshake`/`test:consumer` 未运行（未改依赖/包声明/组件实现，Lead 未要求）。

## 十一、提交记录

| 提交 | 类型 | 说明 |
| --- | --- | --- |
| `5a32056` | `test(migration)` | 新增 `tests/unit/docs-api-check/migration-audit-data.json` 与 `migration-audit.test.ts`（43 导出 + 332 测试一致性单测，7 项） |
| `c38c6db` | `docs(migration)` | 新增 `docs/superpowers/reports/RC-migration-audit.md`，修正 `apps/docs/guide/migration.md` 事实，`Q01-migration-matrix.md` 顶部追加 RC.1 核对说明 |
| `069faf9` | `chore(gate-logs)` | 归档 `gate-logs/r04-*.log`（13 个文件，`git add -f`） |
| `85886bd` | `docs(report)` | 新增 `docs/superpowers/reports/R04-report.md`（12 节交付报告） |
| `44a6733` | `chore(gate-logs)` | 在最终树复跑 docs 门禁（build/check:api/check:coverage/e2e）并同步 `gate-logs/r04-docs-*.log` |
| `3119467` | `docs(report)` | 同步最终树文档门禁耗时与提交记录 |
| `f185112` | `docs(migration)` | 修正 1.x 包根导入示例以通过文档代码块检查 |
| `05f6c27` | `chore(gate-logs)` | 补跑 build:ui/build:ai/test:package 与文档门禁并归档日志 |
| 最终提交 | `docs(report)` | 记录 Lead 复核回归修复与补跑门禁结果（分支 tip = 最终 SHA） |

## 十二、状态

**`READY_FOR_REVIEW`**

- 43/43 导出已按当前 HEAD 重核并落盘（映射/入口/子路径/结论/指引），与 R02 冻结基线、R03 包审计无矛盾；332/332 旧测试均有当前真实存在的 2.0 测试定位与结论，结论计数 241/50/41 闭环；相对 Q01 的每处变化（128 处行号、4 条改判、1 条补全、入口行号/新增导出清单、R01 勘误）均已列明。
- 冻结工具链下必跑门禁全部通过（lint/format/typecheck/check:api-freeze/test:unit/test:coverage/docs:build/docs check:api/docs check:coverage + docs d03/d04 e2e 8 passed + 复核补跑 build:ui/build:ai/test:package 12 文件/107 测试），退出码均为 0，日志见 §六。
- Lead 复核回归已修复：`migration.md` 1.x 包根 ESM 示例移出代码块为行内说明，`test:package` 12/107 通过，未削弱检查规则、未伪造 1.x `/style`。
- 需 Lead 决定：RC 审计 §五 的 R01 勘误（尤其 BC-58 重新提供的 `remote`/`loading`、BC-48 `expose sort` 旧行为、Breadcrumb router、组 label/validateEvent、Select 未知值回退）是否回写 R01/BC 清单；是否接受 4 条旧测试结论改判（破坏替代→等价）与 43 导出分类口径；`migration.md` 事实修正与 Q01 顶部勘误是否随 RC.1 合入。
