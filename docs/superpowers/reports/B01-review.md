# B01 评审报告 — FitDatePicker 日期选择器

- 评审人：Lead（Captain FitUI）
- 评审日期：2026-12-28
- 被评审分支：`fit2/b01-date-picker`（tip `28fb9d2`，代码 `64fbec8`，基准 `5c6254b`）
- 合并提交：`d6d22ac`（`--no-ff` 合并入 `fit2/b00-integration`）
- 结论：**ACCEPTED**（需求符合性 + 工程质量两轮通过；Lead 在 `.worktrees/b01` 复跑 15 项检查全部通过，含 visual 98、a11y 311、定向 Chromium e2e 16）

## 一、需求符合性评审

| 任务卡 B01 / ADR-009 §3、§5 / 方案 §5.2 要求 | 判定 | 证据 |
|---|---|---|
| `FitDateValue = string \| null`，默认 `YYYY-MM-DD`，本地日历值、禁止 UTC 转换 | ✅ | `packages/ui/src/date/index.ts` 纯函数（Howard Hinnant 整数算法，无 `Date` UTC 转换）；`date.test.ts` 17 例 100% 覆盖（闰年、月末、跨年、非法输入、本地日期无偏移） |
| `v-model`、`v-model:open`、`disabled`、`readonly`、`clearable`、`size`、`status` | ✅ | `date-picker.vue` 双 `defineModel` + props；单测 56 例覆盖 props/events/expose/双模型；e2e 覆盖清空、快捷选择、`v-model:open`、状态与表单 |
| 禁用日期（`disabledDate` + `min`/`max`） | ✅ | `isDateDisabled` 叠加边界与回调；单测 + e2e（`aria-disabled` 点击不生效、越界禁用） |
| 快捷选择 `presets`、清空为 `null` | ✅ | `presetItems` 禁用/非法项过滤；`clear()` emit `change(null)`/`clear`；e2e 通过 |
| 键盘操作（方向键/Enter/Escape/PageUp/PageDown/Home/End） | ✅ | `onTriggerKeydown`/`onGridKeydown` + roving tabindex；e2e 键盘导航与焦点还原通过 |
| Form 校验集成（必填、自定义校验、error 状态、disabled 传导） | ✅ | `FORM_ITEM_CONTEXT_KEY` 注入、`reportValidate('change'/'blur')`、`status`/`size`/`disabled` 继承；单测 + e2e 必填错误与清除通过 |
| 弹层复用 overlay 体系（ESC/焦点圈定/外部关闭/teleport/定位） | ✅ | `useEscapeStack`/`useFocusTrap`/`useOutsideClose`/`useFloating`/`teleportProps`；e2e 外部点击关闭与 Tab 圈定通过 |
| 明暗主题、品牌色、reduced-motion、仅 Design Tokens | ✅ | `style/index.css` 零硬编码色值（Lead grep 复核）；`prefers-reduced-motion` 降级；a11y 明暗 11 用例通过 |
| 不绑定第三方日期库、不新增依赖 | ✅ | `pnpm-lock.yaml`/`pnpm-workspace.yaml` 零 diff；共享工具 `packages/ui/src/date/` 纯函数 |
| 新组件统一交付（meta/生成产物/文档/示例/测试/消费） | ✅ | `component.meta.ts`（form/date-picker/stable）；`pnpm build:ui` 生成产物；`apps/docs/components/date-picker.md` `check:api` 36 组件 0 差异；3 示例；`test:package` 93、`test:treeshake` 37、`test:consumer` 35 |

## 二、工程质量评审

- 改动范围：60 文件，全部在任务卡 allowed paths 内（`packages/ui/src/date/`、`packages/ui/src/date-picker/`、locale、生成产物、`apps/docs/components/date-picker.md`、`tests/**`、报告、`gate-logs/` 证据）；`pnpm-lock.yaml`、`pnpm-workspace.yaml` 零 diff；未新增依赖。
- TDD：红证据 `gate-logs/b01-tdd-red-date.log`（缺 `../index`，exit 1）与 `gate-logs/b01-tdd-red-component.log`（缺 `../date-picker.vue` + locale 断言失败，exit 1）→ 实现后绿。
- 视觉基准：新增 4 张 `b01-{light,dark,panel-light,panel-dark}.png`；更新 2 张既有 `playground-{light,dark}.png`（首页新增 3 个 date-picker 示例链接，高度 3745 → 3841，diff 178,046 像素 ratio 0.04）。Lead 复核渲染图（`renders/FITU-13/`）：明暗状态与日历浮层配色、选中/禁用态、布局正确；playground 更新为列表新增链接的预期变化，接受。
- 公共 API：新增 `FitDatePicker`（子路径 `@geniusmanyxh/fit-ui/date-picker` + 根入口）、`FitDateValue`/`FitDatePreset`/`FitDatePickerProps`、`FitDatePickerLocaleMessages`（含 `dayLabel`）；共享内部模块 `packages/ui/src/date/` 供 B02/B03 复用；无破坏性变更。
- 两轮自评审发现并修复：日历表格宽度塌陷（flex 百分比循环 → 显式 7 列宽）、roving tabindex 与共享 focus trap 的 Tab 圈定、`label-content-name-mismatch`（触发器/日期按钮可访问名）、淡入动画中间帧对比度采样、`basic.vue` DemoPanel 控件接线、`placement` 单测补齐、生成产物计数断言同步（组件组 35→36、full 53→54、示例 109→112）、文档 CSS Variables 表补齐。
- 遗留说明（接受，不阻塞）：
  1. Form/FormItem 上下文当前无 `readonly` 字段，`readonly` 为组件级 prop；`disabled` 已从 Form/FormItem 传导。Form 级只读如需支持另行建卡（超出 B01 范围）。
  2. 本机仅 Chromium；Firefox/WebKit 与 tablet/laptop 视口未运行（全量跨浏览器矩阵由 CI 夜间/发布候选 workflow 覆盖）。
  3. `pnpm test:perf` 不在 B01 门禁清单，未改性能基线；`date-picker` 产物 28,399 B raw / 8,105 B gzip，样式 11,424 B raw / 2,227 B gzip。
  4. `date-picker.vue` 436-438 行（浮层无可聚焦元素时的 Tab 兜底分支）未命中；整体覆盖率 97.5/91.15/98.05/99.04，远高于阈值，未降低覆盖率或扩大排除范围。

## 三、Lead 复跑验证（.worktrees/b01，合并前）

日志：`gate-logs/b01-lead-verify.log`（2026-12-28 05:04–05:18 +08:00）

| 检查 | 结果 |
|---|---|
| `pnpm lint` / `pnpm format:check` / `pnpm typecheck` | PASS（exit 0） |
| `pnpm test:unit` | PASS（97 文件 / 1399 用例） |
| `pnpm test:coverage` | PASS（97 文件 / 1399 用例；Statements 99.1% / Branches 95.25% / Functions 99.28% / Lines 99.79%；公共工具 13/13 100%） |
| `pnpm build` | PASS（36 UI + 6 AI） |
| `pnpm test:package` | PASS（11 文件 / 93 用例） |
| `pnpm test:treeshake` | PASS（6 文件 / 37 用例） |
| `pnpm test:consumer` | PASS（types 9 / styles 14 / examples 4 / size-audit 8） |
| `pnpm docs:build` | PASS |
| `docs check:api` / `check:coverage` | PASS（36 组件，缺页 0，差异 0；35 covered / 0 pending / 0 missing） |
| 定向 e2e（`tests/e2e/components/b01.spec.ts`，chromium-desktop-1440 + mobile-390） | PASS（16 passed，20.3s） |
| `pnpm test:visual` | PASS（98 passed，1.3m） |
| `pnpm test:a11y` | PASS（311 passed，3.6m） |

## 四、结论

ACCEPTED。合并提交 `d6d22ac`；B01 状态 ACCEPTED。下一任务 B02（FitDateRangePicker）从 `fit2/b00-integration` tip `d6d22ac` 创建 worktree `.worktrees/b02` 派发。
