# B02 交付报告 — FitDateRangePicker 日期区间选择器

## 一、任务信息

| 项目     | 内容                                                                                     |
| -------- | ---------------------------------------------------------------------------------------- |
| 任务编号 | B02（FitUI 2.0 Beta.1，基础组件能力补齐）                                                |
| 分支     | `fit2/b02-date-range-picker`                                                             |
| worktree | `F:/CodeSpace/FitUI/.worktrees/b02`                                                      |
| 基准 SHA | `0db3a4f680dba8ed28e2ae8ccb835ae472b6d80a`（`fit2/b00-integration` 验收 tip，含 B01 合并） |
| 代码提交 | `793b54d5d67e02523e80faa1d14055bfbd98ea31`（`feat(date-range-picker): 新增 FitDateRangePicker 日期区间选择器与区间工具`） |
| 报告提交 | 本文件所在提交（分支 tip；最终 SHA 见 `git log` 与 Captain 最终回复）                    |
| 依据     | `AGENTS.md`、`CREW.md`、ADR-009 §3/§5、`docs/superpowers/tasks/B02.md`、升级方案 §5.1/5.2/5.4 |
| 状态     | `READY_FOR_REVIEW`                                                                       |

## 二、问题复现（TDD 红证据）

B02 目标：新增 `FitDateRangePicker` 日期区间选择器（双面板联动、快捷范围、禁用日期与边界、清空、键盘日历模式、Form 集成、明暗主题与 reduced-motion），并复用/扩展 B01 建立的 `packages/ui/src/date/` 纯函数与 locale 体系，不绑定第三方日期库。实现前先写失败测试并执行：

| 命令 | 结果 | 退出码 | 日志 |
| --- | --- | ---: | --- |
| `pnpm exec vitest run packages/ui/src/date/__tests__/date.test.ts` | 测试套件失败：`isValidDateRange is not a function` / `normalizeDateRange is not a function`（3 failed / 17 passed；区间校验与归一化尚未实现） | 1 | `gate-logs/b02-tdd-red-date.log` |
| `pnpm exec vitest run packages/ui/src/date-range-picker/__tests__/date-range-picker.test.ts packages/ui/src/locale/__tests__/messages.test.ts` | 组件测试失败：`Failed to resolve import "../date-range-picker.vue"`；locale 断言失败：`Cannot read properties of undefined (reading 'monthLabel')`（`dateRangePicker` 文案未定义；2 failed / 4 passed） | 1 | `gate-logs/b02-tdd-red-component.log` |

实现后浏览器验收阶段还复现并修复了以下真实缺陷（保留日志）：

- 首轮视觉基准：初版 `dayClass` 把 `is-selected` 赋给区间内全部日期，CSS 中 `.is-selected` 为主色实心背景，导致整个区间被实心填充而非“端点实心 + 区间浅色”；修复后重新生成 `b02-panel-{light,dark}.png` 并查看确认。
- 跨月补齐格点击：点击左面板上月补齐格（如 2026-11-30）后 `activeDate` 落在不可见月份，原 `tabindex` 条件 `cell.date === activeDate && cell.inMonth` 导致双面板无任何 `tabindex="0"` 日期格；新增 `activeInVisibleMonth` 后补齐格可承载唯一 `tabindex="0"`。
- 首轮定向 e2e：禁用日期用例用 `:not(.is-outside)` 定位 2026-11-30（该日期仅作为左面板上月补齐格出现），选择器未命中；修正为补齐格定位后 16/16 通过。
- 首轮全量 visual：`playground-light.png` / `playground-dark.png` 因首页新增 3 个 date-range-picker 示例链接，页面高度 3841px → 3937px（+96px = 3 × 32px），差异 43,812 像素（ratio 0.01，亮色）/ 178,691 像素（ratio 0.04，暗色）。

## 三、根因

1. **缺少日期区间组件与区间工具**：B01 仅提供单日期 `FitDatePicker` 与单日期工具；区间需要独立的双面板视图状态（左月 + 右月联动、跨月/跨年边界、活动日期自动保持可见）、两阶段选择状态机（草稿开始 → 提交结束）、区间高亮/预览与 `FitDateRangeValue = [string, string] | null` 归一化。`packages/ui/src/date/` 缺少区间合法性校验与归一化纯函数，非法受控值（结束早于开始、非法日期、结构错误）无法统一拒绝。
2. **双面板 roving tabindex 唯一性**：相邻两月网格存在跨月补齐格重复日期（如左面板 2026-12 网格含 2027-01-01..10，右面板 2027-01 网格也含这些日期）。若按 `cell.date === activeDate` 赋 `tabindex="0"` 会出现两个 tab 停靠点；限定 `inMonth` 后，点击上月补齐格又会出现无 `tabindex="0"` 的情况。最终以 `activeInVisibleMonth` 判定：活动日期在可见双月内时仅 in-month 格承载 `0`，否则由补齐格承载 `0`。
3. **区间高亮语义混淆**：`is-selected` 同时用于“区间内”与“端点”导致 CSS 实心填充整段区间；拆分为 `is-selected`（仅起止端点）+ `is-in-range`（严格区间内）+ `is-preview`（草稿悬停预览），`aria-selected` 仍覆盖整个闭区间。
4. **locale 缺少区间文案**：`FitLocaleMessages` 仅有 `datePicker`，需要新增 `FitDateRangePickerLocaleMessages`（含 `separator` 与区间占位/对话框文案）并同步 zh-CN / en-US、类型导出与单测。
5. **既有生成产物断言同步**：新增组件使 UI 组件组 36 → 37、full 注册 54 → 55、公开示例 112 → 115；同步 `vapor-plugin.test.ts`、`consumer/styles.test.ts`、`package/style-deps.test.ts`、`treeshake/style-consumption.test.ts` 计数断言（仅按新组件更新，未削弱既有断言）。
6. **playground 主题基准变化**：首页索引由生成产物 `examples.json` 驱动，新增 3 个 date-range-picker 示例链接使页面变长；以实际 diff 为依据更新 `playground-light.png` / `playground-dark.png` 两个基准（其余既有基准零改动）。

## 四、修改范围

| 文件 | 变更 |
| --- | --- |
| `packages/ui/src/date/index.ts`（修改） | 新增区间纯函数 `isValidDateRange(value: unknown): value is [string, string]`（长度 2、起止合法 YYYY-MM-DD、开始不晚于结束）与 `normalizeDateRange(value: unknown): [string, string] \| null`（合法返回新数组副本，非法返回 null）；既有函数语义与签名零改动。 |
| `packages/ui/src/date/__tests__/date.test.ts`（修改，+3 例） | 区间校验/归一化单测：同日、跨月、跨年、闰年、月末、结束早于开始、非法日期、非法结构、非字符串、返回副本。 |
| `packages/ui/src/date-range-picker/date-range-picker.vue`（新增） | Vapor SFC 组件：`defineModel` 双模型（`modelValue`/`open`）；props placeholder/disabled/readonly/clearable/size/status/disabledDate/min/max/presets/placement/teleport/name/id/label/required/describedBy/validateEvent；emits change/clear/focus/blur；expose focus/blur/clear/open/close；左右双面板（左面板上一月 + 右面板下一月联动、跨年/跨月边界、`activeInVisibleMonth` roving tabindex）；两阶段选择（第二次早于开始则重置开始；同日合法；非法受控值拒绝）；悬停预览；快捷范围（倒序/非法/禁用端点/越界端点不可用）；禁用日期与 min/max；FormItem 上下文继承与 change/blur 校验；overlay 复用 `nextOverlayId`/`useEscapeStack`/`useFocusTrap`/`useOutsideClose`/`useFloating`/`teleportProps`；完整键盘日历模式；本地化 `aria-label`。 |
| `packages/ui/src/date-range-picker/types.ts`（新增） | `FitDateRangeValue = [string, string] \| null`、`FitDateRangePreset`、`FitDateRangePickerProps`（中文 JSDoc）。 |
| `packages/ui/src/date-range-picker/component.meta.ts`（新增） | `name: 'FitDateRangePicker'`、`dir: 'date-range-picker'`、`category: 'form'`、`docs: 'components/date-range-picker'`、`exports: ['FitDateRangePicker']`、`examples: ['basic','features','states']`、`status: 'stable'`。 |
| `packages/ui/src/date-range-picker/index.ts`（新增） | 子路径入口：导入 `./style/index.css`，导出组件与类型。 |
| `packages/ui/src/date-range-picker/style/index.css`（新增） | 仅引用 Design Tokens；sm/md/lg、error/success/warning、disabled/readonly、双面板浮层、区间高亮（`color-mix` 派生自主色令牌）、快捷范围、清空按钮、焦点环、窄屏（≤640px）双面板纵向堆叠与快捷范围换行、`prefers-reduced-motion` 降级；无硬编码色值/阴影/动效。 |
| `packages/ui/src/date-range-picker/examples/{basic,features,states}.vue`（新增） | basic（基础区间 + DemoPanel props）；features（禁用日期/min/max、快捷范围最近 7 天/最近 30 天/本月、清空、v-model:open）；states（尺寸/状态/表单校验/禁用表单）。 |
| `packages/ui/src/date-range-picker/__tests__/`（新增） | `date-range-picker.test.ts` 66 例 + `date-range-picker-expose-host.vue` + `date-range-picker-form-host.vue`：props/events/expose/v-model/v-model:open、双面板、键盘、禁用日期、快捷范围、Form 校验、locale、样式纪律。 |
| `packages/ui/src/locale/messages.ts`、`locale/index.ts`、`config-provider/types.ts`、`locale/__tests__/messages.test.ts` | 新增 `FitDateRangePickerLocaleMessages`（placeholder/clear/prevMonth/nextMonth/dialogLabel/separator/monthLabel/dayLabel/weekdays）与 zh-CN/en-US 文案；导出类型；补 locale 断言。 |
| `packages/ui/src/{full,index,style}.ts`、`packages/ui/package.json`、`packages/ui/src/generated/*` | `pnpm build:ui` 生成产物：子路径 exports、全量注册、根入口导出、样式入口、manifest/docs-nav/examples/whitelist。 |
| `apps/docs/components/date-range-picker.md`（新增） | Props/Events/Slots/Exposes 表、DemoFrame basic/features/states、DemoPanel、CSS Variables、无障碍、Vapor 说明、源码链接；`check:api` 0 差异。 |
| `tests/e2e/components/b02.spec.ts`（新增，8 用例） | 打开/双面板/选择/回显、键盘导航与焦点还原、清空/快捷范围/v-model:open、禁用日期与 min/max 及区间内禁用策略、状态与表单校验、暗色主题、视口与双面板布局（移动端堆叠）/触控尺寸、外部点击与 Tab 圈定；Chromium desktop-1440 + mobile-390。 |
| `tests/visual/components/b02.spec.ts`（新增，4 基准） | `b02-light.png` / `b02-dark.png`（states 示例明暗）+ `b02-panel-light.png` / `b02-panel-dark.png`（双面板浮层明暗）。 |
| `tests/accessibility/components/b02.spec.ts`（新增，13 用例） | 3 示例 × 明暗 + 双面板展开态 × 明暗 + 快捷范围展开态 × 明暗 + 草稿选择态 × 明暗 + 表单错误态；axe 零 serious/critical。 |
| `tests/visual/__snapshots__/visual-chromium/playground-{light,dark}.png` | 因首页新增 3 个 date-range-picker 示例链接更新（证据见 §2/§7）。 |
| `tests/{consumer/styles,package/style-deps,treeshake/style-consumption,unit/vite-plugin/vapor-plugin}.test.ts` | 同步组件组 36 → 37、full 54 → 55、no-deps 列表加 date-range-picker 等生成产物断言。 |
| `gate-logs/b02-*.log`（新增，强制跟踪） | TDD 红证据、各门禁与浏览器验收日志。 |
| `docs/superpowers/reports/B02-report.md`（新增） | 本报告。 |

未修改：`pnpm-lock.yaml`、`pnpm-workspace.yaml`、根配置、公共 tsconfig、`AGENTS.md`、任务卡、`packages/theme/src/state-matrix.ts`、`tests/fixtures/component-gallery/src/app.vue`、其他任务 worktree。

## 五、API 影响

- **新增公开组件**：`FitDateRangePicker`（子路径 `@geniusmanyxh/fit-ui/date-range-picker` 与根入口导出），`FitDateRangeValue`、`FitDateRangePreset`、`FitDateRangePickerProps` 类型导出。
- **新增公开 locale 类型**：`FitDateRangePickerLocaleMessages`（含 `separator`），zh-CN/en-US 内置文案；`FitLocaleMessages` 增加 `dateRangePicker` 字段（类型层面新增，既有字段不变）。
- **共享日期工具扩展**：`packages/ui/src/date/index.ts` 新增 `isValidDateRange` / `normalizeDateRange`（内部共享模块，未新增包级子路径导出）；既有函数语义、签名与测试零改动，向后兼容。
- **生成产物**：`packages/ui/package.json` 新增 `./date-range-picker` 与 `./date-range-picker/style.css` 导出；`full.ts` 注册 `FitDateRangePicker`；`style.ts` 引入样式；`generated/*` 增加元数据/示例/导航/白名单。
- **无破坏性变更**：既有组件 API、样式、主题令牌与测试断言未削弱；仅按新组件更新计数断言。
- **区间语义约定**：
  - 受控 `modelValue` 为 `[start, end]` 本地日期字符串或 `null`；倒序、非法日期、非法结构一律归一化为 `null`（拒绝非法输入，触发器回退占位、无选中格），选择/快捷范围只发出合法有序区间。
  - 选择：先点开始、再点结束；第二次点击早于开始日期时重置开始日期（不产生倒序区间）；同日 `[date, date]` 合法；点击已选相同区间不重复发 `change`，仅关闭。
  - 快捷范围：`presets` 中倒序、非法日期、端点被 `disabledDate`/`min`/`max` 禁用或越界的项标记 `aria-disabled="true"` 且点击不生效。
  - **区间内禁用日期策略**：`disabledDate` 与 `min`/`max` 仅限制区间端点，区间可以跨越禁用日期（例如禁用周末仍可选择跨周末的连续区间）；区间内禁用日期仍显示 `is-in-range` + `is-disabled`（删除线、`aria-disabled="true"`），不可作为端点。
  - `name` 渲染 hidden input，值为 `start,end`；空值为空串。
- **Form 集成说明**：Form/FormItem 上下文当前仅提供 `disabled`/`size`/`status`/`describedBy`，无 `readonly` 上下文字段；`readonly` 为组件级 prop（可聚焦查看、不可打开/修改），`disabled` 可从 Form/FormItem 传导。
- **无新依赖**：锁文件与 workspace catalog 零 diff，未绑定第三方日期库。

## 六、测试命令、结果与退出码

全部在 `F:/CodeSpace/FitUI/.worktrees/b02` 内执行；`test:package`、`test:treeshake`、`test:consumer` 串行执行；浏览器端口使用任务卡 `FIT_TEST_PORT=5402` / `FIT_GALLERY_TEST_PORT=5412`，结束后确认无监听。日志位于 `gate-logs/b02-*.log`（已随代码提交归档）。

| 命令 | 结果 | 退出码 | 日志 |
| --- | --- | ---: | --- |
| `pnpm exec vitest run packages/ui/src/date/__tests__/date.test.ts`（TDD 红） | 失败：`isValidDateRange` / `normalizeDateRange` 未实现（3 failed / 17 passed） | 1 | `gate-logs/b02-tdd-red-date.log` |
| `pnpm exec vitest run packages/ui/src/date-range-picker/__tests__/date-range-picker.test.ts packages/ui/src/locale/__tests__/messages.test.ts`（TDD 红） | 失败：缺 `../date-range-picker.vue` + locale `dateRangePicker` 未定义（2 failed / 4 passed） | 1 | `gate-logs/b02-tdd-red-component.log` |
| `pnpm lint` | 0 warnings / 0 errors（832 文件） | 0 | `gate-logs/b02-lint.log` |
| `pnpm format:check` | All matched files use the correct format（1015 文件） | 0 | `gate-logs/b02-format-check.log` |
| `pnpm typecheck` | `vue-tsc --noEmit -p tsconfig.json` 通过 | 0 | `gate-logs/b02-typecheck.log` |
| `pnpm test:unit` | 98 文件 / 1468 用例通过（50.57s） | 0 | `gate-logs/b02-test-unit.log` |
| `pnpm test:coverage` | 98 文件 / 1468 用例通过；All files 98.94% / 94.8% / 99.07% / 99.75%；`date` 100/100/100/100；`date-range-picker.vue` 97.17/90.27/96.47/99.29；公共工具 13/13（100%）PASS | 0 | `gate-logs/b02-coverage.log` |
| `pnpm build` | `build:ui` 37 组件 + `build:ai` 6 组件通过 | 0 | `gate-logs/b02-build.log` |
| `pnpm build:ui` | 生成 37 个组件入口并构建完成 | 0 | `gate-logs/b02-build-ui.log` |
| `pnpm test:package` | 11 文件 / 93 用例通过（63.09s；公开示例 115 个独立构建 + 严格类型检查通过） | 0 | `gate-logs/b02-test-package.log` |
| `pnpm test:treeshake` | 6 文件 / 37 用例通过（96.94s） | 0 | `gate-logs/b02-test-treeshake.log` |
| `pnpm test:consumer` | 串行 4 段共 35 用例通过（types 9 + styles 14 + examples 4 + size-audit 8） | 0 | `gate-logs/b02-test-consumer.log` |
| `pnpm docs:build` | VitePress 构建成功（3.84s） | 0 | `gate-logs/b02-docs-build.log` |
| `pnpm --filter @fit-apps/docs check:api` | 37 组件，缺页 0，差异 0 条 | 0 | `gate-logs/b02-check-api.log` |
| `pnpm --filter @fit-apps/docs check:coverage` | 35 目录：covered 35 / pending 0 / missing 0 | 0 | `gate-logs/b02-check-coverage.log` |
| `FIT_TEST_PORT=5402 FIT_GALLERY_TEST_PORT=5412 pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --project=chromium-desktop-1440 --project=chromium-mobile-390 tests/e2e/components/b02.spec.ts` | 16 passed（8 用例 × 2 视口，19.4s） | 0 | `gate-logs/b02-e2e-chromium.log` |
| `FIT_TEST_PORT=5402 FIT_GALLERY_TEST_PORT=5412 pnpm test:visual` | 102 passed（1.2m；含 B02 4 个新基准与 2 个 playground 主题基准） | 0 | `gate-logs/b02-test-visual.log` |
| `FIT_TEST_PORT=5402 FIT_GALLERY_TEST_PORT=5412 pnpm test:a11y` | 324 passed（3.2m；含 B02 13 用例） | 0 | `gate-logs/b02-test-a11y.log` |
| `git diff --check` | 无空白错误 | 0 | — |

补充说明：

- 新增测试无 `.skip` / `.todo` / `.only`；各测试日志无 skipped。
- `pnpm test:package` 与 `pnpm test:treeshake` 未并行；`test:consumer` 串行执行。
- 未运行 `pnpm test:perf`（不在 B02 任务卡门禁清单内，且未修改性能基线）；体积证据见 §8。
- 全量 e2e（12 项目）未运行；按任务卡要求执行定向 Chromium（desktop-1440 + mobile-390）。

## 七、浏览器验证

- **环境**：Playwright 1.66.1，Chromium headless shell（本机已安装 chromium-1260）；端口 5402（playground）/ 5412（gallery），运行后已停止并确认无监听。
- **e2e（16/16 通过）**：
  - 打开/双面板/选择/回显：`aria-expanded`、`role="dialog"`、`aria-label="选择日期范围"`、2 个 `role="grid"`、月份标题 `2026年12月` / `2027年1月`、84 个日期格、`td[aria-selected="true"]` 11 格、起止/区间类、选择后关闭并回显、空值占位与 Escape 关闭。
  - 键盘：ArrowDown 打开并聚焦活动日期；ArrowRight/Left/Down/Up 跨日/跨周；Home/End 周首尾；PageDown 跨月/跨面板；Shift+PageUp 跨年；PageUp 回退；Enter 两阶段选择并关闭；Escape 关闭并还原焦点。
  - 清空/快捷范围/v-model:open：悬停显示清空按钮、清空为 null；快捷项 3 个、点击「最近 7 天」选中并关闭；受控 open 状态「开/关」。
  - 禁用日期与 min/max：2026-12-25 `aria-disabled="true"` 点击不生效；2026-11-30 / 2027-01-01 越界禁用；选择 2026-12-10 ~ 2026-12-28 跨越禁用日期成功，重开后面板内 2026-12-25 同时 `is-in-range` + `is-disabled`。
  - 状态与表单：sm/md/lg、disabled/readonly/error、必填校验错误「请选择日期范围」、选择后错误清除、禁用表单传导。
  - 暗色主题：浮层 `data-fit-theme="dark"` 且背景色与亮色不同。
  - 视口与双面板布局：浮层不超出视口（x/y/宽/高）；桌面双面板左右排列、移动端（390px）上下堆叠；日期格 ≥ 24px、导航按钮 ≥ 24px（实际 32px / 28px）。
  - 外部点击关闭与 Tab 圈定：点击 (5,5) 关闭；Tab 从末元素回首个、Shift+Tab 从首个回末元素。
- **视觉（102/102 通过）**：
  - 新增基准：`tests/visual/__snapshots__/visual-chromium/b02-light.png`、`b02-dark.png`、`b02-panel-light.png`、`b02-panel-dark.png`（已查看确认明暗配色、端点实心 + 区间浅色高亮、双面板布局、状态与表单样式正确）。
  - 更新基准：`playground-light.png` / `playground-dark.png`（首页新增 `core/date-range-picker/{basic,features,states}` 3 个链接，高度 3841 → 3937；`b02-visual-theme-baseline-update.log` 记录再生成，明暗差异像素 5,669,280；diff 图确认仅新增 3 条链接及其下方整体位移）。
- **无障碍（324/324 通过）**：B02 13 用例（basic/features/states × 明暗、双面板展开态 × 明暗、快捷范围展开态 × 明暗、草稿选择态 × 明暗、表单错误态）axe 零 serious/critical；全量 a11y 324 用例通过。
- **截图**：视觉基准 PNG 即浏览器截图证据，位于 `tests/visual/__snapshots__/visual-chromium/`；e2e 失败 trace 已清理，不提交 `test-results/`。

## 八、性能与体积

- **构建产物**（`pnpm build` 后 `packages/ui/dist/`）：
  - `date-range-picker-DV8fXSW8.js`：30,480 B raw / 7,475 B gzip（含组件逻辑与内联日期工具）。
  - `date-range-picker/style.css`：13,452 B raw / 2,529 B gzip。
  - `date-range-picker/index.js`：119 B raw / 126 B gzip（仅导出与样式导入）。
  - `dist/style-deps.json`：`date-range-picker` 的 `direct: []`（无组件样式依赖），`styles: ['date-range-picker']`。
- **Tree Shaking**：`test:treeshake` 6 文件 / 37 用例通过；`test:consumer` 的 `size-audit` 8 用例通过（未修改体积基线）。
- **性能基线**：未修改 `tests/perf/baseline.json`；`pnpm test:perf` 不在 B02 门禁清单内，未执行。
- **构建幂等**：`pnpm build` 后生成产物与提交内容一致，无额外 diff。

## 九、两轮评审发现与修复

### 第一轮：需求符合性

1. **发现**：初版 `dayClass` 将 `is-selected` 赋给区间内全部日期，CSS 中 `.is-selected` 为主色实心背景，导致整个区间被实心填充，与“端点实心 + 区间浅色”的区间选择器视觉语义不符（查看首轮 `b02-panel-light.png` 发现）。
   **修复**：`is-selected` 仅用于起止端点（`cell.isStart || cell.isEnd`），区间内仅 `is-in-range`；`aria-selected` 仍覆盖整个闭区间；重新生成 `b02-panel-{light,dark}.png` 并查看确认。
2. **发现**：点击左面板上月补齐格（如 2026-11-30）后 `activeDate` 落在不可见月份，原 `tabindex` 条件 `cell.date === activeDate && cell.inMonth` 导致双面板无任何 `tabindex="0"` 日期格，键盘 Tab 停靠点丢失。
   **修复**：新增 `activeInVisibleMonth` 计算属性，活动日期在可见双月内时仅 in-month 格承载 `0`，否则由补齐格承载 `0`；补单测断言唯一 `tabindex="0"`。
3. **发现**：`clear()` 在 `value === null` 但存在草稿选择（已点开始日期）时直接返回，草稿高亮残留。
   **修复**：空值分支也重置 `draftStart`/`hoverDate`（不重复发事件）；补 expose 单测。
4. **发现**：受控值动态变为非法区间（如先合法后倒序）缺少单测覆盖。
   **修复**：新增单测：动态 `setProps` 倒序区间后触发器回退占位、打开无 `aria-selected` 格、重新选择发出合法值。
5. **发现**：快捷范围端点超出 `min`/`max` 的禁用行为缺少显式单测。
   **修复**：新增 presets + min/max 单测（本月可用、越界项 `aria-disabled="true"` 且点击不生效）。
6. **发现**：文档 Props/无障碍/区间策略需与实现一致。
   **修复**：`apps/docs/components/date-range-picker.md` 明确区间内禁用日期策略、非法受控值拒绝、`name` 值 `start,end`、双面板键盘与移动端堆叠；`check:api` 37 组件 0 差异。

### 第二轮：工程质量

1. **发现**：`activeInVisibleMonth` 在 `monthIndex` 声明之前引用（函数声明提升可运行，但可读性差）。
   **修复**：将 `monthIndex` 上移至 `activeInVisibleMonth` 之前。
2. **发现**：`presetItems` 回调内局部变量 `disabled` 遮蔽组件级 `disabled` computed，易误读。
   **修复**：重命名为 `presetDisabled`。
3. **发现**：鼠标从日期格移到面板内导航/快捷项时 `hoverDate` 未清除，预览高亮残留。
   **修复**：在两个 `role="grid"` 表格上增加 `@mouseleave="hoverDate = null"`；补悬停预览单测覆盖 grid mouseleave。
4. **发现**：首轮定向 e2e 禁用日期用例用 `:not(.is-outside)` 定位 2026-11-30（仅作为左面板上月补齐格出现）导致元素未找到。
   **修复**：改用补齐格定位；定向 e2e 16/16 通过。
5. **发现**：非法 `modelValue` 单测传入字符串触发 Vue prop 类型警告，污染测试日志。
   **修复**：该用例用 `vi.spyOn(console, 'warn')` 静默并恢复，保留非数组/非法结构健壮性断言。
6. **发现**：`tests/treeshake/style-consumption.test.ts`、`tests/consumer/styles.test.ts`、`tests/package/style-deps.test.ts`、`tests/unit/vite-plugin/vapor-plugin.test.ts` 硬编码组件组 36 / full 54，新增组件后失败。
   **修复**：按新组件更新为 37 / 55 并加入 no-deps 列表；`test:package` 93、`test:treeshake` 37、`test:consumer` 35 全部通过。
7. **发现**：全量 visual 中 `playground-light/dark.png` 因首页新增 3 个 date-range-picker 示例链接而高度变化（3841 → 3937，差异 43,812 / 178,691 像素）。
   **修复**：确认实际截图仅新增 3 条示例链接后，以 `--update-snapshots` 更新两个 playground 主题基准并记录日志；全量 visual 102/102 通过；未触碰其他既有基准。
8. **复核**：最终复跑 `pnpm lint`、`pnpm format:check`、`pnpm typecheck`、`pnpm test:unit`（98/1468）、`pnpm test:coverage`（98/1468，公共工具 100%）、`pnpm build`、`pnpm test:package`（11/93）、`pnpm test:treeshake`（6/37）、`pnpm test:consumer`（35）、`pnpm docs:build`、`check:api`（37 组件 0 差异）、`check:coverage`（35/35）、定向 Chromium e2e（16/16）、`pnpm test:visual`（102/102）、`pnpm test:a11y`（324/324），全部退出码 0。

## 十、遗留风险

1. **Form readonly 传导**：Form/FormItem 上下文当前没有 `readonly` 字段（既有 Form 仅支持 `disabled`），因此 `readonly` 仅作为 `FitDateRangePicker` 组件级 prop 生效；`disabled` 已从 Form/FormItem 传导并有单测/e2e 覆盖。若后续要求 Form 级只读，需要扩展 Form 上下文（超出 B02 范围）。
2. **“输入”语义说明**：组件沿用 B01 的按钮触发器 + 日历浮层交互，不提供可键入文本输入框；“输入”按受控 `modelValue` 输入处理——倒序、非法日期、非法结构一律归一化为 `null`（拒绝非法输入），选择/快捷范围均保证结束不早于开始。若后续需要可键入日期文本，需另行建卡。
3. **区间内禁用日期策略**：`disabledDate` 与 `min`/`max` 仅限制区间端点，区间可跨越禁用日期（已在类型 JSDoc、文档与报告中明确）；若业务要求“区间内不得包含禁用日期”，需新增 prop 或策略开关（超出当前契约）。
4. **全量 e2e 未执行**：按任务卡要求仅执行定向 Chromium（desktop-1440 + mobile-390）；Firefox/WebKit 与 tablet/laptop 视口未跑，Lead 集成阶段可在 `pnpm verify` 中覆盖。
5. **性能基线未跑**：`pnpm test:perf` 不在 B02 门禁清单内，未修改 `tests/perf/baseline.json`；如需性能回归证据由 Lead 在集成环境执行。
6. **覆盖率未覆盖分支**：`date-range-picker.vue` 582-584 行（浮层无任何可聚焦元素时的 Tab 兜底分支）未命中；整体覆盖率 97.17/90.27/96.47/99.29，远高于阈值，未降低覆盖率或扩大排除范围。
7. **playground 主题基准更新**：`playground-light/dark.png` 因首页示例链接增加而更新；若其他并行任务也新增示例，集成时可能再次需要合并更新该基准（属预期变化，非组件视觉回归）。
8. **视觉基准平台**：4 个 B02 基准在 Windows Chromium 生成；仓库既有基准同为跨平台无后缀命名，若 CI 字体渲染差异导致像素比超阈值，需在 CI 环境复核（`maxDiffPixelRatio=0.002`）。
9. **locale 文案重复**：`FitDateRangePickerLocaleMessages` 与 `FitDatePickerLocaleMessages` 字段有意独立（任务卡要求新增独立 locale 类型，便于后续独立演进）；当前 zh-CN/en-US 文案值一致。
10. **未推送/未合并**：所有提交仅在本地分支 `fit2/b02-date-range-picker`，未 push、未合并、未发布、未打 tag；由 Captain 集成。

## 十一、提交记录

| SHA | 提交 |
| --- | --- |
| `793b54d` | `feat(date-range-picker): 新增 FitDateRangePicker 日期区间选择器与区间工具`（区间工具、组件、locale、示例、文档、生成产物、单测、e2e/visual/a11y、视觉基准、断言同步、门禁日志） |
| 本报告提交（分支 tip） | `docs(report): 添加 B02 交付报告` |

## 十二、状态

`READY_FOR_REVIEW`

- 已完成：区间工具扩展、`FitDateRangePicker` 组件、locale 文案、示例、文档、生成产物、单测、e2e/visual/a11y、两轮评审与修复、全部门禁通过。
- 待 Captain 决策/执行：审阅报告与 diff；合并 `fit2/b02-date-range-picker` 到集成分支（本任务未合并、未推送、未发布、未打 tag）。
