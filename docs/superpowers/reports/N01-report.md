# N01 交付报告 — 表格加载状态契约修复

- 任务编号：N01（P0，M1 RC.2 质量提升）
- 执行智能体：fit2-n01-table-loading（向 FitUI Captain/Lead 汇报）
- 日期：2027-01-01
- 分支：`fit2/n01-table-loading`；worktree：`.worktrees/n01`（独立 `pnpm install --frozen-lockfile`，Done in 7.6s，lockfile 零变更）
- 基准 SHA：`a52e956`（`fit2/n00-integration` tip，N00 验收后集成基线）
- 受验代码 SHA：验证全绿时工作区即提交 1+2 内容；最终 tip 见 §十 提交记录
- 端口组：Agent A（ADR-013 §2.4）——`FIT_PLAYGROUND_PORT=5510`、`FIT_DOCS_PORT=5511`、`FIT_TEST_PORT=5512`、`FIT_GALLERY_TEST_PORT=5513`、`FIT_ADMIN_TEST_PORT=5514`、`FIT_AI_WORKSPACE_TEST_PORT=5515`、`FIT_MIGRATION_TEST_PORT=5516`、`FIT_DOCS_PREVIEW_PORT=5517`、`FIT_AI_MOCK_PORT=5518`（每次测试/构建命令内一条 `export` 注入；未动任何配置文件默认端口，未结束非本任务进程）

## 一、原始需求与复现步骤

需求（任务卡 / 方案第五章 N01）：修复 `packages/ui/src/table/` 首次请求期间「加载图标 + 空数据说明 + 重置按钮」同时出现的问题，落实 loading×数据 四态状态契约与六条必测行为；M1 公开 API 冻结零差异。

复现（修复前）：

1. 任意 FitTable 传入 `loading: true` 且 `data: []`（首次请求在途）：`FitLoading` 容器形态保留默认插槽（表格本体）并叠加 75% 透明度 `.fit-loading--cover`；
2. `table.vue` 中空态行条件为 `displayData.length === 0`（与 `loading` 无关）→ 空态行连同 `FitEmpty` 空数据说明与业务 `empty` 插槽内容（如 admin-example 订单表 `admin-empty-reset` 重置按钮）穿透遮罩可见、可聚焦；
3. 结果：加载图标、空数据说明、重置按钮三者同屏，且重置按钮仍在 Tab 序列内。

单测复现证据：`gate-logs/n01-unit-red.log`（契约①/迁移用例在 `loading=true + data=[]` 下断言 `.fit-table__empty` 为 null 失败，实际渲染出含「没有符合条件的记录」文本与 `data-testid="n01-empty-reset"` 重置按钮的空态 td）。

## 二、根因分析

- `packages/ui/src/table/table.vue` 空态行渲染条件只看 `displayData.length === 0`，未与 `loading` 互斥；
- `FitLoading` 非全屏形态设计为「内容 + 遮罩」叠加（`.fit-loading--cover` 仅 75% 不透明遮罩），遮罩不做 DOM 移除，空态内容自然穿透；
- 因此「loading×空数据」组合同时渲染了两个互斥状态。修复应在 Table 层收敛（业务请求失败仍由业务经插槽与错误态处理，不新增公开错误 API，遵守任务卡边界）。

## 三、设计依据与最小实现

四态契约（任务卡 acceptance 1）：

| loading | 数据 | 预期 | 实现落点 |
|---|---|---|---|
| true | 空 | 仅显示加载状态 | 空态行不渲染；新增无内容加载占位行承载指示器高度 |
| true | 非空 | 显示刷新状态，保留数据 | 数据行照常渲染，遮罩叠加（既有行为） |
| false | 空 | 显示空数据或 empty 插槽 | 空态行照常渲染（既有行为） |
| false | 非空 | 正常显示数据 | 既有行为 |

最小实现（`table.vue` 一处条件 + 一个占位行）：

1. 空态行条件改为 `displayData.length === 0 && !loading` → 加载期空态行与 `empty` 插槽（含重置按钮）整体退场，自然不进入 Tab 序列；
2. `v-else-if="displayData.length === 0 && loading"` 渲染 `fit-table__loading-row`（`aria-hidden="true"`、无任何文案，`fit-table__loading-cell` 高度 `calc(var(--fit-space-24) * 4)` = 96px）：浏览器实测修复前加载容器仅 47px（表头），24px 指示器 + 「加载中」文案合计 54px 溢出容器约 3.5px；占位行使容器恢复 143px，指示器完整居中（真实浏览器实测，见 §六）。占位行对辅助技术不可见，不构成空态内容，符合「仅显示加载状态」。

## 四、实际修改文件（全部在任务卡 allowed_paths 内）

| 文件 | 变更 |
| --- | --- |
| `packages/ui/src/table/table.vue` | 空态行加 `!loading` 互斥；新增加载占位行分支 |
| `packages/ui/src/table/style/index.css` | 新增 `.fit-table__loading-cell` 高度（仅 spacing token，无硬编码颜色） |
| `packages/ui/src/table/__tests__/table-loading-state.test.ts` | 新增 13 条：四态契约 5 + 状态迁移/必测行为 5 + 加载占位行 3 |
| `packages/ui/src/table/examples/advanced.vue` | 新增「加载×空态互斥」演示块（模拟 3s 慢请求、含重置按钮的 `#empty` 插槽、selection 事件计数；计时器 `onUnmounted` 清理，与 remote-sort 示例同规范） |
| `tests/e2e/components/c09.spec.ts` | 新增 2 条 e2e：慢请求契约（虚拟时钟 3s + Tab 序列断言）、刷新保持行内容/选中与不重复事件 |
| `docs/superpowers/reports/N01-report.md` | 本报告 |
| `gate-logs/n01-*.log`、`gate-logs/n01-evidence.sha` | 本任务门禁证据（`git add -f` 归档，Lead 制度内） |

未触碰：`component.meta.ts`（示例清单不新增，公开示例数保持 174，playground 首页与文档导航零漂移）、`packages/ui` 其余组件、apps/docs、其他任务文件与证据。

## 五、API 与兼容影响

- 公开 Props/Events/Slots/Exposes/导出类型：零变化。`pnpm check:api-freeze` 差异 0（`gate-logs/n01-api-freeze-final.log`：fit-ui 55 组件/179 类型/89 子路径/80 公开值；fit-ai 15/37/35/19）。
- DOM 行为变化仅限「loading=true 且数据为空」此前无测试覆盖的状态；四态中其余三态渲染路径与既有视觉/无障碍基准全部保持不变。

## 六、失败与通过测试证据（实际命令 + 结果 + 退出码）

所有命令均在 worktree 根执行并先导出端口组环境变量；单测 `--maxWorkers=2`，Playwright `--workers=1`。

| # | 阶段 | 命令 | 日志 | 结果 | 退出码 |
|---|---|---|---|---|---|
| 1 | TDD 红（四态） | `pnpm exec vitest run --maxWorkers=2 packages/ui/src/table/__tests__/table-loading-state.test.ts` | `gate-logs/n01-unit-red.log` | 3 failed / 7 passed，失败原因=加载期仍渲染空态行+重置按钮（与目标行为一致） | 1 |
| 2 | 最小实现后绿 | 同上 | `gate-logs/n01-unit-green.log` | 10 passed | 0 |
| 3 | table 全量回归① | `pnpm exec vitest run --maxWorkers=2 packages/ui/src/table/` | `gate-logs/n01-unit-table-all.log` | 8 文件 154 passed | 0 |
| 4 | TDD 红（占位行） | 同 #1 | `gate-logs/n01-unit-loading-row-red.log` | 2 failed / 11 passed（占位行缺失，目标行为一致） | 1 |
| 5 | table 全量回归②（最终） | 同 #3 | `gate-logs/n01-unit-table-all-final.log` | 8 文件 **157 passed** | 0 |
| 6 | 相关单测 | `pnpm exec vitest run --maxWorkers=2 tests/unit/table-types.test.ts tests/unit/theme/state-matrix.test.ts tests/unit/scripts/api-freeze.test.ts` | `gate-logs/n01-unit-related.log` | 3 文件 26 passed | 0 |
| 7 | e2e c09 桌面（首轮/最终） | `pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --project=chromium-desktop-1440 --workers=1 tests/e2e/components/c09.spec.ts` | `gate-logs/n01-e2e-c09-desktop.log` / `-final.log` | 9 passed ×2（含 2 条新 N01 用例） | 0 / 0 |
| 8 | e2e c09 移动（首轮/最终） | 同上 `--project=chromium-mobile-390` | `gate-logs/n01-e2e-c09-mobile.log` / `-final.log` | 9 passed ×2 | 0 / 0 |
| 9 | e2e table 相关（c12+E04 i18n+integration）桌面/移动 | `... --project=chromium-desktop-1440 / chromium-mobile-390 ... tests/e2e/components/c12.spec.ts tests/e2e/components/e04-i18n.spec.ts tests/e2e/integration/table-pagination.spec.ts` | `gate-logs/n01-e2e-table-extra-desktop.log` / `-mobile.log` | 19 passed ×2 | 0 / 0 |
| 10 | 消费方回归（admin-example+migration-example+c12）桌面 | 同上形式 | `gate-logs/n01-e2e-consumers-desktop.log`（首轮 19）/ `gate-logs/n01-e2e-final-extra-desktop.log`（最终 27） | 全部 passed | 0 |
| 11 | docs 回归 | `... --project=chromium-desktop-1440 ... tests/e2e/docs/docs.spec.ts` | `gate-logs/n01-e2e-docs-desktop.log` | 10 passed（DemoFrame 嵌入修改后示例无回归） | 0 |
| 12 | a11y（table spec 首轮/最终） | `... --project=a11y-chromium ... tests/accessibility/components/c12.spec.ts` | `gate-logs/n01-a11y-table.log` / `-final.log` | 24 passed ×2（含远程排序 loading 态 axe 零违规） | 0 |
| 13 | visual（首轮） | `... --project=visual-chromium ... c12+c09+gallery+e05-state-matrix+theme-baseline` | `gate-logs/n01-visual-table.log` | 58 passed | 0 |
| 14 | visual 消费方（首轮） | `... tests/visual/admin-example/ tests/visual/migration-example/` | `gate-logs/n01-visual-consumers.log` | 6 passed | 0 |
| 15 | visual（最终全量相关集） | `... c12+c09+gallery+e05-state-matrix+theme-baseline+admin-example+migration-example` | `gate-logs/n01-visual-final.log` | **64 passed** | 0 |
| 16 | lint | `pnpm lint` | `gate-logs/n01-lint-final.log`（首轮 `n01-lint.log`） | 0 警告 0 错误 | 0 |
| 17 | format | `pnpm format:check` | `gate-logs/n01-format-final.log`（首轮 `n01-format.log`） | 全部符合 | 0 |
| 18 | typecheck | `pnpm typecheck` | `gate-logs/n01-typecheck-final.log`（首轮 `n01-typecheck.log`） | 通过 | 0 |
| 19 | API 冻结 | `pnpm check:api-freeze` | `gate-logs/n01-api-freeze-final.log`（首轮 `n01-api-freeze.log`） | 差异 0 条 | 0 |
| 20 | 证据哈希 | `sha256sum gate-logs/n01-*.log > gate-logs/n01-evidence.sha` | `gate-logs/n01-evidence.sha` | 幂等清单 | — |

视觉基准变化：**零**。`git status --short tests/visual/` 在两轮 visual 后均为空；未更新任何基准截图，无需附前后截图（受影响基准集合为空，理由：改动仅影响「loading=true 且数据为空」组合，全部既有基准（含 e05 状态矩阵 `table·loading` 单元格=有数据加载态、admin/migration 首屏）该组合均不出现）。

## 七、浏览器与视觉证据（真实执行）

1. Playwright e2e 即真实 Chromium 执行：§六 #7–#11 全部经真实浏览器（编译成功不等于完成的反向证明=修复前单测红 + 修复后 e2e 绿）。
2. 真实浏览器专项验证（playground dev 5510 + Playwright chromium 脚本，Playwright Clock 虚拟 3s）：
   - 修复后加载中：`[data-testid="table-advanced-loading"]` 内 `.fit-table__empty` 数量 0、表格文本不含「没有符合条件的记录」、重置按钮不存在（DOM 证据，与 e2e 同断言）；
   - 推进 3s 后：`.fit-empty` 恢复可见（契约③）；
   - 几何实测：修复前加载容器 47px、指示器 54px 溢出；修复后容器 143px、指示器 54px 完整居中（评估记录存 `~/.capy/work/n01/`，属本机临时工件不入库）。
3. 浏览器操作验证截图（明色 1440×900，仅评审参考不入库）：加载中仅表头+遮罩指示器、无空态说明/按钮；加载完成零条记录恢复 FitEmpty+重置筛选按钮。

## 八、性能与体积变化

- 无新增依赖、无新增运行时代码路径的常驻成本：占位行仅在 loading+空数据时渲染一行空 td；
- `table-perf-regression.test.ts`（4 条）在最终全量表中通过（`gate-logs/n01-unit-table-all-final.log`）；
- 包体积：源码 +14 行级改动，不新增导出与样式选择器常驻体积（一个选择器 ≈ 4 行 CSS）。

## 九、两轮评审结果

由 Lead 执行（本报告提交后）：需求符合性（方案 15.1）+ 工程质量（方案 15.2）。本智能体自检对照：

- 目标行为：四态契约 5 条单测 + e2e 2 条逐条落地；六条必测行为映射：①慢请求无空态文案=契约①+e2e 新用例（虚拟时钟 3s）②重置按钮不进 Tab 序列=e2e 连续 8 次 Tab 断言+契约① DOM 无按钮 ③加载结束零条显示 empty 插槽=迁移用例+e2e ④刷新保持行内容与选中=契约②+迁移用例+e2e ⑤loading 切换无重复事件=专用单测（4 次切换 emitted 全空）+e2e selection ×1 恒定 ⑥aria-busy 保留=专用单测（含空数据场景）；
- 兼容约束：既有 4 态外行为零改动；既有基准零更新；既有测试零删改（仅新增文件与新增用例，c09 既有 7 条用例原样通过）；
- Vapor 规范：示例 `<script setup lang="ts" vapor>`、计时器 onUnmounted 清理、无 VDOM 互操作。

## 十、Git 提交记录

`git log --oneline a52e956..HEAD`：

| SHA | 类型 | 说明 |
| --- | --- | --- |
| `a532665` | fix(table) | 加载期间隐藏空态行与空态插槽，新增无内容加载占位行（含 13 条单测） |
| `a0139aa` | test(table) | 新增加载状态契约 e2e 与 advanced 加载×空态演示 |
| 877156f | docs(report) | 本报告与 gate-logs/n01-* 证据（本提交；其后如无追加提交即为分支 tip） |

## 十一、风险与未决问题

1. **加载占位行高度 96px 为设计取值**（spacing token 计算，约为修复前空态行高度量级）：若评审认为需要随密度/尺寸档位变化，属 V02 密度体系范围，本任务不动。
2. **admin-example 订单表首次加载视觉变化**：修复后其首次加载不再显示「没有符合条件的订单+重置筛选」，改为仅加载指示器——即 N01 目标行为本身；N02（订单体验）无需因此返工（其 e2e/visual 本轮已回归通过，见 §六 #10/#15）。
3. **过程记录**：一次 e2e 启动失败，根因是本任务自建的 playground dev 服务（ detached 调试用）与 Playwright webServer 的 Vite 8 command-lock 冲突；停止本任务自有服务后复跑全绿。未触碰任何非本任务进程。
4. 业务请求失败处理边界：按任务卡不新增 Table 公开错误 API，失败态仍由业务层经插槽/错误状态处理（未在本任务范围内改动）。

## 十二、最终状态

READY_FOR_REVIEW（待 Lead 双轮评审与串行 `--no-ff` 合并）。
