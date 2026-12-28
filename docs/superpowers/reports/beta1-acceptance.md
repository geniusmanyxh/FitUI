# Beta.1 阶段验收报告 — FitUI 2.0 基础组件能力补齐（B01–B06）

- 阶段：Beta.1（基础组件能力补齐：日期/时间/上传/间距/栅格）
- 分支：`fit2/b00-integration`（本地，未合并至 `dev-vite8`）
- 基准：`659af09`（Alpha.3 验收 tip）
- 验收日期：2026-12-28
- 方案依据：`docs/superpowers/plans/fitui-2.0-upgrade-plan.md` 第五章；契约：`docs/superpowers/decisions/ADR-009-beta1-component-contracts.md`
- 结论：**通过**（B01–B06 全部 ACCEPTED；阶段门禁全部通过；B07–B10 保持 BACKLOG；未推送、未发布、未部署）

## 一、任务与集成记录

| 任务 | 分支 | 代码 SHA | 报告 SHA | 合并提交 | 评审 | 结论 |
|---|---|---|---|---|---|---|
| B01 FitDatePicker 日期选择器 | `fit2/b01-date-picker` | `64fbec8` | `28fb9d2` | `d6d22ac` | `reports/B01-review.md` | ACCEPTED |
| B02 FitDateRangePicker 日期区间选择器 | `fit2/b02-date-range-picker` | `793b54d` | `9a243f8` | `5e9f2af` | `reports/B02-review.md` | ACCEPTED |
| B03 FitTimePicker 时间选择器 | `fit2/b03-time-picker` | `6316d22` | `8d9d43d` | `7bdddca` | `reports/B03-review.md` | ACCEPTED |
| B04 FitUpload 上传 | `fit2/b04-upload` | `8dbe50e` | `07a219b` | `5a26105` | `reports/B04-review.md` | ACCEPTED |
| B05 FitSpace 间距 | `fit2/b05-space` | `428beaf` | `29f3060` | `c8c51d0` | `reports/B05-review.md` | ACCEPTED |
| B06 FitGrid / FitGridItem 栅格 | `fit2/b06-grid` | `cb465ca` | `74a82af` | `3e4deb5` | `reports/B06-review.md` | ACCEPTED |

集成 tip：`7719cae`（`docs(superpowers): 评审通过 B06 并合并落档`）。启动提交：`5c6254b`（ADR-009 + 任务卡 B01–B10 + TASKS/PROGRESS/HANDOFF）。

## 二、Beta.1 验收表

| 验收项 | 目标 | 结果 | 证据 |
|---|---:|---|---|
| B01 FitDatePicker | 单日期、禁用日期、快捷选择、清空；`FitDateValue = string \| null`，YYYY-MM-DD | ✅ | `packages/ui/src/date-picker/` + 共享 `packages/ui/src/date/`；`v-model`/`v-model:open`/`disabled`/`readonly`/`clearable`/`size`/`status`；`disabledDate`/`min`/`max`/`presets`；键盘日历模式；Form 校验；单测 56 例 + 日期工具 17 例；e2e 16、visual 4 新基准、a11y 11 |
| B02 FitDateRangePicker | 日期区间、双面板、快捷范围；`FitDateRangeValue = [string, string] \| null`；结束 ≥ 开始 | ✅ | `packages/ui/src/date-range-picker/` + `date` 工具新增 `isValidDateRange`/`normalizeDateRange`；双面板联动、两阶段选择、快捷范围、非法受控值归一化 `null`；单测 66 例 + 区间工具 3 例；e2e 16、visual 4 新基准、a11y 13 |
| B03 FitTimePicker | 时分秒、步长、时间限制；`FitTimeValue = string \| null`，HH:mm:ss | ✅ | `packages/ui/src/time-picker/` + 共享 `packages/ui/src/time/`（16 例 100% 覆盖）；三列 listbox + roving tabindex、`step`/`min`/`max`/`disabledTime`、非法受控值拒绝；单测 57 例；e2e 14、visual 4 新基准、a11y 11 |
| B04 FitUpload | 文件列表、拖拽、进度、取消、重试；`FitUploadStatus`/`FitUploadFile` 契约 | ✅ | `packages/ui/src/upload/`；`upload(file, signal, onProgress)` 业务注入、数量/大小/类型/重复校验、`AbortSignal` + `seq` 丢弃迟到响应、卸载后不回写、部分失败、上传中表单提交语义；单测 52 例；e2e 10、visual 2 新基准、a11y 10 |
| B05 FitSpace | 水平垂直间距、换行、对齐 | ✅ | `packages/ui/src/space/`；`direction`/`size`（预设+数值）/`wrap`/`align`/`justify`/`split`/`block`；Vapor Block 插槽渲染；单测 23 例；e2e 10、visual 2 新基准、a11y 8 |
| B06 FitGrid / FitGridItem | 响应式布局、跨列、间距 | ✅ | `packages/ui/src/grid/`；`cols`/`gap`/`rowGap`/`columnGap` + `span`/`offset` 响应式（sm 640 / md 768 / lg 1024 / xl 1280px）；单测 23 例；e2e 10、visual 2 新基准、a11y 8 |
| 日期时间契约（§5.2） | 本地日历值、禁止 UTC 转换、不绑定第三方日期库；覆盖闰年/月末/跨年/键盘/禁用日期/Form 校验 | ✅ | `date/` 与 `time/` 纯函数（整数算法/本地分量，无 UTC 转换）；`pnpm-lock.yaml`/`pnpm-workspace.yaml` 零 diff；各组件单测/e2e 覆盖 |
| 上传契约（§5.3） | 状态/文件结构、限制、类型过滤、拖拽、多选、自定义上传、取消、重试、移除、AbortSignal、卸载后不回写、重复/部分失败/迟到响应/上传中提交 | ✅ | `FitUploadStatus`/`FitUploadFile` 字段与契约一致；`upload` 第三参数 `onProgress` 向后兼容扩展；单测 + e2e 覆盖 |
| 新组件统一交付（§5.4） | 源码/类型/元数据/独立入口、Tokens 主题样式、中文 JSDoc、基础/进阶/异常示例、Props/Events/Slots/Expose/双向绑定测试、键盘与无障碍、明暗与移动端视觉、真实 tarball 子路径消费、自动导入/Tree Shaking/文档导航/可复制示例 | ✅ | 6 个组件组均含 `component.meta.ts` + `pnpm build:ui` 生成产物（UI 组件组 35 → 41，full 53 → 60，公开示例 109 → 127）；`check:api` 41 组件 0 差异；`check:coverage` 35/35；`test:package` 93（127 示例独立构建+严格类型检查）；`test:treeshake` 37；`test:consumer` 35；a11y 361（含 B01–B06 新用例）；visual 112（含 18 张新基准） |
| 新增跳过测试 | 0 | ✅ | 各任务报告与 diff 核对：无新增 `.skip/.only/.todo`，无删除/弱化既有断言（仅按新组件同步生成产物计数断言） |
| 未授权依赖升级 | 0 | ✅ | `pnpm-lock.yaml`、`pnpm-workspace.yaml` 零 diff；未新增依赖 |
| 既有门禁保持 | 全部通过 | ✅ | 见 §3.1 阶段验收门禁 |
| B07–B10（P2） | 订单管理参考页需求验证后进入独立批次 | ⏸ BACKLOG | 任务卡 `tasks/B07.md`–`B10.md` 已建（BACKLOG）；待 Beta.2 C15 需求验证后由 Lead 分配端口并派发 |

## 三、门禁与验证证据

### 3.1 阶段验收门禁（`.worktrees/integration`，tip `7719cae`）

日志：`gate-logs/beta1-acceptance.log`（2026-12-28 13:10–13:39 +08:00）、`gate-logs/beta1-perf-rerun.log`（2026-12-28 13:43–13:44 +08:00）

| 检查 | 结果 |
|---|---|
| `node scripts/verify.mjs --steps=lint,format:check,typecheck,test:unit,build:ui,build:ai,test:package,test:treeshake,probe:build,playground:build,docs:build` | PASS 11/11（unit 103 文件 / 1639 用例；package 93；treeshake 37；overall exit=0） |
| `pnpm test:coverage` | PASS（103 文件 / 1639 用例；Statements 98.7% / Branches 94.6% / Functions 99.08% / Lines 99.73%；公共工具 13/13 100%） |
| `pnpm test:consumer` | PASS（types 9 / styles 14 / examples 4 / size-audit 8） |
| `docs check:api` / `check:coverage` | PASS（41 组件，缺页 0，差异 0；35 covered / 0 pending / 0 missing） |
| `FIT_PLAYGROUND_PORT=5144 pnpm test:perf` | 首轮（紧随 verify/coverage/consumer 之后）1 failed / 39 passed：8 场景中位数全部高于基线（button-mount 47ms vs 14ms 等，机器高负载）；空闲后复跑 PASS（6 文件 / 40 用例；8 场景中位数 10.6/7.4/4.1/51.4/58.2/33/31.4/2.8ms 全部低于基线） |
| `FIT_PLAYGROUND_PORT=5144 pnpm test:perf:scenarios` | 首轮 1 failed / 2 passed（table-large-render-5000/10000 归一化退化 34.5%/38.6%，对照因子 3.61/3.31 表明机器高负载）；空闲后复跑 PASS（1 文件 / 3 用例；20 场景；sort-10000 归一化 min 215.4 vs 基线 252） |
| `pnpm test:visual` | PASS（112 passed，1.3m） |
| `pnpm test:a11y` | PASS（361 passed，3.7m） |
| `FIT_TEST_PORT=5406 FIT_GALLERY_TEST_PORT=5416 pnpm test:e2e:chromium` | PASS（1148 passed / 36 skipped / 0 failed，16.0m；skipped 为既有 `q04-mobile.spec.ts` 在 desktop/laptop/tablet 视口按设计跳过，mobile-390 运行） |

### 3.2 各任务 Lead 复跑（任务 worktree，合并前）

| 任务 | 日志 | 结果 |
|---|---|---|
| B01 | `gate-logs/b01-lead-verify.log` | 15 项全绿（unit 97/1399；coverage 99.1/95.25/99.28/99.79 + 公共工具 100%；package 93；treeshake 37；consumer 35；check:api 36/0/0；check:coverage 35/35；定向 e2e 16；visual 98；a11y 311） |
| B02 | `gate-logs/b02-lead-verify.log` | 15 项全绿（unit 98/1468；coverage 98.94/94.8/99.07/99.75；package 93；treeshake 37；consumer 35；check:api 37/0/0；e2e 16；visual 102；a11y 324） |
| B03 | `gate-logs/b03-lead-verify.log` | 15 项全绿（unit 100/1541；coverage 98.76/94.58/99.03/99.71；package 93；treeshake 37；consumer 35；check:api 38/0/0；e2e 14；visual 106；a11y 335） |
| B04 | `gate-logs/b04-lead-verify.log` | 15 项全绿（unit 101/1593；coverage 98.68/94.46/99.07/99.73；package 93；treeshake 37；consumer 35；check:api 39/0/0；e2e 10；visual 108；a11y 345） |
| B05 | `gate-logs/b05-lead-verify.log` | 15 项全绿（unit 102/1616；coverage 98.69/94.52/99.08/99.73；package 93；treeshake 37；consumer 35；check:api 40/0/0；e2e 10；visual 110；a11y 353） |
| B06 | `gate-logs/b06-lead-verify.log` | 15 项全绿（unit 103/1639；coverage 98.7/94.6/99.08/99.73；package 93；treeshake 37；consumer 35；check:api 41/0/0；e2e 10；visual 112；a11y 361） |

### 3.3 视觉基准更新说明

- 新增 18 张组件基准：`b01-{light,dark,panel-light,panel-dark}`、`b02-{light,dark,panel-light,panel-dark}`、`b03-{light,dark,panel-light,panel-dark}`、`b04-{light,dark}`、`b05-{light,dark}`、`b06-{light,dark}`（Lead 已查看各任务渲染图确认明暗配色与布局）。
- `playground-{light,dark}.png` 随每个任务新增 3 个示例链接更新 6 次（页面高度 3745 → 4321px，每次 +96px = 3×32px）；各任务均以像素 diff 证据（下移后逐像素一致）确认仅新增链接及下方位移，Lead 复核接受。其余既有基准零改动。

### 3.4 环境限制与说明（如实记录）

1. 本机仅安装 Chromium（chromium-1260 + headless shell）；Firefox/WebKit 与 12 项目全量 e2e 未运行（由 CI 夜间/发布候选 workflow 覆盖）。
2. `pnpm test:perf` / `test:perf:scenarios` 对机器负载敏感：首轮在连续门禁后运行出现全场景高负载失败（对照因子 3.31–3.61），空闲后复跑全部通过；未修改任何性能基线（`tests/perf/baseline.json`、`tests/perf/scenarios-baseline.json` 零 diff）。
3. 未执行 `pnpm verify` 全量 14 步（含 e2e 12 项目）与 `verify:release`；阶段门禁以非浏览器 11 步 + Chromium 全量 e2e/visual/a11y 覆盖。
4. 各任务未运行 `pnpm test:perf`（不在任务卡门禁清单），阶段验收统一执行。
5. 未推送远程、未 npm 发布、未打 tag、未部署；未合并至 `dev-vite8`。

## 四、遗留与后续

1. **B07–B10（P2）**：FitTree / FitTreeSelect / FitCascader / FitLayout 任务卡已建（BACKLOG），待 Beta.2 C15 订单管理参考应用需求验证后由 Lead 分配端口、细化契约并派发。
2. **Form 级只读**：Form/FormItem 上下文当前无 `readonly` 字段，B01–B04 的 `readonly` 为组件级 prop；如需 Form 级只读需扩展 Form 上下文（另行建卡）。
3. **日期/时间组件“输入”语义**：B01–B03 为按钮触发器 + 浮层，不提供可键入文本输入框；非法受控值按空值展示/拒绝。如需可键入输入另行建卡。
4. **FitUpload 上传中表单提交**：Form 无内置阻止逻辑，业务自定义规则检查 `status === 'uploading'` 拒绝提交（states 示例/单测/e2e 覆盖）。
5. **FitGrid 体积**：`grid/style.css` 原始 24,234 B / gzip 2,846 B（360 条响应式类规则）；如需缩小原始体积可后续评估 CSS 变量 + 媒体查询方案。
6. **本地候选版本**：Beta.1 未创建 Changeset/候选版本（由负责人决定是否在后续阶段统一处理）。
7. **worktrees 保留**：`.worktrees/b01`–`.worktrees/b06` 保留供审计；crew 线程 FITU-13..FITU-18 已归档。

## 五、结论

Beta.1 阶段验收通过：B01–B06 全部 ACCEPTED 并合并入 `fit2/b00-integration`（tip `7719cae`）；阶段门禁全部通过（verify 非浏览器 11 步、coverage 98.7/94.6/99.08/99.73 + 公共工具 100%、consumer 35、check:api 41/0/0、check:coverage 35/35、test:perf 40、test:perf:scenarios 3、visual 112、a11y 361、Chromium e2e 1148 passed / 36 skipped / 0 failed）。B07–B10 保持 BACKLOG。未推送、未发布、未部署；交付停留本地 `fit2/b00-integration`。
