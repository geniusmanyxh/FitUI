# Beta.2 阶段验收报告 — FitUI 2.0 企业级核心组件增强（C12–C16）

- 阶段：Beta.2（企业级核心组件增强：FitTable / FitForm / FitSelect 增强 + 订单管理参考应用）
- 分支：`fit2/c00-integration`（本地，未合并至 `dev-vite8`）
- 基准：`bcdbf71`（Beta.1 验收 tip）
- 验收日期：2026-12-30
- 方案依据：`docs/superpowers/plans/fitui-2.0-upgrade-plan.md` 第六章；契约：`docs/superpowers/decisions/ADR-010-beta2-enterprise-contracts.md`
- 结论：**通过**（C12–C16 全部 ACCEPTED；阶段门禁全部通过，含性能门禁恢复；C13 两处全量 e2e 暴露的问题已修复并复跑通过；B07–B10 保持 BACKLOG；未推送、未发布、未部署）

## 一、任务与集成记录

| 任务 | 分支 | 代码 SHA | 报告 SHA | 合并提交 | 评审 | 结论 |
|---|---|---|---|---|---|---|
| C12 FitTable 企业级能力升级 | `fit2/c12-table` | `603027e` | `4fa69d1` | `791e875` | `reports/C12-review.md` | ACCEPTED |
| C13 FitForm 表单能力增强 | `fit2/c13-form` | `832e89d` | `620e0ed` | `97e6767` | `reports/C13-review.md` | ACCEPTED |
| C14 FitSelect 增强 | `fit2/c14-select` | `ba83332` | `a8394b4` | `949cab3` | `reports/C14-review.md` | ACCEPTED |
| C15 订单管理参考应用 | `fit2/c15-admin-example` | `f64954e` | `0e1302a` | `04ffaf8` | `reports/C15-review.md` | ACCEPTED |
| C16 Beta.2 性能回归修复 | `fit2/c16-perf-fix` | 见 `cc7479a` | `docs/superpowers/reports/C16-report.md` | `121ba17` | `reports/C16-review.md` | ACCEPTED |
| C13 回归修复（文档搜索词 + Drawer 滚动测试） | `fit2/c13-form` | `68e57a0` | `bbd7df7` | `bd2b1d7` | `reports/C13-review.md` 补记 | ACCEPTED |

启动提交：`a59c784`（ADR-010 + 任务卡 C12–C15 + TASKS/PROGRESS/HANDOFF）。C16 任务卡提交：`c1c7038`。集成 tip：见 `git log`（`docs(superpowers): 阶段验收通过并落档 Beta.2`）。

## 二、Beta.2 验收表

| 验收项 | 目标 | 结果 | 证据 |
|---|---:|---|---|
| C12 FitTable 企业级能力升级 | 远程排序、受控选择、固定列、列宽调整、泛型类型、树形数据、虚拟滚动、行展开、列配置（默认关闭） | ✅ | `packages/ui/src/table/`；`remoteSort` + `sort-change`（`FitTableSortState \| null`）、`selectedRowKeys` 受控跨页选择、`fixed: 'left'\|'right'`、`resizable` + `column-resize`、`FitTableColumn<Row>`/`FitTableProps<Row>`/`FitTableEmits<Row>`/`FitTableExpose<Row>`/`FitTableEnhancement`、`tree`（懒加载）、`virtual`/`rowHeight`（回退告警）、`type: 'expand'` + `#expand`、`hidden`/`setColumnVisible`/`setColumnOrder`；8 新示例（公开示例 127 → 135）、16 新视觉基准；10000 行虚拟 22.5–23.2ms/216 节点 vs 普通 1591.5–1627.2ms/140032 节点；e2e 16 |
| C13 FitForm 表单能力增强 | 嵌套路径、数组字段、动态规则、局部校验/清除/重置、关联校验、异步竞态、首个错误定位、Dialog/Drawer 联动、readonly 上下文 | ✅ | `packages/ui/src/form/`（`path.ts` 嵌套/数组路径与原型段拒绝、`FitFormRuleSource`、`FitFormRuleContext { model, prop }`、`dependencies`、字段/表单校验序号竞态保护、`validateField`/`clearValidate`/`resetFields`/`scrollToField`、首错滚动聚焦、readonly 上下文接入 B01–B04 控件）；8 新示例（135 → 143）、16 新视觉基准；e2e 16（+ 修复后 4 视口 32） |
| C14 FitSelect 增强 | 远程搜索、Loading/错误/重试、readonly、防抖示例、虚拟滚动、自定义插槽、标签缓存、标签折叠 | ✅ | `packages/ui/src/select/`；`remote` + `search`（IME 保护，重置发 `search('')`）、`loading`/`error`/`errorText`/`retry`、`readonly`（继承 FormItem）、`virtual`/`optionHeight`（分组回退告警；10000 项虚拟 16.4/8.9/9.2ms/12 节点 vs 普通 72.4/64.0ms/10000 节点）、`#option`/`#selected`/`#empty`/`#error`、`labelCache`（未知值回退 `String(value)`）、`maxTagCount` + `+M`；5 新示例（143 → 148）、10 新视觉基准；e2e 10 |
| C15 订单管理参考应用 | `apps/admin-example/`（Vite + Vapor、无新增依赖/路由/状态库）；完整订单流程、可控异步、明暗 + 四视口、tarball 独立消费、门禁接入、e2e/visual/a11y | ✅ | `apps/admin-example/`（`@fit-apps/admin-example`，`createVaporApp()`，仅公开包 API + `/style`，`mock-api.ts` 可控延迟/失败/乱序/空结果，`store.ts` 序号丢弃迟到响应）；`tests/consumer/admin-example.test.ts`（仓库外夹具 + 真实 tarball + 严格 `vue-tsc` + `vite build`）；`admin-example:dev`/`admin-example:build` 接入 verify 15 步 / verify-release 20 步 / ci integration；e2e 52（13 场景 × 4 视口）、visual 3、a11y 8；文档页 `guide/reference-app.md`；`pnpm-lock.yaml` 仅新增该 importer 16 行（Lead 批准方案 A，无新包/无版本变更） |
| C16 性能回归修复 | 恢复 C12/C13/C14 默认路径性能，不改基线/基准脚本/视觉基准 | ✅ | FitTable 按需列宽测量/观察器与列级元数据、FitSelect `hasOptionSlot` 双分支与 entry 复用、FitForm `setTimeout(0)` 可取消延迟滚动 + 线性 `firstFailedField` + `parsedPath` 复用 + 内置规则同步快路径；新增 13 回归用例；`test:perf` 40/40、`test:perf:scenarios` 3/3 全绿（见 §3.1）；三轮评审（rAF → `setTimeout(0)` → 既有 `form-overlay.test.ts` 两处焦点断言改 `await vi.waitFor(...)`，经 Lead 实测同步强制布局 +440% 后批准） |
| 新增跳过测试 | 0 | ✅ | 各任务报告与 diff 核对：无新增 `.skip/.only/.todo`；既有测试仅 `form-overlay.test.ts` 两处焦点断言改为等待（其余断言保留），无删除/弱化 |
| 未授权依赖升级 | 0 | ✅ | `pnpm-workspace.yaml` 零 diff；`pnpm-lock.yaml` 仅 C15 新增 `apps/admin-example` importer（16 行，Lead 批准）；无新增/升级第三方包 |
| 既有门禁保持 | 全部通过 | ✅ | 见 §3.1 阶段验收门禁 |
| B07–B10（P2） | 订单应用需求验证后评估 | ⏸ BACKLOG | C15 需求验证：订单应用不依赖树形/级联/布局组件（FitTree/FitTreeSelect/FitCascader/FitLayout 未使用）；保持 BACKLOG，由负责人决定是否另起批次 |

## 三、门禁与验证证据

### 3.1 阶段验收门禁（`.worktrees/integration`，tip `bd2b1d7`）

日志：`gate-logs/beta2-acceptance-a.log`（2026-12-29 23:40–23:55 +08:00）、`gate-logs/beta2-acceptance-b.log`（2026-12-30 00:15–00:28）、`gate-logs/beta2-acceptance-c.log`（2026-12-30 00:30–01:01）、`gate-logs/beta2-acceptance-c2.log`（2026-12-30 01:50–01:57）

| 检查 | 结果 |
|---|---|
| `node scripts/verify.mjs --steps=lint,format:check,typecheck,test:unit,build:ui,build:ai,test:package,test:treeshake,probe:build,playground:build,admin-example:build,docs:build` | PASS 12/12（unit 126 文件 / 1868 用例；package 93；treeshake 37；admin-example 构建 198 modules；overall exit=0） |
| `FIT_PLAYGROUND_PORT=5144 pnpm test:perf` | PASS（6 文件 / 40 用例；8 场景中位数 8.9/6.8/3.1/35.2/44.2/23.9/23.6/2.2ms 全部低于基线；`table-render` 35.2ms vs 基线 68.5ms） |
| `FIT_PLAYGROUND_PORT=5144 pnpm test:perf:scenarios` | PASS（3 用例；20 场景全部基线内：`table-large-render-1000/5000/10000` 归一化 8.58/47.17/86.29 vs 基线 7.93/43.86/84.89；`select-keyboard-1000/10000` 18.38/188.76 vs 15.62/180.63；`form-validate-100` 0.3333 vs 0.2917，均低于各自门槛） |
| `pnpm test:coverage` | PASS（126 文件 / 1868 用例；Statements 98.37% / Branches 94.17% / Functions 98.93% / Lines 99.51%；公共工具 13/13 100%） |
| `pnpm test:consumer` | PASS（types 10 / styles 14 / examples 4 / size-audit 8，含 admin-example tarball 独立消费） |
| `docs check:api` / `check:coverage` | PASS（41 组件，缺页 0，差异 0；35 covered / 0 pending / 0 missing） |
| `pnpm test:visual` | PASS（157 passed，1.7m；含 C12/C13/C14/C15 新增基准，既有基准零改动） |
| `pnpm test:a11y` | 438 passed / 2 failed（均为既有 `tests/accessibility/components/q04-core.spec.ts` `avatar/fallback` light/dark：外部 `https://invalid.example.com/broken.png` 5s 内未回退超时，环境问题，非 Beta.2 引入；定向复跑 `q04-core` 同为 2 failed / 57 passed，C12–C16 定向 a11y 全绿） |
| `FIT_TEST_PORT=5406 FIT_GALLERY_TEST_PORT=5416 pnpm test:e2e:chromium`（全量 4 视口） | 首轮 1271 passed / 13 failed / 36 skipped（22.7m）。13 项失败全部归因于 C13 并已修复：12 项 docs 搜索分区（C13 在 `apps/docs/components/form.md` 新增“可单独调用”破坏“单独”仅 AI 分区断言）+ 1 项 `c13.spec.ts:194` Drawer 滚动定位在 tablet-768（768×1024 内容不溢出）失败 |
| 修复后复跑受影响 e2e | PASS：`tests/e2e/components/c13.spec.ts` 4 视口 32 passed（44.1s）；`tests/e2e/docs/{d03,d04,docs}.spec.ts` 4 视口 72 passed（2.9m）→ 全量口径 **1284 passed / 36 skipped / 0 failed**（skipped 为既有 `q04-mobile.spec.ts` 在 desktop/laptop/tablet 视口按设计跳过） |

### 3.2 各任务 Lead 复跑（任务 worktree，合并前）

| 任务 | 日志 | 结果 |
|---|---|---|
| C12 | `gate-logs/c12-lead-verify.log` | 15 项全绿（unit 108/1708；coverage 98.78/94.51/99.14/99.74 + 公共工具 100%；package 93；treeshake 37；consumer 35；check:api 41/0/0；check:coverage 35/35；定向 e2e 16；visual 128；a11y 385） |
| C13 | `gate-logs/c13-lead-verify.log` | 14/15 exit 0（unit 116/1758；coverage 98.52/94.29/99.16/99.56；package 93；treeshake 37；consumer 35；check:api 41/0/0；e2e 16；visual 144；全量 a11y 409/2 既有 q04-core，定向 a11y 26） |
| C14 | `gate-logs/c14-lead-verify.log` | 14/15 exit 0（unit 120/1814；coverage 98.54/94.32/99.18/99.58；package 93；treeshake 37；consumer 35；check:api 41/0/0；e2e 10；visual 154；全量 a11y 430/2 既有 q04-core，定向 a11y 21） |
| C15 | `gate-logs/c15-lead-verify.log` | 19/21 exit 0（unit 123/1853；coverage 98.54/94.32/99.18/99.58；package 93；treeshake 37；consumer 35 含 tarball 独立消费；check:api 41/0/0；e2e 52 + 回归 32；visual 157；全量 a11y 438/2 既有 q04-core，定向 a11y 8；定向 q04-core 2/57 确认环境问题） |
| C16 | `gate-logs/c16-lead-verify3.log`、`gate-logs/c16-lead-verify3b.log` | 20/21 exit 0（perf 40/40、scenarios 3/3；unit 126/1868 ×3；coverage 98.37/94.17/98.93/99.51；package 93；treeshake 37；consumer 35；check:api 41/0/0；e2e 64 + 52；visual 157；定向 a11y 79；全量 a11y 438/2 既有 q04-core） |

### 3.3 视觉基准更新说明

- 新增 45 张基准（Beta.1 112 → 157）：C12 16 张（8 示例 × 明暗）、C13 16 张（8 示例 × 明暗）、C14 10 张（5 示例 × 明暗）、C15 3 张（`admin-example-{light,dark}.png` + 明暗差异断言）。
- `playground-{light,dark}.png` 随每个任务新增示例链接按像素证据更新（C12 +256px、C13 +256px、C14 +160px），其余既有基准零改动（各任务 `visual-baseline-before/after.sha` 与报告证据）。

### 3.4 性能回归事件与处理记录

- Beta.2 阶段验收首次运行性能门禁失败（`gate-logs/beta2-perf.log` 两次稳定失败）：`table-render` 83.2ms（+21.5%）、`table-large-render-1000/5000/10000` 归一化 +113%/+114%/+123%、`select-keyboard-1000/10000` +85%/+79%、`form-validate-100` +492%。
- Lead 在 `.worktrees/perf-b1`（Beta.1 tip `bcdbf71`）同机器同时段对照：`test:perf` 40/40 与 `test:perf:scenarios` 3/3 全绿（`table-render` 37.3ms、`table-large-render-1000` 22.4ms、`select-keyboard-1000` 35.7ms、`form-validate-100` 0.8ms），确认是 C12/C13/C14 引入的真实回归（controlMedian 相当，排除机器变慢）。
- 处理：建任务卡 `tasks/C16.md`，派发 C16（FITU-26）修复；三轮评审后合并（`121ba17`）；修复后性能门禁恢复全绿（§3.1）。临时对照 worktree `.worktrees/perf-b1` 已移除。

## 四、遗留与说明

1. **全量 a11y 既有 2 项环境失败**：`q04-core` `avatar/fallback` light/dark 依赖外部 URL（`https://invalid.example.com/broken.png`）5s 内回退，本机网络环境下超时；C12 前（Beta.1 验收 361 passed）正常，自 C13 起记录为环境问题，与 Beta.2 改动无关；未修改该测试。
2. **FitForm 自动滚动时序**：`validate()` 失败后的滚动/聚焦在下一个宏任务（`setTimeout(0)`，可取消）执行，显式 `scrollToField()` 仍同步；`form-overlay.test.ts` 两处焦点断言已改为 `await vi.waitFor(...)`（Lead 实测同步强制布局使 `form-validate-100` 达 3.3–3.9ms / +440%，无法通过性能门禁后批准）。
3. **C15 新增 workspace 包**：`pnpm-lock.yaml` 仅新增 `apps/admin-example` importer 16 行（仅链接现有 catalog 版本与 workspace 包，无新包/无版本变更）；`pnpm-workspace.yaml` 零 diff。
4. **根 `tsconfig.json`**：C15 增加 `apps/admin-example/src/**/*.{ts,vue}` 两行 include（使 `pnpm typecheck` 覆盖应用），未改编译选项。
5. **FitTable/FitSelect 默认路径保留 C12/C14 模板分支**（展开行 `v-if`、每单元格 `:style`、Select 双分支约 40 行重复），已用等价性单测锁定契约；`table-large-render-10000` 归一化余量受 `controlMedian` 波动影响，后续新增逐单元格逻辑需关注。
6. **本机仅 Chromium**：Firefox/WebKit 与 12 项目全量 e2e、`verify:release` 未在本地运行，由 CI 夜间/发布候选 workflow 覆盖。
7. **未执行 `pnpm verify` 全量 15 步（含 e2e 12 项目）与 `verify:release`**；阶段门禁以非浏览器 12 步 + Chromium 全量 e2e/visual/a11y 覆盖。
8. **预览服务**：验收期间因 Vite command-lock 与 integration 同目录冲突停止 playground 预览（5100）；验收后从 `.worktrees/integration` 重启 playground 与文档预览（5385，Beta.2 构建产物）。

## 五、结论

Beta.2 阶段验收通过：C12–C16 全部 ACCEPTED 并合并入 `fit2/c00-integration`；阶段门禁全部通过（verify 非浏览器 12 步、coverage 98.37/94.17/98.93/99.51 + 公共工具 100%、consumer 35、check:api 41/0/0、check:coverage 35/35、test:perf 40、test:perf:scenarios 3、visual 157、a11y 438/2 既有环境问题、Chromium 全量 e2e 1284 passed / 36 skipped / 0 failed）。B07–B10 保持 BACKLOG。未推送、未发布、未部署；交付停留本地 `fit2/c00-integration`。下一步由负责人决定（RC 阶段或另行安排）。
