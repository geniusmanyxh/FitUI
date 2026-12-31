# R04 评审报告 — 旧公开导出（43）与旧测试（332）迁移核对

- 评审人：Lead（Captain FitUI）
- 评审日期：2026-12-31
- 被评审分支：`fit2/r04-migration-audit`（首轮 tip `3119467`，复核修复 tip `8367e13`，基准 `817bd90`）
- 合并提交：`5d12c3d`（首轮合并）、`2c3f6eb`（复核回归修复提交合并），均 `--no-ff` 合并入 `fit2/rc-integration`
- 结论：**ACCEPTED**（首轮合并后发现 1 处 docs 回归，已发回线程修正并在最终 tip `2c3f6eb` 复跑全绿）

## 一、需求符合性评审

| 任务卡 R04 要求 | 判定 | 证据 |
| --- | --- | --- |
| 逐项重核 43 个 1.x 公开导出：2.0 对应导出、当前入口行号/符号、迁移结论、对照 R02 冻结清单与 R03 审计 | ✅ | `docs/superpowers/reports/RC-migration-audit.md` §二：43/43 全部映射到 `packages/ui/src/index.ts` 当前符号（当前 60 值导出 = 43 旧 + 17 新增；34 目录/子路径 + style.css）；分类 等价 4 / 改名 0 / 破坏替代 39 / 移除 0；Q01 行号 11 不变 / 32 下移（Beta.1 插入 6 组件 + config-provider 所致）；与 R02 冻结基线（55/179/89/80）和 R03 审计（41/89/134，无修复项）无矛盾 |
| 逐条重核 332 条旧测试：当前真实测试文件/用例定位、结论标记、C12–C16 与 Beta 阶段影响、计数闭环 | ✅ | §三：332/332 闭环，结论 等价 241 / 改名 50 / 破坏替代 41（Q01 为 237/50/45，4 条改判见下）；329 条有定位（382 处引用、去重 337 个当前用例、43 个测试文件 = 37 单测 + 6 e2e）+ 3 条纯移除无定位（icon#3 spin、button#5 circle、button#13 round，与 R01 BC-12/16 一致）；253 处行号不变、128 处移动、1 处补全（textarea#8 L102+L116）、1 处重复合并（code-block#2）；Q01 后映射测试体 0 修改；Beta.3 对 `packages/ui` 零 diff（`git diff 07cafd0^1 07cafd0 -- packages/ui ...` 为空） |
| 4 条改判（破坏替代→等价）经 Lead 抽查成立 | ✅ | Lead 核对 `dev-fit-ui` 1.x `FTable/index.vue`：`defineExpose.sort` 仅写 `currentSort`（L516–521），emit `sort` 只在表头点击（L473）——`table#21` 改判等价成立；`progress#10`（旧用例测自定义 backgroundColor 透传）、`tabs#8`（旧 tabs 数据本无 key、用 name 标识）、`breadcrumb#5`（item 作用域插槽保留）均按旧用例断言与当前测试逐条比对，改判为纠正 Q01 把未覆盖破坏项挂到未断言该行为的旧用例上，BC 项本身仍有效 |
| 产出 `RC-migration-audit.md`（核对方法、核对表、差异清单、缺口与处置、可核验统计、结论）与 12 节 `R04-report.md` | ✅ | `RC-migration-audit.md` 908 行（§一–§八，含 §3.2 差异明细、§3.3 332 条逐条表、§五 R01 勘误、§七 统计表与复现命令）；`R04-report.md` 12 节（含 Round 1–3 评审记录） |
| 同步修订 `Q01-migration-matrix.md` 顶部说明（不重写历史表）与 `apps/docs/guide/migration.md` 事实修正 | ✅ | Q01 仅顶部追加 RC.1 核对说明/勘误（+30 行，未改历史逐条表）；migration.md 修正旧包名（1.x 即 `@geniusmanyxh/fit-ui`）、1.x 无 AI 同包、1.x 样式路径 `@geniusmanyxh/fit-ui/style.css`、2.0 新增导出 7 项、AI 14 组件、Select BC-58 口径、Button `#icon` 插槽、RC 核对报告引用；docs e2e d03/d04（chromium-desktop-1440）8 passed |
| 可选轻量一致性测试 | ✅ | 新增 `tests/unit/docs-api-check/migration-audit.test.ts`（7 项）+ `migration-audit-data.json`：43 导出映射/特例/分类计数（39+4）、与 index.ts 当前导出集合无矛盾、与 R02 冻结基线/R03 manifest/package exports 一致；332 条 35 文件计数、结论计数（241/50/41）、唯一键、仅 3 条纯移除无定位、329 条定位文件与用例名真实存在；不锁行号；TDD 红证据 `gate-logs/r04-red-migration-audit.log`（缺数据 ENOENT exit 1、变异 3 failed/4 passed exit 1）→ 7 passed |
| 仅允许路径；不删/跳过/弱化既有测试；不改公开 API/依赖/锁文件/基线 | ✅ | 合并 diff：新增 `RC-migration-audit.md`、`R04-report.md`、`migration-audit.test.ts` + 数据 JSON、16 个 `gate-logs/r04-*.log`；修改仅 `apps/docs/guide/migration.md` 与 `docs/superpowers/reports/Q01-migration-matrix.md`（顶部说明）；`packages/**`、`pnpm-lock.yaml`、冻结基线、视觉/性能基线零改动 |

## 二、Lead 复核发现与回归修复（Round 3）

首轮合并 `5d12c3d` 后 Lead 在集成分支复跑全量非浏览器门禁（`gate-logs/r04-lead-verify.log`）：19 步中 18 步通过，**`pnpm test:package` 失败**：

- 失败：`tests/package/example-source.test.ts`「文档代码块：SFC 均声明 vapor，根入口值导入均配合 /style」→ `apps/docs/guide/migration.md: 根入口值导入缺少 /style`。
- 根因：R04 把 1.x 导入示例修正为 `import { FButton, FModal } from '@geniusmanyxh/fit-ui'`（事实正确，1.x 包名确为 `@geniusmanyxh/fit-ui`），而该规则要求任何出现包根值导入的代码块同块必须出现 `import '@geniusmanyxh/fit-ui/style'`；1.x 示例天然不引 2.0 的 `/style`。R04 任务卡只要求改了 `packages/ui/src` 测试时跑 `test:package`，docs 修改未触发该门禁，属真实回归而非测试缺陷。
- 处置：Lead 把失败证据发回 FITU-35 修正（不修改/削弱规则、不在 1.x 示例中伪造 `/style`）：`apps/docs/guide/migration.md` 代码块内 1.x 只保留 CJS `require`，1.x 包根 ESM 写法移到正文行内反引号说明（并注明配合 1.x 样式 `@geniusmanyxh/fit-ui/style.css`）；提交 `f185112`（修正）、`05f6c27`（补跑日志）、`8367e13`（报告更新），合并入集成分支 `2c3f6eb`。线程另按同规则扫描 `apps/docs/**/*.md` 74 个文件全部代码块 0 问题。

## 三、Lead 在集成分支最终 tip `2c3f6eb` 复跑证据

日志：`gate-logs/r04-lead-verify.log`（首轮，18/19 通过 + test:package 失败详情）、`gate-logs/r04-lead-verify2.log`（修复后最终 tip 全量复跑，19 步全绿，独立消费缓存 `FIT_CONSUMER_CACHE_DIR=.../fitui-lead-cache-r04`）。

| 步骤 | 结果 | 退出码 |
| --- | --- | ---: |
| `pnpm lint` / `format:check` / `typecheck` | 通过 | 0 |
| `pnpm check:api-freeze` | 基线一致，差异 0 条 | 0 |
| `pnpm test:unit` | 149 files / 2126 tests passed（含新增 migration-audit 7 项） | 0 |
| `pnpm test:coverage` | 98.37 / 94.25 / 98.98 / 99.57；公共工具 13/13 PASS | 0 |
| `pnpm build:ui` / `build:ai` / `probe:build` / `playground:build` / `admin-example:build` / `ai-workspace-example:build` | 通过 | 0 |
| `pnpm test:package` | 12 files / 107 tests passed（首轮失败项修复后通过） | 0 |
| `pnpm test:treeshake` | 6 files / 37 tests passed（与 package 串行） | 0 |
| `pnpm test:consumer` | 通过：types 11、styles 14、examples 4、size-audit 8 | 0 |
| `pnpm docs:build` | 通过 | 0 |
| `pnpm --filter @fit-apps/docs check:api` | 41 组件，缺页 0，差异 0 条 | 0 |
| `pnpm --filter @fit-apps/docs check:coverage` | covered 35 / pending 0 / missing 0 | 0 |
| docs e2e `chromium-desktop-1440` `tests/e2e/docs/d03.spec.ts` + `d04.spec.ts` | 8 passed (34.5s) | 0 |

## 四、Captain 决策（对 R04 线程提出事项的裁决）

1. **R01 勘误（§五 9 项）是否另开任务回写 R01/BC 清单**：**不另开任务、不回写 R01 历史报告**——R01 是阶段历史交付物，`RC-migration-audit.md` §五 作为 RC.1 权威勘误记录在案；R08 编写升级指南/FAQ/变更说明/已知限制时必须纳入以下事实：BC-58 Select `remote`/`loading` 已由 C14 以新语义重新提供（仍移除 9 项）；BC-48 旧 `table.sort` expose 本就不 emit `sort`（C12 新增 `sort-change`）；BC-54/55/56 来源行勘误（对应旧用例为等价）；补充说明 Breadcrumb 新增可选 `router` prop、CheckboxGroup/RadioGroup 的 `label`/`validateEvent` 移除、Select 未知值回退 `String(value)`；有效 BC 仍 61 项。R08 任务卡已据此更新。
2. **接受 4 条改判（等价 241 / 改名 50 / 破坏替代 41）与 43 导出分类口径（等价 4 / 改名 0 / 破坏替代 39 / 移除 0）**：改判纠正 Q01 的误挂，BC 项本身仍有效，总数 332 闭环不变。
3. **接受 `apps/docs/guide/migration.md` 事实修正与 `Q01-migration-matrix.md` 顶部核对说明**随 RC.1 合入 `fit2/rc-integration`（含复核修复 `f185112`）。
4. **流程改进（写入 NOTES）**：修改 `apps/docs/**/*.md` 的任务必须把 `pnpm test:package`（含 `example-source.test.ts` 文档代码块规则）纳入必跑门禁。

## 五、遗留与后续

1. 43 导出/332 条映射的结论与行号为 `2c3f6eb` 时点快照；一致性单测不锁行号，后续合法新增测试不会导致脆弱失败。
2. R08 需把 R01 勘误与已知限制（Beta.3 已知限制 + R03 非运行时残留）写入升级文档。
3. 任务 worktree `.worktrees/r04` 与分支 `fit2/r04-migration-audit` 在合并后清理；FITU-35 归档。

## 六、结论

**ACCEPTED** — R04 交付物完整（43/43 导出、332/332 旧测试闭环、4 条改判有据、R01 勘误 9 项、一致性单测 7 项、docs 事实修正与 Q01 核对说明），复核发现的 docs 代码块回归已修正；最终集成分支 tip `2c3f6eb` 19 步 Lead 复跑全绿（unit 149/2126、package 12/107、treeshake 6/37、consumer 11+14+4+8、docs e2e 8 passed），合并入 `fit2/rc-integration`。
