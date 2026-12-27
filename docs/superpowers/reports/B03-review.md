# B03 评审报告 — FitTimePicker 时间选择器

- 评审人：Lead（Captain FitUI）
- 评审日期：2026-12-28
- 被评审分支：`fit2/b03-time-picker`（tip `8d9d43d`，代码 `6316d22`，基准 `df1ac6d`）
- 合并提交：见 `git log`（`--no-ff` 合并入 `fit2/b00-integration`）
- 结论：**ACCEPTED**（需求符合性 + 工程质量两轮通过；Lead 在 `.worktrees/b03` 复跑 15 项检查全部通过，含 visual 106、a11y 335、定向 Chromium e2e 14）

## 一、需求符合性评审

| 任务卡 B03 / ADR-009 §3、§5 / 方案 §5.2 要求 | 判定 | 证据 |
|---|---|---|
| `FitTimeValue = string \| null`，默认 `HH:mm:ss`，本地时间值、禁止 UTC 转换 | ✅ | `packages/ui/src/time/index.ts` 纯函数（解析/格式化/比较/秒换算/步长/对齐/范围/钳制/归一化，`formatLocalTime` 用本地分量）；`time.test.ts` 16 例 100% 覆盖 |
| `v-model`、`v-model:open`、`disabled`、`readonly`、`clearable`、`size`、`status` | ✅ | `time-picker.vue` 双 `defineModel` + props；单测 57 例覆盖 props/events/expose/双模型；e2e 覆盖清空、`v-model:open`、状态与表单 |
| 时分秒三列（或等价交互） | ✅ | 三列 `role="listbox"`/`role="option"` + roving tabindex；e2e 三列选择、保持展开、回显通过 |
| `step` 步长 | ✅ | 秒级步长合法集合（1–30 秒级 / 60–3600 分钟级），非法回退 1；单测 + e2e 步长用例通过 |
| `min`/`max` 时间限制与 `disabledTime` | ✅ | 闭区间、按步长向内对齐、`min > max` 空区间、`disabledTime` 候选时间判定；单测 + e2e 通过 |
| 非法输入（越界、格式错误、不在步长上）拒绝或纠正并保持受控值一致 | ✅ | `normalizeTimeValue` 非法受控值按空值展示，选择/清空只发合法值；单测覆盖 |
| 键盘操作、Form 校验（必填/自定义/error/disabled 传导） | ✅ | 三列键盘（ArrowUp/Down/Home/End/ArrowLeft/Right/Enter/Space/Escape/Tab）+ Tab 圈定；`FORM_ITEM_CONTEXT_KEY` 注入、`reportValidate('change'/'blur')`；单测 + e2e 通过 |
| 弹层复用 overlay 体系 | ✅ | `useEscapeStack`/`useFocusTrap`/`useOutsideClose`/`useFloating`/`teleportProps`；e2e 外部点击关闭与 Tab 圈定通过 |
| 明暗主题、品牌色、reduced-motion、仅 Design Tokens | ✅ | `style/index.css` 零硬编码色值（Lead grep 复核）；`prefers-reduced-motion` 降级；a11y 明暗 11 用例通过 |
| 不绑定第三方日期库、不新增依赖 | ✅ | `pnpm-lock.yaml`/`pnpm-workspace.yaml` 零 diff；共享 `packages/ui/src/time/` 纯函数 |
| 新组件统一交付（meta/生成产物/文档/示例/测试/消费） | ✅ | `component.meta.ts`（form/time-picker/stable）；`pnpm build:ui` 生成产物；`apps/docs/components/time-picker.md` `check:api` 38 组件 0 差异；3 示例；`test:package` 93、`test:treeshake` 37、`test:consumer` 35 |

## 二、工程质量评审

- 改动范围：61 文件，全部在任务卡 allowed paths 内（`packages/ui/src/time/`、`packages/ui/src/time-picker/`、locale、生成产物、`apps/docs/components/time-picker.md`、`tests/**`、报告、`gate-logs/` 证据）；`pnpm-lock.yaml`、`pnpm-workspace.yaml` 零 diff；未新增依赖。
- TDD：红证据 `gate-logs/b03-tdd-red-*.log`（exit 1）→ 实现后绿。
- 视觉基准：新增 4 张 `b03-{light,dark,panel-light,panel-dark}.png`；更新 2 张既有 `playground-{light,dark}.png`（首页新增 3 个 time-picker 示例链接，高度 3937 → 4033，+96px = 3×32px）。Lead 复核渲染图（`renders/FITU-15/`）：明暗状态与三列浮层（选中 09/30/00 可见）正确；playground 更新为列表新增链接的预期变化，接受。
- 公共 API：新增 `FitTimePicker`（子路径 `@geniusmanyxh/fit-ui/time-picker` + 根入口）、`FitTimeValue`/`FitTimePickerProps`、`FitTimePickerLocaleMessages`；共享时间工具 `packages/ui/src/time/` 为内部模块（未新增包级子路径导出）；无破坏性变更。
- 两轮自评审发现并修复：分钟列活动项未滚动可见（新增 `scrollActiveIntoView`）、Enter/Space 语义统一为提交当前列活动项并保持展开、e2e 严格模式多元素断言、失焦校验用例真实失焦路径、`nextTick` 断言、未使用导入/辅助函数清理、`TIME_UNITS` 声明顺序、滚动分支单测、生成产物计数断言同步（组件组 37→38、full 55→56、样式组 43→44、示例 115→118）、文档补齐。
- 遗留说明（接受，不阻塞）：
  1. Form/FormItem 上下文当前无 `readonly` 字段，`readonly` 为组件级 prop；`disabled` 已从 Form/FormItem 传导（与 B01/B02 一致）。
  2. 组件为按钮触发器 + 三列浮层，不提供可键入文本输入框；“输入”按受控 `modelValue` 输入处理（非法值按空值展示）。
  3. `step` 为秒级步长、`min`/`max` 按步长向内对齐、`min > max` 视为空区间、`disabledTime` 按候选时间判定（JSDoc/文档/报告已明确）。
  4. 本机仅 Chromium；Firefox/WebKit 与 tablet/laptop 视口未运行（全量跨浏览器矩阵由 CI 夜间/发布候选 workflow 覆盖）。
  5. `pnpm test:perf` 不在 B03 门禁清单，未改性能基线。
  6. `time-picker.vue` 555-557 行（浮层无可聚焦元素时的 Tab 兜底分支）未命中；整体覆盖率 96.22/90.55/98.19/99.2，远高于阈值，未降低覆盖率或扩大排除范围。

## 三、Lead 复跑验证（.worktrees/b03，合并前）

日志：`gate-logs/b03-lead-verify.log`（2026-12-28 06:51–07:04 +08:00）

| 检查 | 结果 |
|---|---|
| `pnpm lint` / `pnpm format:check` / `pnpm typecheck` | PASS（exit 0） |
| `pnpm test:unit` | PASS（100 文件 / 1541 用例） |
| `pnpm test:coverage` | PASS（100 文件 / 1541 用例；Statements 98.76% / Branches 94.58% / Functions 99.03% / Lines 99.71%；公共工具 13/13 100%） |
| `pnpm build` | PASS（38 UI + 6 AI） |
| `pnpm test:package` | PASS（11 文件 / 93 用例） |
| `pnpm test:treeshake` | PASS（6 文件 / 37 用例） |
| `pnpm test:consumer` | PASS（types 9 / styles 14 / examples 4 / size-audit 8） |
| `pnpm docs:build` | PASS |
| `docs check:api` / `check:coverage` | PASS（38 组件，缺页 0，差异 0；35 covered / 0 pending / 0 missing） |
| 定向 e2e（`tests/e2e/components/b03.spec.ts`，chromium-desktop-1440 + mobile-390） | PASS（14 passed，19.9s） |
| `pnpm test:visual` | PASS（106 passed，1.4m） |
| `pnpm test:a11y` | PASS（335 passed，3.7m） |

## 四、结论

ACCEPTED。B03 状态 ACCEPTED。下一任务 B04（FitUpload）从 `fit2/b00-integration` 最新 tip 创建 worktree `.worktrees/b04` 派发。
