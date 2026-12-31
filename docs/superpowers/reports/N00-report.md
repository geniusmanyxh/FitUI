# N00 工程准备报告 — Lead 初始化与契约冻结

- 阶段：M0（下一阶段启动，方案第四章 N00）
- 执行智能体：fit2-n00-prep（向 Lead/Captain FitUI 汇报）
- 日期：2027-01-01
- 分支：`fit2/n00-integration`；worktree：`.worktrees/integration`（独立 `pnpm install --frozen-lockfile`）
- 基准 SHA：`dev-vite8` @ `53fe7db416628c6d46e3a106042b327fdebd7278`
- 受验代码 SHA：本报告提交后的 `fit2/n00-integration` tip（见 §八 提交记录）

## 一、任务信息与基准核对（方案 N00 第 1 项）

| 检查 | 命令 | 实际结果 |
| --- | --- | --- |
| 分支/工作区状态 | `git status --short --branch` | `## dev-vite8...origin/dev-vite8`，仅 `?? .capy/`（Lead 工件目录，未跟踪，不动） |
| 最新提交 | `git log -1` | `53fe7db416628c6d46e3a106042b327fdebd7278 2027-01-01 06:09:24 +0800 docs(...)：记录 RC.1 合并入 dev-vite8 与分支/worktree 清理` |
| worktree | `git worktree list` | 仅主工作区（创建前）；N00 创建后新增 `.worktrees/integration` |

- **基准未漂移**：HEAD 与 Lead 核对基准 `53fe7db` 完全一致，无第三方推进，无差异需要解释。
- 工具链：`node --version` = **v24.12.0**（方案要求 Node 24 ✓）；`pnpm --version` = **10.27.0** ✓（方案 10.27.0）。

## 二、方案归档（第 2 项）

- 复制 `.capy/artifacts/captain-fitui/plans/fitui-2.0-next-stage-upgrade-plan.md` → `docs/superpowers/plans/fitui-2.0-next-stage-upgrade-plan.md`，`cmp` 逐字节一致（42,587 字节 / 571 行）。

## 三、独立安装与门禁复跑（第 4–6 项）

安装：`pnpm install --frozen-lockfile`（worktree 内独立 node_modules，Done in 7s，无 lockfile 变更）。

| 门禁 | 命令 | 日志 | 退出码 | 结果 |
| --- | --- | --- | --- | --- |
| lint | `pnpm lint`（oxlint .） | gate-logs/n00-lint.log | 0 | 通过（0 警告 0 错误） |
| format | `pnpm format:check` | gate-logs/n00-format:check.log | 0 | 全部符合格式 |
| typecheck | `pnpm typecheck`（vue-tsc --noEmit） | gate-logs/n00-typecheck.log | 0 | 通过 |
| API 冻结 | `pnpm check:api-freeze` | gate-logs/n00-check:api-freeze.log | 0 | 基线一致，差异 0 条（fit-ai 15 组件/37 类型/35 子路径/19 公开值；fit-ui 55 组件/179 类型/89 子路径/80 公开值） |
| 单测 | `pnpm test:unit` | gate-logs/n00-test-unit.log | 0 | **155 文件 / 2189 用例全部通过**（147.09s） |
| 单测（改动后复跑） | `pnpm test:unit` | gate-logs/n00-test-unit-rerun.log | 0 | 同上（本任务文件改动后再次全绿） |

- 环境限制：本次仅复跑方案 N00 列出的五条非浏览器门禁；完整浏览器矩阵（e2e/visual/a11y）不在 N00 范围，沿 RC.1 验收记录。

## 四、基线核对（第 7 项）

| 项 | 口径 | 实测 | 与方案一致 |
| --- | --- | --- | --- |
| 基础组件组 | `packages/ui/src/*/component.meta.ts` 独立目录计数 | **41** | ✓ |
| AI 组件组 | `packages/ai/src/*/component.meta.ts` 独立目录计数 | **14** | ✓ |
| 公开示例 | `packages/{ui,ai}/src/**/examples/*.vue` 计数 | **174** | ✓（方案 174） |
| API 冻结基线 | `docs/superpowers/api/public-api-freeze.json`（schemaVersion + packages 两键） | fit-ui 2.0.0-rc.1：components 55 / types 179 / exports 89 / values 80；fit-ai 1.0.0-rc.1：components 14 / types 37 / exports 35 / values 19 | ✓ |
| 视觉回归基准 | `tests/visual/__snapshots__/<project>/`，当前项目 `visual-chromium`（1440×900 明/暗） | **170 个 PNG 基准**（169 用例 + 1 状态矩阵附加），RC.1 验收 169 passed / 0 failed | ✓ |
| 性能基准 | `tests/perf/baseline.json` + `tests/perf/scenarios-baseline.json`（守卫 `guard.ts`/`regression.test.ts`，运行器 `apps/benchmark/run*.mjs`） | 在位，N00 未触碰 | ✓ |

- 组件级与组级口径区分：组件组计数按 `component.meta.ts` 独立目录；冻结基线的 components 计数含公开子组件（如 ui 55 > 组 41），与 RC.1 记录一致，禁止混用。

## 五、端口环境变量接线（第 8 项，方案 3.2）

**原则（ADR-013 §2.5 裁决）**：配置层默认端口维持仓库现行值，55xx 表（Lead 5500–5509 / A 5510–5519 / B 5520–5529 / C 5530–5539）为会话派发时的端口组，经环境变量注入。

| 变量 | 状态 | 现行默认 |
| --- | --- | --- |
| `FIT_PLAYGROUND_PORT` / `FIT_DOCS_PORT` / `FIT_TEST_PORT` / `FIT_GALLERY_PORT` / `FIT_ADMIN_TEST_PORT` / `FIT_AI_WORKSPACE_TEST_PORT` / `FIT_MIGRATION_TEST_PORT` / `FIT_CONSUMER_BROWSER_PORT` | **既有接线，本次零改动**（消费点：`apps/playground/vite.config.ts`、`apps/docs/.vitepress/config.ts`、`internal/testing/src/playwright/config.ts`、`tests/consumer/browser.test.ts` 等） | 5125/5155/5303/5310/5148/5163/5153/5385（见 ADR-013 表） |
| `FIT_DOCS_PREVIEW_PORT` | **本次扩展**：5 个文档预览 spec 由硬编码改为 `Number(process.env.FIT_DOCS_PREVIEW_PORT ?? <历史默认>)`——`tests/e2e/docs/d03.spec.ts`（5356）、`d04.spec.ts`（5358）、`d05.spec.ts`（5359）、`r01.spec.ts`（5379）、`tests/accessibility/docs/q04-docs.spec.ts`（5379）；`docs.spec.ts` 既有接线（5335）不动 | 未设置 → 各 spec 历史默认不变 |
| `FIT_AI_MOCK_PORT` | **本次新增变量与配置入口**：`internal/testing/src/playwright/config.ts` 导出 `aiMockPort = Number(process.env.FIT_AI_MOCK_PORT ?? 5508)` 并注明 A13 完整消费接线于 M5 落地 | 5508（ADR-013 Lead 组末位） |

说明与偏差：

- 既有默认与 55xx 方案的冲突全部记录于 ADR-013 §2.5 并裁决「保留现行默认」；其中 `FIT_CONSUMER_BROWSER_PORT` 在测试内默认 5385、`scripts/verify-release.mjs`/`scripts/ci.mjs` 缺省 5386 的既有不一致原样保留并登记（本任务不改 scripts 行为）。
- 改动文件均在 Lead 职权范围内（测试基建 + internal/testing 配置），未触碰 `packages/`、`apps/` 源码。
- `d04.spec.ts` 既有「等待端口释放 ≤15s」逻辑保留：若统一覆盖为同端口，四个 docs spec 顺序执行时依赖该等待，评估为可接受，已在 ADR-013 注明。

## 六、ADR-013～018 与制度文件（第 9、10 项）

新建于 `docs/superpowers/decisions/`（沿用既有 ADR 命名/结构）：

| ADR | 主题 | 关键冻结点 |
| --- | --- | --- |
| ADR-013 | 下一阶段版本、任务、权限、工作区与端口 | M0–M8 版本路线（目标本地 `2.0.0`/`1.0.0`）；Lead/A/B/C 权限与 Lead 专属文件清单；分支 `fit2/<任务>-<名>`、worktree `.worktrees/<任务>`、集成 `fit2/n00-integration`；端口组表 5500–5539 + 末位 9 号消费端口；10 个端口环境变量与现行默认裁决 |
| ADR-014 | 深海青视觉精修、密度与兼容性 | 设计常量冻结；V01 样板先行；`FitDensity` 密度体系与初值；状态覆盖清单；V06 图标子路径制度；V07 视觉基准纪律（禁止批量刷新） |
| ADR-015 | 企业基础组件及公共接口 | FitTree/TreeSelect/Cascader/Layout 公共契约、树工具下沉共享、异步加载 `(node, signal)` 契约、值契约、B11 `editable` 直录语义 |
| ADR-016 | 高级表格、表单与选择器扩展 | T01 职责拆分纪律；列筛选/多级表头/多列排序/可编辑表格/响应式列/Select 稳定化契约与组合矩阵验收 |
| ADR-017 | AI 工作台与真实流式协议 | 架构边界；`WorkspaceTransport` 协议与状态机；HTTP SSE 适配器边界与异常矩阵；本地 HTTP 服务（端口 `FIT_AI_MOCK_PORT`）；A14/A15 性能纪律 |
| ADR-018 | 兼容性、性能与最终候选验收 | M6 验收口径；Q10–Q15 门禁；性能门槛（≤10% 退化、长会话 ≤20ms/P95 ≤33.3ms）；S01–S03 最终冻结与本地候选交付 |

新增制度文件：

- `docs/superpowers/api/new-api-review.md`：审批流程（申请 → Lead 评估 → 冻结登记，`--write` 仅 Lead 单独提交）+ 空的待审批/已批准表 + 起始冻结基线记录。
- 变量清单同步进 `AGENTS.md` §五（注明未设置时维持现行默认）。

## 七、任务清单与任务卡（第 11 项）

- `docs/superpowers/tasks/TASKS.md` 追加「下一阶段」三节：N00（READY_FOR_REVIEW）；N01–N06（M1，READY；N06 为 Lead 集成验收，不设卡）；M2–M8 里程碑任务编号（V01–V07、B07–B12、T01–T08、A10–A16、D01/D02、Q10–Q15、S01–S03）登记 BACKLOG。
- 新建任务卡 `docs/superpowers/tasks/N01.md`–`N05.md`：字段 id/title/priority/milestone/status/branch/worktree/base/depends_on/allowed_paths/port/acceptance（含工作程序与硬性断言）；`base` 均为占位「N00 验收后的实际集成 SHA」，Lead 派发时替换。端口组：N01/N04=A 组 5510–5519、N02/N05=B 组 5520–5529、N03=C 组 5530–5539。
- `docs/superpowers/HANDOFF.md`、`PROGRESS.md` 顶部追加下一阶段交接段（指向本报告与 ADR）。

## 八、提交记录

按提交顺序（Conventional Commits 中文，仅暂存本任务文件；每次提交前 `git diff --check`，pre-commit 钩子 lint/format:check 均绿）：

| # | SHA | 说明 |
| --- | --- | --- |
| 1 | `2023a90` | docs(plans): 归档下一阶段方案全文（与 Lead 源文件逐字节一致） |
| 2 | `2388c2d` | docs(adr): 新增 ADR-013～018 下一阶段契约与新增 API 审批清单 |
| 3 | `d45bdc1` | test(ports): 文档预览与 AI 模拟服务端口环境变量接线 |
| 4 | `ddb3deb` | docs(tasks): 登记任务清单与里程碑，新增任务卡 N01–N05 |
| 5 | `01c2529` | docs(report): 新增 N00 工程准备报告与门禁证据，登记 HANDOFF/PROGRESS |
| 6 | `693624d` | docs(report): 补记提交记录与附录 A（人工评审截图清单与视觉基准重生成制度） |

门禁证据：`gate-logs/n00-{lint,check-api-freeze,format-check,test-unit,test-unit-rerun,typecheck}.log`（六份，`git add -f` 按 Lead 制度归档）。

## 九、风险与移交

1. N01–N03 可立即派发（worktree/端口/契约就绪）；派发时 Lead 需导出对应端口组环境变量并回填任务卡 `base`。
2. `FIT_DOCS_PREVIEW_PORT` 统一覆盖时五个 docs spec 共用一个端口，依赖 d04 既有等待逻辑；如需并行跑 docs spec，须为每个 spec 分配独立端口（当前 Playwright workers=1，评估可接受）。
3. 方案中「上一轮评审十张截图」解读为 RC.1 人工评审使用的十张页面级整页基准（附录 A）；若 Lead 另有截图存档，可替换附录 A 路径清单。
4. 浏览器门禁（e2e/visual/a11y）未在 N00 重跑（沿 RC.1 证据）；fit2 分支不推送、不合并 dev-vite8/master、不发布。

## 十、状态

**READY_FOR_REVIEW**（N00 验收条件逐项满足：基准差异已解释=无漂移；工作区依赖完整；任务卡含 allowed_paths/依赖/端口/验收口径；门禁全绿）。

## 附录 A：RC.1 人工评审十张页面级基准截图（视觉参考）

RC.1 人工评审使用的整页视觉基准（`tests/visual/__snapshots__/visual-chromium/`，1440×900，明/暗各五页）：

1. `playground-light.png`（Playground 首页索引，亮色）
2. `playground-dark.png`（Playground 首页索引，暗色）
3. `gallery-light.png`（组件画廊宿主，亮色）
4. `gallery-dark.png`（暗色）
5. `admin-example-light.png`（订单管理参考应用，亮色）
6. `admin-example-dark.png`（暗色）
7. `ai-workspace-example-light.png`（AI 工作台，亮色）
8. `ai-workspace-example-dark.png`（暗色）
9. `migration-example-light.png`（迁移参考应用，亮色）
10. `migration-example-dark.png`（暗色）

其余 160 张为组件/示例分片级基准（机器像素比对）。正式视觉基准可重复生成制度：

- 生成命令与项目定义见 `internal/testing/src/playwright/config.ts`（`snapshotPathTemplate = {testDir}/visual/__snapshots__/{projectName}/{arg}{ext}`，基准无平台后缀，跨平台可复现）。
- 重生成纪律（沿用既有 Lead 制度）：仅允许针对缺失基准显式重生成；更新既有基准必须逐张提交前后截图、像素 diff 证据（差异原因/区域/比率）与人工评审结论，并附 before/after sha 清单证明其余基准零改动；禁止任何形式的批量刷新；整页截图不得替代组件分片基准。
- 人工评审记录随任务报告归档（`docs/superpowers/reports/<任务号>-report.md`）；从 V07 起，任何视觉变化须先过 ADR-014 §2.6 评审再允许基准更新。
