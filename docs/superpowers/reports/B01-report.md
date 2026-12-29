# B01 交付报告 — FitDatePicker 日期选择器

## 一、任务信息

| 项目     | 内容                                                                                     |
| -------- | ---------------------------------------------------------------------------------------- |
| 任务编号 | B01（FitUI 2.0 Beta.1，基础组件能力补齐）                                                |
| 分支     | `fit2/b01-date-picker`                                                                   |
| worktree | `F:/CodeSpace/FitUI/.worktrees/b01`                                                      |
| 基准 SHA | `5c6254b7988eb18fcbc1367ef1e12fd90b1ab716`（`fit2/b00-integration` 验收 tip）            |
| 代码提交 | `64fbec82d7026638dfe1f744992e9dfc4c4d0907`（`feat(date-picker): 新增 FitDatePicker 日期选择器与共享日期工具`） |
| 报告提交 | 本文件所在提交（分支 tip；最终 SHA 见 `git log` 与 Captain 最终回复）                    |
| 依据     | `AGENTS.md`、`CREW.md`、ADR-009 §3/§5、`docs/superpowers/tasks/B01.md`、升级方案 §5.1/5.2/5.4 |
| 状态     | `READY_FOR_REVIEW`                                                                       |

## 二、问题复现（TDD 红证据）

B01 目标：新增共享日期工具 `packages/ui/src/date/` 与单日期选择器 `FitDatePicker`，支持禁用日期、快捷选择、清空、键盘日历模式、Form 集成、明暗主题与 reduced-motion，且不绑定第三方日期库。实现前先写失败测试并执行：

| 命令 | 结果 | 退出码 | 日志 |
| --- | --- | ---: | --- |
| `pnpm exec vitest run packages/ui/src/date/__tests__/date.test.ts` | 测试套件失败：`Cannot find module '../index'`（日期工具尚未实现） | 1 | `gate-logs/b01-tdd-red-date.log` |
| `pnpm exec vitest run packages/ui/src/date-picker/__tests__/date-picker.test.ts packages/ui/src/locale/__tests__/messages.test.ts` | 组件测试失败：`Cannot find module '../date-picker.vue'`；locale 断言失败（`datePicker` 文案未定义） | 1 | `gate-logs/b01-tdd-red-component.log` |

实现后浏览器验收阶段还复现并修复了以下真实缺陷（保留日志）：

- 首轮 Chromium e2e：日期格点击报 `element is outside of the viewport`（日历表格宽度 1,000,000px，面板内容被挤出视口）；清空按钮角色名与触发器 `aria-label="可清空"` 子串冲突；`aria-disabled` 日期格被 Playwright 判定不可点击；Tab 焦点圈定未按 roving tabindex 循环。
- 首轮 a11y：`label-content-name-mismatch(serious)`（触发器 `aria-label` 未包含可见日期文本；日期按钮 `aria-label="2026-12-01"` 的 token 与可见文本 `1` 不一致）；淡入动画中间帧导致选中日期对比度 4.13:1 被 axe 判 serious。
- 首轮全量 visual：`playground-light.png` / `playground-dark.png` 因首页新增 3 个 date-picker 示例链接，页面高度 3745px → 3841px，差异 178,046 像素（ratio 0.04）。

## 三、根因

1. **缺少共享日期工具**：既有组件无本地日历值纯函数；直接使用 `Date` UTC 转换会在非 UTC 时区造成日期偏移，需独立 `packages/ui/src/date/` 纯函数层（Howard Hinnant 整数算法）供 B01/B02/B03 复用。
2. **日历表格宽度塌陷**：`.fit-date-picker__calendar` 作为 `flex: none` 的自动宽度 flex 子项，内部 `table { width: 100% }` 形成百分比循环，浏览器把表格撑到 1,000,000px；面板被 `max-width: 360px` 裁切后日期格全部落在视口外。修复为日历容器显式 `width: calc(var(--_fit-date-picker-day-size) * 7)`（224px），并收敛快捷区最小宽度使带快捷项面板宽 355px（≤ 360px 上限）。
3. **共享焦点圈定与 roving tabindex 不匹配**：`useFocusTrap` 的 `FOCUSABLE_SELECTOR` 含 `button`，会把 `tabindex="-1"` 的 42 个日期格误当可聚焦末元素，导致 Tab 从真实末元素逃出浮层。未修改共享 `dialog/use-overlay.ts`（任务范围外），在 `date-picker.vue` 的 `onPanelKeydown` 中按真实 Tab 顺序补齐首尾循环，其余按键继续委托共享 trap。
4. **axe 可访问名称规则**：`label-content-name-mismatch` 要求可访问名称包含可见文本的完整 token。触发器改为 `label` 与当前显示值组合为 `aria-label`；日期按钮改用本地化完整日期（zh-CN「2026年12月1日」/ en-US `12/1/2026`），新增 locale `dayLabel` 插值函数。
5. **a11y 采样时机**：面板淡入动画 `opacity: 0 → 1` 期间 axe 采样到半透明混合色（#318983 / #fefefe，4.13:1）。动态交互态 a11y 用例在打开前调用 `disableAnimations(page)`（与既有画廊 a11y 用例一致），采样最终配色。
6. **DemoPanel 控件未接线**：`basic.vue` 未声明 props，文档 `DemoPanel` 发送的 `demo:update-props` 仅落到根元素属性。为 `basic.vue` 增加 `size/disabled/readonly/clearable/status` props 并绑定到主演示实例（默认值与控件一致，不改变默认渲染）。
7. **既有生成产物断言同步**：新增组件使 UI 组件组 35 → 36、full 注册 53 → 54、公开示例 109 → 112；同步 `vapor-plugin.test.ts`、`consumer/styles.test.ts`、`package/style-deps.test.ts`、`treeshake/style-consumption.test.ts` 计数断言（仅按新组件更新，未削弱既有断言）。
8. **playground 主题基准变化**：首页索引由生成产物 `examples.json` 驱动，新增 3 个 date-picker 示例链接使页面变长；以实际 diff 为依据更新 `playground-light.png` / `playground-dark.png` 两个基准（其余既有基准零改动）。

## 四、修改范围

| 文件 | 变更 |
| --- | --- |
| `packages/ui/src/date/index.ts`（新增） | 共享日期工具纯函数：`isLeapYear` / `daysInMonth` / `parseDate` / `isValidDate` / `formatDate` / `formatLocalDate` / `todayString` / `compareDate` / `addDays` / `addMonths` / `startOfMonth` / `endOfMonth` / `isDateInRange` / `getWeekday` / `getMonthGrid`；导出 `FitDateParts` / `FitCalendarCell`。全部基于年月日分量或整数运算，无 UTC 转换。 |
| `packages/ui/src/date/__tests__/date.test.ts`（新增，17 例） | 闰年、大小月、严格解析/格式化、本地日期无 UTC 偏移、比较、加减天数/月数（月末收敛、跨年、越界）、月初/月末、闭区间、星期、6×7 网格（周一起始/周日起始/越界补齐格）。 |
| `packages/ui/src/date-picker/date-picker.vue`（新增） | Vapor SFC 组件：`defineModel` 双模型（`modelValue`/`open`）；props placeholder/disabled/readonly/clearable/size/status/disabledDate/min/max/presets/placement/teleport/name/id/label/required/describedBy/validateEvent；emits change/clear/focus/blur；expose focus/blur/clear/open/close；FormItem 上下文继承与 change/blur 校验；overlay 复用 `nextOverlayId`/`useEscapeStack`/`useFocusTrap`/`useOutsideClose`/`useFloating`/`teleportProps`；完整键盘日历模式；roving tabindex；本地化 `aria-label`。 |
| `packages/ui/src/date-picker/types.ts`（新增） | `FitDateValue = string \| null`、`FitDatePreset`、`FitDatePickerProps`（中文 JSDoc）。 |
| `packages/ui/src/date-picker/component.meta.ts`（新增） | `name: 'FitDatePicker'`、`dir: 'date-picker'`、`category: 'form'`、`docs: 'components/date-picker'`、`exports: ['FitDatePicker']`、`examples: ['basic','features','states']`、`status: 'stable'`。 |
| `packages/ui/src/date-picker/index.ts`（新增） | 子路径入口：导入 `./style/index.css`，导出组件与类型。 |
| `packages/ui/src/date-picker/style/index.css`（新增） | 仅引用 Design Tokens；sm/md/lg、error/success/warning、disabled/readonly、浮层与日历网格、快捷区、清空按钮、焦点环、`prefers-reduced-motion` 降级；无硬编码色值/阴影/动效。 |
| `packages/ui/src/date-picker/examples/{basic,features,states}.vue`（新增） | basic（基础选择 + DemoPanel props）、features（禁用日期/min/max/快捷选择/清空/v-model:open）、states（尺寸/状态/表单校验/禁用表单）。 |
| `packages/ui/src/date-picker/__tests__/`（新增） | `date-picker.test.ts` 56 例 + `date-picker-expose-host.vue` + `date-picker-form-host.vue`：props/events/expose/v-model/v-model:open、键盘、禁用日期、presets、clearable、teleport/placement、Form 校验、locale、样式纪律。 |
| `packages/ui/src/locale/messages.ts`、`locale/index.ts`、`config-provider/types.ts`、`locale/__tests__/messages.test.ts` | 新增 `FitDatePickerLocaleMessages`（placeholder/clear/prevMonth/nextMonth/dialogLabel/monthLabel/dayLabel/weekdays）与 zh-CN/en-US 文案；导出类型；补 locale 断言。 |
| `packages/ui/src/{full,index,style}.ts`、`packages/ui/package.json`、`packages/ui/src/generated/*` | `pnpm build:ui` 生成产物：子路径 exports、全量注册、根入口导出、样式入口、manifest/docs-nav/examples/whitelist。 |
| `apps/docs/components/date-picker.md`（新增） | Props/Events/Slots/Exposes 表、DemoFrame basic/features/states、DemoPanel、CSS Variables、无障碍、Vapor 说明、源码链接；`check:api` 0 差异。 |
| `tests/e2e/components/b01.spec.ts`（新增，8 用例） | 打开/选择/回显、键盘导航与焦点还原、清空/快捷选择/v-model:open、禁用日期与 min/max、状态与表单校验、暗色主题、视口与触控尺寸、外部点击与 Tab 圈定；Chromium desktop-1440 + mobile-390。 |
| `tests/visual/components/b01.spec.ts`（新增，4 基准） | `b01-light.png` / `b01-dark.png`（states 示例明暗）+ `b01-panel-light.png` / `b01-panel-dark.png`（日历浮层明暗）。 |
| `tests/accessibility/components/b01.spec.ts`（新增，11 用例） | 3 示例 × 明暗 + 日历展开态 × 明暗 + 快捷选择展开态 × 明暗 + 表单错误态；axe 零 serious/critical。 |
| `tests/visual/__snapshots__/visual-chromium/playground-{light,dark}.png` | 因首页新增 3 个 date-picker 示例链接更新（证据见 §2/§9）。 |
| `tests/{consumer/styles,package/style-deps,treeshake/style-consumption,unit/vite-plugin/vapor-plugin}.test.ts` | 同步组件组 35 → 36、full 53 → 54、no-deps 列表加 date-picker 等生成产物断言。 |
| `gate-logs/b01-*.log`（新增，强制跟踪） | TDD 红证据、各门禁与浏览器验收日志。 |
| `docs/superpowers/reports/B01-report.md`（新增） | 本报告。 |

未修改：`pnpm-lock.yaml`、`pnpm-workspace.yaml`、根配置、公共 tsconfig、`AGENTS.md`、任务卡、`packages/theme/src/state-matrix.ts`、`tests/fixtures/component-gallery/src/app.vue`、其他任务 worktree。

## 五、API 影响

- **新增公开组件**：`FitDatePicker`（子路径 `@geniusmanyxh/fit-ui/date-picker` 与根入口导出），`FitDateValue`、`FitDatePreset`、`FitDatePickerProps` 类型导出。
- **新增公开 locale 类型**：`FitDatePickerLocaleMessages`（含 `dayLabel`），zh-CN/en-US 内置文案；`FitLocaleMessages` 增加 `datePicker` 字段（类型层面新增，既有字段不变）。
- **新增共享内部模块**：`packages/ui/src/date/index.ts` 纯函数与 `FitDateParts`/`FitCalendarCell` 类型，供 B02/B03 复用；未新增包级子路径导出。
- **生成产物**：`packages/ui/package.json` 新增 `./date-picker` 与 `./date-picker/style.css` 导出；`full.ts` 注册 `FitDatePicker`；`style.ts` 引入样式；`generated/*` 增加元数据/示例/导航/白名单。
- **无破坏性变更**：既有组件 API、样式、主题令牌与测试断言未削弱；仅按新组件更新计数断言。
- **Form 集成说明**：Form/FormItem 上下文当前仅提供 `disabled`/`size`/`status`/`describedBy`，无 `readonly` 上下文字段；`readonly` 为组件级 prop（可聚焦查看、不可打开/修改），`disabled` 可从 Form/FormItem 传导。
- **无新依赖**：锁文件与 workspace catalog 零 diff，未绑定第三方日期库。

## 六、测试命令、结果与退出码

全部在 `F:/CodeSpace/FitUI/.worktrees/b01` 内执行；`test:package`、`test:treeshake`、`test:consumer` 串行执行；浏览器端口使用任务卡 `FIT_TEST_PORT=5401` / `FIT_GALLERY_TEST_PORT=5411`，结束后确认无监听。日志位于 `gate-logs/b01-*.log`（已随代码提交归档）。

| 命令 | 结果 | 退出码 | 日志 |
| --- | --- | ---: | --- |
| `pnpm exec vitest run packages/ui/src/date/__tests__/date.test.ts`（TDD 红） | 失败：缺 `../index` | 1 | `gate-logs/b01-tdd-red-date.log` |
| `pnpm exec vitest run packages/ui/src/date-picker/__tests__/date-picker.test.ts packages/ui/src/locale/__tests__/messages.test.ts`（TDD 红） | 失败：缺 `../date-picker.vue` + locale 断言失败 | 1 | `gate-logs/b01-tdd-red-component.log` |
| `pnpm lint` | 0 warnings / 0 errors（819 文件） | 0 | `gate-logs/b01-lint.log` |
| `pnpm format:check` | All matched files use the correct format（1000 文件） | 0 | `gate-logs/b01-format-check.log` |
| `pnpm typecheck` | `vue-tsc --noEmit -p tsconfig.json` 通过 | 0 | `gate-logs/b01-typecheck.log` |
| `pnpm test:unit` | 97 文件 / 1399 用例通过（55.08s） | 0 | `gate-logs/b01-test-unit.log` |
| `pnpm test:coverage` | 97 文件 / 1399 用例通过；All files 99.1% / 95.25% / 99.28% / 99.79%；`date` 100/100/100/100；`date-picker.vue` 97.5/91.15/98.05/99.04；公共工具 13/13（100%）PASS | 0 | `gate-logs/b01-coverage.log` |
| `pnpm build` | `build:ui` 36 组件 + `build:ai` 6 组件通过 | 0 | `gate-logs/b01-build.log` |
| `pnpm test:package` | 11 文件 / 93 用例通过（61.67s；公开示例 112 个独立构建 + 严格类型检查通过） | 0 | `gate-logs/b01-test-package.log` |
| `pnpm test:treeshake` | 6 文件 / 37 用例通过（111.73s） | 0 | `gate-logs/b01-test-treeshake.log` |
| `pnpm test:consumer` | 串行 4 段共 35 用例通过（types 9 + styles 14 + examples 4 + size-audit 8） | 0 | `gate-logs/b01-test-consumer.log` |
| `pnpm docs:build` | VitePress 构建成功（3.66s） | 0 | `gate-logs/b01-docs-build.log` |
| `pnpm --filter @fit-apps/docs check:api` | 36 组件，缺页 0，差异 0 条 | 0 | `gate-logs/b01-check-api.log` |
| `pnpm --filter @fit-apps/docs check:coverage` | 35 目录：covered 35 / pending 0 / missing 0 | 0 | `gate-logs/b01-check-coverage.log` |
| `FIT_TEST_PORT=5401 FIT_GALLERY_TEST_PORT=5411 pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --project=chromium-desktop-1440 --project=chromium-mobile-390 tests/e2e/components/b01.spec.ts` | 16 passed（8 用例 × 2 视口，26.3s） | 0 | `gate-logs/b01-e2e-chromium.log` |
| `FIT_TEST_PORT=5401 FIT_GALLERY_TEST_PORT=5411 pnpm test:visual` | 98 passed（1.3m；含 B01 4 个新基准与 2 个 playground 主题基准） | 0 | `gate-logs/b01-test-visual.log` |
| `FIT_TEST_PORT=5401 FIT_GALLERY_TEST_PORT=5411 pnpm test:a11y` | 311 passed（3.3m；含 B01 11 用例） | 0 | `gate-logs/b01-test-a11y.log` |
| `git diff --check` | 无空白错误 | 0 | — |

补充说明：

- 新增测试无 `.skip` / `.todo` / `.only`；各测试日志无 skipped。
- `pnpm test:package` 与 `pnpm test:treeshake` 未并行；`test:consumer` 串行执行。
- 未运行 `pnpm test:perf`（不在 B01 任务卡门禁清单内，且未修改性能基线）；体积证据见 §8。
- 全量 e2e（12 项目）未运行；按任务卡要求执行定向 Chromium（desktop-1440 + mobile-390）。

## 七、浏览器验证

- **环境**：Playwright 1.66.1，Chromium headless shell（本机已安装 chromium-1260）；端口 5401（playground）/ 5411（gallery），运行后已停止并确认无监听。
- **e2e（16/16 通过）**：
  - 点击打开/选择/回显：`aria-expanded`、`role="dialog"`、`aria-label="选择日期"`、42 格、`td[aria-selected="true"]`、选择后关闭并回显；空值占位与 Escape 关闭。
  - 键盘：ArrowDown 打开并聚焦活动日期；ArrowRight/Left/Down 跨月；PageUp/PageDown/Shift+PageUp/Shift+PageDown；Home/End 周首尾；Enter 选中并还原焦点；Escape 关闭并还原焦点。
  - 清空/快捷选择/v-model:open：悬停显示清空按钮、清空为 null、快捷项 3 个、点击「今天」选中并关闭、受控 open 状态「开/关」。
  - 禁用日期与 min/max：2026-12-25 `aria-disabled="true"` 点击不生效；2026-11-30 / 2027-01-01 越界禁用；可选日期正常选中。
  - 状态与表单：sm/md/lg、disabled/readonly/error、必填校验错误「请选择日期」、选择后错误清除、禁用表单传导。
  - 暗色主题：浮层 `data-fit-theme="dark"` 且背景色与亮色不同。
  - 视口与触控：浮层不超出视口；日期格 ≥ 24px、导航按钮 ≥ 24px（实际 32px / 28px）。
  - 外部点击关闭与 Tab 圈定：点击 (5,5) 关闭；Tab 从末元素回首个、Shift+Tab 从首个回末元素。
- **视觉（98/98 通过）**：
  - 新增基准：`tests/visual/__snapshots__/visual-chromium/b01-light.png`、`b01-dark.png`、`b01-panel-light.png`、`b01-panel-dark.png`（已查看确认明暗配色、选中日期、禁用日期与浮层布局正确）。
  - 更新基准：`playground-light.png` / `playground-dark.png`（首页新增 `core/date-picker/{basic,features,states}` 链接，高度 3745 → 3841；`b01-visual-theme-baseline-update.log` 记录再生成，明暗差异像素 5,531,040）。
- **无障碍（311/311 通过）**：B01 11 用例（basic/features/states × 明暗、日历展开态 × 明暗、快捷选择展开态 × 明暗、表单错误态）axe 零 serious/critical；全量 a11y 311 用例通过。
- **截图**：视觉基准 PNG 即浏览器截图证据，位于 `tests/visual/__snapshots__/visual-chromium/`；e2e 失败 trace 已清理，不提交 `test-results/`。

## 八、性能与体积

- **构建产物**（`pnpm build` 后 `packages/ui/dist/`）：
  - `date-picker-BIwWGxEE.js`：28,399 B raw / 8,105 B gzip（含组件逻辑与内联日期工具）。
  - `date-picker/style.css`：11,424 B raw / 2,227 B gzip。
  - `date-picker/index.js`：108 B raw / 117 B gzip（仅导出与样式导入）。
  - `dist/style-deps.json`：`date-picker` 的 `direct: []`（无组件样式依赖），`styles: ['date-picker']`。
- **Tree Shaking**：`test:treeshake` 6 文件 / 37 用例通过；`test:consumer` 的 `size-audit` 8 用例通过（未修改体积基线）。
- **性能基线**：未修改 `tests/perf/baseline.json`；`pnpm test:perf` 不在 B01 门禁清单内，未执行。
- **构建幂等**：`pnpm build` 后生成产物与提交内容一致，无额外 diff。

## 九、两轮评审发现与修复

### 第一轮：需求符合性

1. **发现**：首轮 e2e 日期格点击超时，报 `element is outside of the viewport`；截图显示面板仅露出上一月按钮。根因是 `.fit-date-picker__calendar` 自动宽度 flex 子项内 `table { width: 100% }` 形成百分比循环，表格宽度被撑到 1,000,000px。
   **修复**：日历容器显式 `width: calc(var(--_fit-date-picker-day-size) * 7)`（224px）；快捷区 `min-width: 80px`，带快捷项面板总宽 355px ≤ 360px 上限；复测面板 250×282、网格 224×220，e2e 16/16 通过。
2. **发现**：Tab 焦点圈定未按 roving tabindex 循环（共享 `useFocusTrap` 把 `tabindex="-1"` 日期格当末元素），Tab 从真实末元素逃出浮层。
   **修复**：在 `date-picker.vue` 的 `onPanelKeydown` 中按真实 Tab 顺序补齐首尾循环（不修改任务范围外的共享 `dialog/use-overlay.ts`）；e2e「外部点击关闭与 Tab 焦点圈定」通过。
3. **发现**：`aria-disabled` 日期格被 Playwright 判定不可点击，测试无法验证“点击禁用日期不选中”；清空按钮 `getByRole('button', { name: '清空' })` 与触发器 `aria-label="可清空"` 子串冲突。
   **修复**：禁用日期测试改用 `click({ force: true })` 验证点击不生效；清空按钮选择器加 `exact: true`。组件行为本身正确（`aria-disabled` 保留可聚焦查看）。
4. **发现**：文档 Props/无障碍描述与实现不一致（`label` 仅写 aria-label、日期按钮写完整 `YYYY-MM-DD`、Tab 圈定未说明 roving tabindex 补充）。
   **修复**：同步更新 `apps/docs/components/date-picker.md` 与 `types.ts` JSDoc；`check:api` 36 组件 0 差异。
5. **发现**：`basic.vue` 未声明 props，文档 `DemoPanel` 的 size/disabled/readonly/clearable/status 控件实际不生效。
   **修复**：`basic.vue` 增加对应 props 并绑定主演示实例（默认值与控件一致），重新 `pnpm build:ui` 更新 `examples.json`；`test:package` 示例构建与严格类型检查通过。
6. **发现**：`placement` prop 缺少单测覆盖。
   **修复**：新增 `placement` 单测（mock 锚点/浮层尺寸，断言 inline 相对坐标 `top: -284px` / `left: -50px` 与 `data-placement="top-end"`）；单测 56 例通过。

### 第二轮：工程质量

1. **发现**：axe `label-content-name-mismatch(serious)`：触发器 `aria-label="基础日期"` 未包含可见文本「2026-12-28」；日期按钮 `aria-label="2026-12-01"` 的 token 与可见文本「1」不一致（`01` ≠ `1`）。
   **修复**：触发器 `aria-label` 改为 `label + 当前显示值`；日期按钮改用本地化完整日期（新增 locale `dayLabel`，zh-CN「2026年12月1日」/ en-US `12/1/2026`）；更新 locale 单测与组件断言；a11y 11/11 通过。
2. **发现**：动态展开态 a11y 在淡入动画中间帧采样，选中日期对比度 4.13:1 被 axe 判 serious（最终配色 #0f766e/#ffffff 为 5.47:1）。
   **修复**：动态交互态 a11y 用例在打开前调用 `disableAnimations(page)`（与既有画廊 a11y 一致）；a11y 11/11 通过。
3. **发现**：`tests/treeshake/style-consumption.test.ts` 硬编码 UI 组件组 35，新增组件后失败。
   **修复**：按新组件更新为 36（标题 41 → 42 组）；`test:treeshake` 6 文件 / 37 用例通过。
4. **发现**：全量 visual 中 `playground-light/dark.png` 因首页新增 3 个 date-picker 示例链接而高度变化（3745 → 3841，差异 178,046 像素）。
   **修复**：确认实际截图仅新增 3 条示例链接后，以 `--update-snapshots` 更新两个 playground 主题基准并记录日志；全量 visual 98/98 通过；未触碰其他既有基准。
5. **发现**：文档 CSS Variables 表缺少 `--fit-font-family`、`--fit-opacity-disabled`、行高令牌。
   **修复**：补齐 CSS Variables 表；`docs:build` 与 `check:api` 通过。
6. **复核**：最终复跑 `pnpm lint`、`pnpm format:check`、`pnpm typecheck`、`pnpm test:unit`（97/1399）、`pnpm test:coverage`（97/1399，公共工具 100%）、`pnpm build`、`pnpm test:package`（11/93）、`pnpm test:treeshake`（6/37）、`pnpm test:consumer`（35）、`pnpm docs:build`、`check:api`（36 组件 0 差异）、`check:coverage`（35/35）、定向 Chromium e2e（16/16）、`pnpm test:visual`（98/98）、`pnpm test:a11y`（311/311），全部退出码 0。

## 十、遗留风险

1. **Form readonly 传导**：Form/FormItem 上下文当前没有 `readonly` 字段（既有 Form 仅支持 `disabled`），因此 `readonly` 仅作为 `FitDatePicker` 组件级 prop 生效；`disabled` 已从 Form/FormItem 传导并有单测/e2e 覆盖。若后续要求 Form 级只读，需要扩展 Form 上下文（超出 B01 范围）。
2. **全量 e2e 未执行**：按任务卡要求仅执行定向 Chromium（desktop-1440 + mobile-390）；Firefox/WebKit 与 tablet/laptop 视口未跑，Lead 集成阶段可在 `pnpm verify` 中覆盖。
3. **性能基线未跑**：`pnpm test:perf` 不在 B01 门禁清单内，未修改 `tests/perf/baseline.json`；如需性能回归证据由 Lead 在集成环境执行。
4. **覆盖率未覆盖分支**：`date-picker.vue` 436-438 行（浮层无任何可聚焦元素时的 Tab 兜底分支）未命中；整体覆盖率 97.5/91.15/98.05/99.04，远高于阈值，未降低覆盖率或扩大排除范围。
5. **playground 主题基准更新**：`playground-light/dark.png` 因首页示例链接增加而更新；若其他并行任务也新增示例，集成时可能再次需要合并更新该基准（属预期变化，非组件视觉回归）。
6. **视觉基准平台**：4 个 B01 基准在 Windows Chromium 生成；仓库既有基准同为跨平台无后缀命名，若 CI 字体渲染差异导致像素比超阈值，需在 CI 环境复核（`maxDiffPixelRatio=0.002`）。
7. **未推送/未合并**：所有提交仅在本地分支 `fit2/b01-date-picker`，未 push、未合并、未发布、未打 tag；由 Captain 集成。

## 十一、提交记录

| SHA | 提交 |
| --- | --- |
| `64fbec8` | `feat(date-picker): 新增 FitDatePicker 日期选择器与共享日期工具`（日期工具、组件、locale、示例、文档、生成产物、单测、e2e/visual/a11y、视觉基准、断言同步、门禁日志） |
| 本报告提交（分支 tip） | `docs(report): 添加 B01 交付报告` |

## 十二、状态

`READY_FOR_REVIEW`

- 已完成：共享日期工具、`FitDatePicker` 组件、locale 文案、示例、文档、生成产物、单测、e2e/visual/a11y、两轮评审与修复、全部门禁通过。
- 待 Captain 决策/执行：审阅报告与 diff；合并 `fit2/b01-date-picker` 到集成分支（本任务未合并、未推送、未发布、未打 tag）。
