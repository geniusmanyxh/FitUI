# B02 评审报告 — FitDateRangePicker 日期区间选择器

- 评审人：Lead（Captain FitUI）
- 评审日期：2026-12-28
- 被评审分支：`fit2/b02-date-range-picker`（tip `9a243f8`，代码 `793b54d`，基准 `0db3a4f`）
- 合并提交：见 `git log`（`--no-ff` 合并入 `fit2/b00-integration`）
- 结论：**ACCEPTED**（需求符合性 + 工程质量两轮通过；Lead 在 `.worktrees/b02` 复跑 15 项检查全部通过，含 visual 102、a11y 324、定向 Chromium e2e 16）

## 一、需求符合性评审

| 任务卡 B02 / ADR-009 §3、§5 / 方案 §5.2 要求 | 判定 | 证据 |
|---|---|---|
| `FitDateRangeValue = [string, string] \| null`，默认 `YYYY-MM-DD`，本地日历值、禁止 UTC 转换 | ✅ | `packages/ui/src/date/index.ts` 新增 `isValidDateRange`/`normalizeDateRange`（向后兼容，既有函数零改动）；`date.test.ts` +3 例（同日、跨月、跨年、闰年、月末、倒序、非法结构） |
| `v-model`、`v-model:open`、`disabled`、`readonly`、`clearable`、`size`、`status` | ✅ | `date-range-picker.vue` 双 `defineModel` + props；单测 66 例覆盖 props/events/expose/双模型；e2e 覆盖清空、快捷范围、`v-model:open`、状态与表单 |
| 双面板（左右两月联动、跨月/跨年边界正确） | ✅ | 左月 + 右月联动、`activeInVisibleMonth` roving tabindex 唯一性；单测 + e2e 双面板与移动端堆叠通过 |
| 结束日期不得早于开始日期（选择/输入/快捷范围） | ✅ | 两阶段选择（第二次早于开始则重置开始）、同日合法、倒序/非法受控值归一化为 `null`、快捷范围倒序/越界/禁用端点不可用；单测 + e2e 通过 |
| 快捷范围 `presets` | ✅ | `presetItems` 禁用/非法项过滤；e2e 最近 7 天/最近 30 天/本月通过 |
| 禁用日期 `disabledDate` 与 `min`/`max` 边界 | ✅ | 仅限制区间端点、区间可跨越禁用日期（JSDoc/文档/报告明确）；单测 + e2e 通过 |
| 键盘操作、Form 校验（必填/自定义/error/disabled 传导） | ✅ | `onTriggerKeydown`/`onGridKeydown` + roving tabindex；`FORM_ITEM_CONTEXT_KEY` 注入、`reportValidate('change'/'blur')`；单测 + e2e 必填错误与清除通过 |
| 弹层复用 overlay 体系 | ✅ | `useEscapeStack`/`useFocusTrap`/`useOutsideClose`/`useFloating`/`teleportProps`；e2e 外部点击关闭与 Tab 圈定通过 |
| 明暗主题、品牌色、reduced-motion、仅 Design Tokens | ✅ | `style/index.css` 零硬编码色值（Lead grep 复核）；`prefers-reduced-motion` 降级；a11y 明暗 13 用例通过 |
| 不绑定第三方日期库、不新增依赖 | ✅ | `pnpm-lock.yaml`/`pnpm-workspace.yaml` 零 diff；复用 `packages/ui/src/date/` |
| 新组件统一交付（meta/生成产物/文档/示例/测试/消费） | ✅ | `component.meta.ts`（form/date-range-picker/stable）；`pnpm build:ui` 生成产物；`apps/docs/components/date-range-picker.md` `check:api` 37 组件 0 差异；3 示例；`test:package` 93、`test:treeshake` 37、`test:consumer` 35 |

## 二、工程质量评审

- 改动范围：61 文件，全部在任务卡 allowed paths 内（`packages/ui/src/date/`、`packages/ui/src/date-range-picker/`、locale、生成产物、`apps/docs/components/date-range-picker.md`、`tests/**`、报告、`gate-logs/` 证据）；`pnpm-lock.yaml`、`pnpm-workspace.yaml` 零 diff；未新增依赖。
- TDD：红证据 `gate-logs/b02-tdd-red-date.log` 与 `gate-logs/b02-tdd-red-component.log`（exit 1）→ 实现后绿。
- 视觉基准：新增 4 张 `b02-{light,dark,panel-light,panel-dark}.png`；更新 2 张既有 `playground-{light,dark}.png`（首页新增 3 个 date-range-picker 示例链接，高度 3841 → 3937，diff 43,812 / 178,691 像素）。Lead 复核渲染图（`renders/FITU-14/`）：明暗状态与双面板区间高亮（端点实心 + 区间浅色）正确；playground 更新为列表新增链接的预期变化，接受。
- 公共 API：新增 `FitDateRangePicker`（子路径 `@geniusmanyxh/fit-ui/date-range-picker` + 根入口）、`FitDateRangeValue`/`FitDateRangePreset`/`FitDateRangePickerProps`、`FitDateRangePickerLocaleMessages`（含 `separator`）；共享日期工具新增 `isValidDateRange`/`normalizeDateRange`（向后兼容）；无破坏性变更。
- 两轮自评审发现并修复：区间高亮语义拆分（`is-selected` 端点 / `is-in-range` 区间内 / `is-preview` 草稿）、双面板 roving tabindex 唯一性、`clear()` 草稿残留、非法受控值动态变更单测、快捷范围越界单测、`hoverDate` 残留、生成产物计数断言同步（组件组 36→37、full 54→55、示例 112→115）、文档补齐。
- 遗留说明（接受，不阻塞）：
  1. Form/FormItem 上下文当前无 `readonly` 字段，`readonly` 为组件级 prop；`disabled` 已从 Form/FormItem 传导（与 B01 一致）。
  2. 组件沿用按钮触发器 + 日历浮层，不提供可键入文本输入框；“输入”按受控 `modelValue` 输入处理（倒序/非法归一化为 `null`）。
  3. `disabledDate` 与 `min`/`max` 仅限制区间端点，区间可跨越禁用日期（已在 JSDoc/文档/报告明确）；如需“区间内不得包含禁用日期”另行建卡。
  4. 本机仅 Chromium；Firefox/WebKit 与 tablet/laptop 视口未运行（全量跨浏览器矩阵由 CI 夜间/发布候选 workflow 覆盖）。
  5. `pnpm test:perf` 不在 B02 门禁清单，未改性能基线；`date-range-picker` 产物 30,480 B raw / 7,475 B gzip，样式 13,452 B raw / 2,529 B gzip。
  6. `date-range-picker.vue` 582-584 行（浮层无可聚焦元素时的 Tab 兜底分支）未命中；整体覆盖率 97.17/90.27/96.47/99.29，远高于阈值，未降低覆盖率或扩大排除范围。

## 三、Lead 复跑验证（.worktrees/b02，合并前）

日志：`gate-logs/b02-lead-verify.log`（2026-12-28 06:04–06:16 +08:00）

| 检查 | 结果 |
|---|---|
| `pnpm lint` / `pnpm format:check` / `pnpm typecheck` | PASS（exit 0） |
| `pnpm test:unit` | PASS（98 文件 / 1468 用例） |
| `pnpm test:coverage` | PASS（98 文件 / 1468 用例；Statements 98.94% / Branches 94.8% / Functions 99.07% / Lines 99.75%；公共工具 13/13 100%） |
| `pnpm build` | PASS（37 UI + 6 AI） |
| `pnpm test:package` | PASS（11 文件 / 93 用例） |
| `pnpm test:treeshake` | PASS（6 文件 / 37 用例） |
| `pnpm test:consumer` | PASS（types 9 / styles 14 / examples 4 / size-audit 8） |
| `pnpm docs:build` | PASS |
| `docs check:api` / `check:coverage` | PASS（37 组件，缺页 0，差异 0；35 covered / 0 pending / 0 missing） |
| 定向 e2e（`tests/e2e/components/b02.spec.ts`，chromium-desktop-1440 + mobile-390） | PASS（16 passed，19.5s） |
| `pnpm test:visual` | PASS（102 passed，1.3m） |
| `pnpm test:a11y` | PASS（324 passed，3.2m） |

## 四、结论

ACCEPTED。B02 状态 ACCEPTED。下一任务 B03（FitTimePicker）从 `fit2/b00-integration` 最新 tip 创建 worktree `.worktrees/b03` 派发。
