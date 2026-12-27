# B03 交付报告 — FitTimePicker 时间选择器

## 一、任务信息

| 项目     | 内容                                                                                     |
| -------- | ---------------------------------------------------------------------------------------- |
| 任务编号 | B03（FitUI 2.0 Beta.1，基础组件能力补齐）                                                |
| 分支     | `fit2/b03-time-picker`                                                                   |
| worktree | `F:/CodeSpace/FitUI/.worktrees/b03`                                                      |
| 基准 SHA | `df1ac6d9dc1a5c56f8cfef0e077b4719673af1a1`（`fit2/b00-integration` 验收 tip，含 B01/B02 合并） |
| 代码提交 | `6316d2245f421d72ecd398eccb718b580c9334c3`（`feat(time-picker): 新增 FitTimePicker 时间选择器与共享时间工具`） |
| 报告提交 | 本文件所在提交（分支 tip；最终 SHA 见 `git log` 与 Captain 最终回复）                    |
| 依据     | `AGENTS.md`、`CREW.md`、ADR-009 §3/§5、`docs/superpowers/tasks/B03.md`、升级方案 §5.1/5.2/5.4 |
| 状态     | `READY_FOR_REVIEW`                                                                       |

## 二、问题复现（TDD 红证据）

B03 目标：新增 `FitTimePicker` 时间选择器（时分秒三列、步长、`min`/`max` 与 `disabledTime` 限制、清空、键盘操作、Form 校验、明暗主题与 reduced-motion），并新增 `packages/ui/src/time/` 本地时间纯函数与 locale 文案，不绑定第三方日期库。实现前先写失败测试并执行：

| 命令 | 结果 | 退出码 | 日志 |
| --- | --- | ---: | --- |
| `pnpm exec vitest run packages/ui/src/time/__tests__/time.test.ts` | 测试套件失败：`Failed to resolve import "../index"`（时间纯函数模块尚未实现；1 文件失败 / 无测试执行） | 1 | `gate-logs/b03-tdd-red-time.log` |
| `pnpm exec vitest run packages/ui/src/time-picker/__tests__/time-picker.test.ts packages/ui/src/locale/__tests__/messages.test.ts` | 组件测试失败：`Failed to resolve import "../time-picker.vue"`；locale 断言失败：`en.timePicker` 为 `undefined`（`timePicker` 文案未定义；2 failed / 4 passed） | 1 | `gate-logs/b03-tdd-red-component.log` |

实现后浏览器验收阶段还复现并修复了以下真实缺陷（保留日志）：

- 首轮视觉基准查看发现分钟列未定位到选中项（选中分钟 30 不在分钟列可视区域）；新增 `scrollActiveIntoView()` 在打开与值变化时滚动三列活动项可见，重新生成 `b03-panel-{light,dark}.png` 并查看确认 09 / 30 / 00 均可见。
- 首轮定向 e2e 键盘用例原假设 Enter 会合并三列活动值提交；明确交互语义为“Enter/Space 选中当前列活动项并与当前工作值的其他分量组合，保持浮层展开”，e2e 改为逐列提交并断言最终值，文档同步说明。
- 首轮定向 e2e 对 3 个 `role="listbox"` 使用 `toHaveAttribute` 触发严格模式多元素错误；改为逐个断言三列 `aria-label`。
- 首轮单测失焦校验用例在选中后直接对触发器派发 `blur`，但浮层保持展开且焦点仍在浮层内，按设计不触发 `blur`；改为将焦点移到外部输入框（真实失焦路径）后断言 FormItem 校验。
- 首轮单测键盘 `tabindex` 断言在按键后同步读取 DOM，未等待 `nextTick`；补充 `await nextTick()`。
- 首轮全量 visual：`playground-light.png` / `playground-dark.png` 因首页新增 3 个 time-picker 示例链接而变化（1440×3937 → 1440×4033，+96px = 3 × 32px；差异区域行 3212–3936、列 24–239；新图底部 96 行与旧图底部 96 行逐像素一致，即下方内容整体下移 96px；公共区域差异像素 27,006（亮）/ 27,042（暗），占新图面积 0.47%）。

## 三、根因

1. **缺少时间选择器与共享时间工具**：B01/B02 仅覆盖日期与日期区间；时间需要独立的本地时间纯函数（解析、格式化、比较、秒换算、步长归一化、列选项、步长对齐、范围判定、钳制、归一化）与三列选择组件。`packages/ui/src/time/` 为内部共享模块（与 `packages/ui/src/date/` 同层级），未新增包级子路径导出。
2. **本地时间值约定**：`FitTimeValue = string | null`，格式 `HH:mm:ss`；解析、格式化、比较、步长与范围运算全部基于时分秒分量或纯整数秒，`formatLocalTime` 使用本地 `getHours/getMinutes/getSeconds`，禁止 UTC 转换，避免时区导致时间偏移。
3. **步长设计**：`step` 为秒级步长，合法集合为 `1/2/3/4/5/6/10/12/15/20/30`（秒级步长，秒列按该步长递增）与 `60/120/180/300/600/900/1200/1800/3600`（分钟级步长，秒列固定 `00`，分钟列按 `step / 60` 递增）；非法值（非正整数、不在合法集合）回退为 `1`。`min`/`max` 按步长向内对齐到有效网格（`min` 向上、`max` 向下）。
4. **限制与非法输入策略**：`min`/`max` 为闭区间，非法边界值忽略，`min > max` 视为空区间全部禁用；`disabledTime` 按“当前其他分量 + 本项”组合并钳制到有效区间后的候选时间判定，与 `min`/`max` 叠加；受控 `modelValue` 须为合法 `HH:mm:ss`、位于步长网格且处于 `[min, max]` 闭区间内，否则按空值展示（拒绝非法输入并保持受控值一致），选择/清空只发出合法值。
5. **Vapor `defineModel` 同步读回旧值陷阱**：组件内部采用本地 `currentValue` 承载下一值 + `watch(value, flush: 'sync')` 同步，遵循仓库 `input-number` 模式，规避 Vapor `defineModel` 同步读回旧值导致连续选择丢值。
6. **三列 roving tabindex 与键盘 / Tab 圈定**：时/分/秒三列各为 `role="listbox"` + `role="option"`，每列仅活动项 `tabindex="0"`、其余 `-1`；共享 `useFocusTrap` 的 button 选择器会把 `tabindex="-1"` 选项误当末元素，因此在 `onPanelKeydown` 按真实 Tab 顺序补齐首尾循环（三列活动项首尾互跳），其余按键仍交给共享 trap。
7. **locale 缺少时间文案**：`FitLocaleMessages` 仅有 `datePicker` / `dateRangePicker`，需要新增 `FitTimePickerLocaleMessages`（placeholder/clear/dialogLabel/hourLabel/minuteLabel/secondLabel）并同步 zh-CN / en-US、类型导出与单测。
8. **既有生成产物断言同步**：新增组件使 UI 组件组 37 → 38、full 注册 55 → 56、样式组 43 → 44、公开示例 115 → 118；同步 `vapor-plugin.test.ts`、`consumer/styles.test.ts`、`package/style-deps.test.ts`、`treeshake/style-consumption.test.ts` 计数断言（仅按新组件更新，未削弱既有断言）。
9. **playground 主题基准变化**：首页索引由生成产物 `examples.json` 驱动，新增 3 个 time-picker 示例链接使页面变长 96px；以实际 diff 为依据更新 `playground-light.png` / `playground-dark.png` 两个基准（其余既有基准零改动）。

## 四、修改范围

| 文件 | 变更 |
| --- | --- |
| `packages/ui/src/time/index.ts`（新增，211 行） | 本地时间纯函数与类型：`FitTimeParts`、`FitTimeStepUnits`、`FitTimeOptions`、`FitTimeConstraints`；`parseTime`、`isValidTime`、`formatTime`、`formatLocalTime`、`compareTime`、`timeToSeconds`、`secondsToTime`、`normalizeTimeStep`、`getTimeStepUnits`、`getTimeOptions`、`isTimeOnStep`、`alignTimeToStep`、`isTimeInRange`、`clampTimeToRange`、`normalizeTimeValue`；合法步长集合 `1/2/3/4/5/6/10/12/15/20/30/60/120/180/300/600/900/1200/1800/3600`，非法回退 1；无 UTC 转换。 |
| `packages/ui/src/time/__tests__/time.test.ts`（新增，16 例） | 解析与格式化（严格 `HH:mm:ss`、时分秒范围、本地时间无 UTC 转换）、秒数换算、步长与列选项（合法/非法步长、秒级/分钟级选项、对齐）、范围/钳制/归一化（闭区间、`min > max`、非法值拒绝）。 |
| `packages/ui/src/time-picker/time-picker.vue`（新增，801 行） | Vapor SFC 组件：`defineModel` 双模型（`modelValue`/`open`）；props placeholder/disabled/readonly/clearable/size/status/step/min/max/disabledTime/placement/teleport/name/id/label/required/describedBy/validateEvent；emits change/clear/focus/blur；expose focus/blur/clear/open/close；三列 `role="listbox"`/`role="option"` + roving tabindex；点击选项即时提交并保持浮层展开；`scrollActiveIntoView()` 打开/值变化时滚动三列活动项可见；步长与 `min`/`max`/`disabledTime` 候选时间钳制判定；非法受控值拒绝为 `null`；完整键盘操作（ArrowUp/Down/Home/End/ArrowLeft/Right/Enter/Space/Escape/Tab）；overlay 复用 `nextOverlayId`/`useEscapeStack`/`useFocusTrap`/`useOutsideClose`/`useFloating`/`teleportProps`；FormItem 上下文继承与 change/blur 校验；本地化 `aria-label`。 |
| `packages/ui/src/time-picker/types.ts`（新增） | `FitTimeValue = string \| null`、`FitTimePickerProps`（中文 JSDoc）。 |
| `packages/ui/src/time-picker/component.meta.ts`（新增） | `name: 'FitTimePicker'`、`dir: 'time-picker'`、`category: 'form'`、`docs: 'components/time-picker'`、`exports: ['FitTimePicker']`、`examples: ['basic','features','states']`、`status: 'stable'`。 |
| `packages/ui/src/time-picker/index.ts`（新增） | 子路径入口：导入 `./style/index.css`，导出组件与类型。 |
| `packages/ui/src/time-picker/style/index.css`（新增，286 行） | 仅引用 Design Tokens；sm/md/lg、error/success/warning、disabled/readonly、三列浮层、选中/悬停/禁用选项、清空按钮、焦点环、窄屏布局、`prefers-reduced-motion` 降级；无硬编码色值/阴影/动效。 |
| `packages/ui/src/time-picker/examples/{basic,features,states}.vue`（新增） | basic（时分秒选择 + DemoPanel props）；features（步长、`min`/`max`、`disabledTime`、清空、`v-model:open`）；states（尺寸/状态/表单校验/禁用表单）。 |
| `packages/ui/src/time-picker/__tests__/`（新增） | `time-picker.test.ts` 57 例 + `time-picker-expose-host.vue` + `time-picker-form-host.vue`：基础渲染与受控值、`v-model:open` 与浮层行为、禁用/只读/尺寸/状态/清空、步长/`min`/`max`/`disabledTime`、键盘操作、表单集成与国际化、defineExpose 与样式纪律。 |
| `packages/ui/src/locale/messages.ts`、`locale/index.ts`、`config-provider/types.ts`、`locale/__tests__/messages.test.ts` | 新增 `FitTimePickerLocaleMessages`（placeholder/clear/dialogLabel/hourLabel/minuteLabel/secondLabel）与 zh-CN/en-US 文案；导出类型；补 locale 断言。 |
| `packages/ui/src/{full,index,style}.ts`、`packages/ui/package.json`、`packages/ui/src/generated/*` | `pnpm build:ui` 生成产物：子路径 exports、全量注册、根入口导出、样式入口、manifest/docs-nav/examples/whitelist。 |
| `apps/docs/components/time-picker.md`（新增，195 行） | Props/Events/Slots/Exposes 表、DemoFrame basic/features/states、DemoPanel、CSS Variables、无障碍、Vapor 说明、源码链接；`check:api` 0 差异。 |
| `tests/e2e/components/b03.spec.ts`（新增，7 用例） | 点击打开三列/选择/保持展开/回显、键盘导航与焦点还原、清空/步长/时间限制/`v-model:open`、状态类与表单校验、暗色主题浮层、视口/三列布局/触控尺寸、外部点击与 Tab 圈定；Chromium desktop-1440 + mobile-390。 |
| `tests/visual/components/b03.spec.ts`（新增，4 基准） | `b03-light.png` / `b03-dark.png`（states 示例明暗）+ `b03-panel-light.png` / `b03-panel-dark.png`（三列浮层明暗）。 |
| `tests/accessibility/components/b03.spec.ts`（新增，11 用例） | 3 示例 × 明暗 + 三列浮层展开态 × 明暗 + 步长浮层展开态 × 明暗 + 表单错误态；axe 零 serious/critical。 |
| `tests/visual/__snapshots__/visual-chromium/playground-{light,dark}.png` | 因首页新增 3 个 time-picker 示例链接更新（证据见 §2/§7）。 |
| `tests/{consumer/styles,package/style-deps,treeshake/style-consumption,unit/vite-plugin/vapor-plugin}.test.ts` | 同步组件组 37 → 38、full 55 → 56、样式组 43 → 44、no-deps 列表加 time-picker 等生成产物断言。 |
| `gate-logs/b03-*.log`（新增，强制跟踪） | TDD 红证据、各门禁与浏览器验收日志。 |
| `docs/superpowers/reports/B03-report.md`（新增） | 本报告。 |

未修改：`pnpm-lock.yaml`、`pnpm-workspace.yaml`、根配置、公共 tsconfig、`AGENTS.md`、任务卡、`packages/theme/src/state-matrix.ts`、`tests/fixtures/component-gallery/src/app.vue`、其他任务 worktree。

## 五、API 影响

- **新增公开组件**：`FitTimePicker`（子路径 `@geniusmanyxh/fit-ui/time-picker` 与根入口导出），`FitTimeValue`、`FitTimePickerProps` 类型导出。
- **新增公开 locale 类型**：`FitTimePickerLocaleMessages`（placeholder/clear/dialogLabel/hourLabel/minuteLabel/secondLabel），zh-CN/en-US 内置文案；`FitLocaleMessages` 增加 `timePicker` 字段（类型层面新增，既有字段不变）。
- **共享时间工具**：`packages/ui/src/time/index.ts` 为内部共享模块（未新增包级子路径导出）；既有 `date` 工具、组件 API、样式与测试零改动，向后兼容。
- **生成产物**：`packages/ui/package.json` 新增 `./time-picker` 与 `./time-picker/style.css` 导出；`full.ts` 注册 `FitTimePicker`；`style.ts` 引入样式；`generated/*` 增加元数据/示例/导航/白名单。
- **无破坏性变更**：既有组件 API、样式、主题令牌与测试断言未削弱；仅按新组件更新计数断言。
- **时间语义约定**：
  - 受控 `modelValue` 为合法 `HH:mm:ss` 本地时间字符串或 `null`；格式错误、越界、不在步长网格一律按空值展示（拒绝非法输入并保持受控值一致），选择/清空只发出合法值。
  - `step` 为秒级步长，默认 `1`；合法集合 `1/2/3/4/5/6/10/12/15/20/30`（秒列步进）与 `60/120/180/300/600/900/1200/1800/3600`（秒固定 `00`、分钟按 `step / 60` 步进）；非法值回退 `1`。
  - `min`/`max` 为闭区间，非法边界值忽略，`min > max` 视为空区间全部禁用；边界按步长向内对齐（`min` 向上、`max` 向下）。
  - `disabledTime(time)` 返回 `true` 表示不可选；按“当前其他分量 + 本项”组合并钳制到有效区间后的候选时间判定，与 `min`/`max` 叠加。
  - 点击列选项即时提交并保持浮层展开；Enter/Space 选中当前列活动项并保持展开；Escape、外部点击、点击触发器关闭；空值打开时活动项定位当前本地时间（按步长向下对齐、钳制 `min`/`max`、跳过 `disabledTime` 向前/向后搜索）。
  - `name` 渲染 hidden input，值为当前合法时间或空串。
- **Form 集成说明**：Form/FormItem 上下文当前仅提供 `disabled`/`size`/`status`/`describedBy`，无 `readonly` 上下文字段；`readonly` 为组件级 prop（可聚焦查看、不可打开/修改），`disabled` 可从 Form/FormItem 传导。
- **无新依赖**：锁文件与 workspace catalog 零 diff，未绑定第三方日期库。

## 六、测试命令、结果与退出码

全部在 `F:/CodeSpace/FitUI/.worktrees/b03` 内执行；`test:package`、`test:treeshake`、`test:consumer` 串行执行；浏览器端口使用任务卡 `FIT_TEST_PORT=5403` / `FIT_GALLERY_TEST_PORT=5413`，结束后确认无监听。日志位于 `gate-logs/b03-*.log`（已随代码提交归档）。

| 命令 | 结果 | 退出码 | 日志 |
| --- | --- | ---: | --- |
| `pnpm exec vitest run packages/ui/src/time/__tests__/time.test.ts`（TDD 红） | 失败：缺 `../index`（1 文件失败 / 无测试执行） | 1 | `gate-logs/b03-tdd-red-time.log` |
| `pnpm exec vitest run packages/ui/src/time-picker/__tests__/time-picker.test.ts packages/ui/src/locale/__tests__/messages.test.ts`（TDD 红） | 失败：缺 `../time-picker.vue` + locale `timePicker` 未定义（2 failed / 4 passed） | 1 | `gate-logs/b03-tdd-red-component.log` |
| `pnpm lint` | 0 warnings / 0 errors（847 文件，96 规则） | 0 | `gate-logs/b03-lint.log` |
| `pnpm format:check` | All matched files use the correct format（1032 文件） | 0 | `gate-logs/b03-format-check.log` |
| `pnpm typecheck` | `vue-tsc --noEmit -p tsconfig.json` 通过 | 0 | `gate-logs/b03-typecheck.log` |
| `pnpm test:unit` | 100 文件 / 1541 用例通过（54.93s；time 16 例 + time-picker 57 例） | 0 | `gate-logs/b03-test-unit.log` |
| `pnpm test:coverage` | 100 文件 / 1541 用例通过；All files 98.76% / 94.58% / 99.03% / 99.71%；`time/index.ts` 100/100/100/100；`time-picker.vue` 96.22/90.55/98.19/99.2；公共工具 13/13（100%）PASS | 0 | `gate-logs/b03-coverage.log` |
| `pnpm build` | `build:ui` 38 组件 + `build:ai` 6 组件通过 | 0 | `gate-logs/b03-build.log` |
| `pnpm build:ui` | 生成 38 个组件入口并构建完成 | 0 | `gate-logs/b03-build-ui.log` |
| `pnpm test:package` | 11 文件 / 93 用例通过（85.45s；公开示例 118 个独立构建 + 严格类型检查通过） | 0 | `gate-logs/b03-test-package.log` |
| `pnpm test:treeshake` | 6 文件 / 37 用例通过（117.34s） | 0 | `gate-logs/b03-test-treeshake.log` |
| `pnpm test:consumer` | 串行 4 段共 35 用例通过（types 9 + styles 14 + examples 4 + size-audit 8） | 0 | `gate-logs/b03-test-consumer.log` |
| `pnpm docs:build` | VitePress 构建成功（4.04s） | 0 | `gate-logs/b03-docs-build.log` |
| `pnpm --filter @fit-apps/docs check:api` | 38 组件，缺页 0，差异 0 条 | 0 | `gate-logs/b03-check-api.log` |
| `pnpm --filter @fit-apps/docs check:coverage` | 35 目录：covered 35 / pending 0 / missing 0 | 0 | `gate-logs/b03-check-coverage.log` |
| `FIT_TEST_PORT=5403 FIT_GALLERY_TEST_PORT=5413 pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --project=chromium-desktop-1440 --project=chromium-mobile-390 tests/e2e/components/b03.spec.ts` | 14 passed（7 用例 × 2 视口，19.1s） | 0 | `gate-logs/b03-e2e-chromium.log` |
| `FIT_TEST_PORT=5403 FIT_GALLERY_TEST_PORT=5413 pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --project=a11y-chromium tests/accessibility/components/b03.spec.ts` | 11 passed（10.5s） | 0 | `gate-logs/b03-a11y-targeted.log` |
| `FIT_TEST_PORT=5403 FIT_GALLERY_TEST_PORT=5413 pnpm test:visual` | 106 passed（1.4m；含 B03 4 个新基准与 2 个 playground 主题基准） | 0 | `gate-logs/b03-test-visual.log` |
| `FIT_TEST_PORT=5403 FIT_GALLERY_TEST_PORT=5413 pnpm test:a11y` | 335 passed（4.1m；含 B03 11 用例） | 0 | `gate-logs/b03-test-a11y.log` |
| `git diff --check` | 无空白错误 | 0 | — |

补充说明：

- 新增测试无 `.skip` / `.todo` / `.only`；各测试日志无 skipped。
- `pnpm test:package` 与 `pnpm test:treeshake` 未并行；`test:consumer` 串行执行。
- 未运行 `pnpm test:perf`（不在 B03 任务卡门禁清单内，且未修改性能基线）；体积证据见 §8。
- 全量 e2e（12 项目）未运行；按任务卡要求执行定向 Chromium（desktop-1440 + mobile-390）。

## 七、浏览器验证

- **环境**：Playwright 1.66.1，Chromium headless shell（本机已安装 chromium-1260）；端口 5403（playground）/ 5413（gallery），运行后已停止并确认无监听。
- **e2e（14/14 通过）**：
  - 点击打开三列、选择时分秒、保持展开并回显：`aria-expanded`、`role="dialog"`、`aria-label="选择时间"`、3 个 `role="listbox"`（`aria-label` 为「时/分/秒」）、`role="option"` 与 `aria-selected`、点击列选项即时更新绑定值且浮层保持展开、点击触发器关闭、空值占位与 Escape 关闭。
  - 键盘导航与焦点还原：ArrowDown 打开并聚焦活动项；ArrowUp/ArrowDown 在可用项间移动并首尾循环；Home/End 首末可用项；ArrowLeft/ArrowRight 切换列；Enter/Space 选中当前列活动项并保持展开；Escape 关闭并还原焦点。
  - 清空、步长、时间限制与 `v-model:open`：悬停显示清空按钮、清空为 `null`；`step=300` 分钟列 12 项、秒列 1 项（秒固定 `00`），选择分钟 45 后值为 `10:45:00`；`min`/`max` 越界项 `aria-disabled="true"` 且强制点击不生效；受控 `open` 状态「开/关」。
  - 状态类与表单校验联动：sm/md/lg、disabled/readonly/error/success/warning；必填校验错误「请选择时间」、选择后错误清除、自定义校验「时间不能早于 09:00:00」、禁用表单传导。
  - 暗色主题：浮层 `data-fit-theme="dark"` 且背景色与亮色不同。
  - 视口与三列布局：浮层不超出视口（x/y/宽/高）；三列横向排列；选项与触发器触控尺寸达标。
  - 外部点击关闭与 Tab 圈定：点击 (5,5) 关闭；Tab 从末元素回首个、Shift+Tab 从首个回末元素。
- **视觉（106/106 通过）**：
  - 新增基准：`tests/visual/__snapshots__/visual-chromium/b03-light.png`、`b03-dark.png`、`b03-panel-light.png`、`b03-panel-dark.png`（已查看确认明暗配色、三列布局、选中项 09/30/00 可见、状态与表单样式正确）。
  - 更新基准：`playground-light.png` / `playground-dark.png`（首页新增 `core/time-picker/{basic,features,states}` 3 个链接，尺寸 1440×3937 → 1440×4033，+96px = 3 × 32px；与 HEAD 基准逐像素比较：差异区域行 3212–3936、列 24–239，新图底部 96 行与旧图底部 96 行完全一致（下方内容整体下移 96px），公共区域差异像素 27,006（亮）/ 27,042（暗），占新图面积 0.47%；已查看 diff 图确认仅新增 3 条链接及其下方位移；`b03-visual-theme-baseline-update.log` 记录再生成，明暗差异像素 5,807,520）。
- **无障碍（335/335 通过）**：B03 11 用例（basic/features/states × 明暗、三列浮层展开态 × 明暗、步长浮层展开态 × 明暗、表单错误态）axe 零 serious/critical；全量 a11y 335 用例通过。
- **截图**：视觉基准 PNG 即浏览器截图证据，位于 `tests/visual/__snapshots__/visual-chromium/`；e2e 失败 trace 已清理，不提交 `test-results/`。

## 八、性能与体积

- **构建产物**（`pnpm build` 后 `packages/ui/dist/`）：
  - `time-picker-D8tMOcdT.js`：32,197 B raw / 8,793 B gzip（含组件逻辑与内联时间工具）。
  - `time-picker/style.css`：8,805 B raw / 2,000 B gzip。
  - `time-picker/index.js`：108 B raw / 108 B gzip（仅导出与样式导入）。
  - `dist/style-deps.json`：`time-picker` 的 `direct: []`（无组件样式依赖），`styles: ['time-picker']`。
- **Tree Shaking**：`test:treeshake` 6 文件 / 37 用例通过；`test:consumer` 的 `size-audit` 8 用例通过（未修改体积基线）。
- **性能基线**：未修改 `tests/perf/baseline.json`；`pnpm test:perf` 不在 B03 门禁清单内，未执行。
- **构建幂等**：`pnpm build` 后生成产物与提交内容一致，无额外 diff。

## 九、两轮评审发现与修复

### 第一轮：需求符合性

1. **发现**：首轮视觉基准查看发现分钟列未定位到选中项（选中分钟 30 不在分钟列可视区域），与“选中项应可见”的交互预期不符。
   **修复**：新增 `scrollActiveIntoView()`，在打开与工作值变化时滚动三列活动项可见；重新生成 `b03-panel-{light,dark}.png` 并查看确认 09 / 30 / 00 均可见；补滚动分支单测。
2. **发现**：首轮定向 e2e 键盘用例原假设 Enter 会合并三列活动值提交，与“Enter/Space 选中当前列活动项并保持展开”的交互语义不一致。
   **修复**：明确并统一语义——Enter/Space 提交当前列活动项，与当前工作值的其他分量组合，保持浮层展开；e2e 改为逐列提交并断言最终值；文档同步说明。
3. **发现**：首轮定向 e2e 对 3 个 `role="listbox"` 使用 `toHaveAttribute` 触发严格模式多元素错误。
   **修复**：改为逐个断言三列 `aria-label`（时/分/秒）；定向 e2e 14/14 通过。
4. **发现**：首轮单测失焦校验用例在选中后直接对触发器派发 `blur`，但浮层保持展开且焦点仍在浮层内，按设计不触发 `blur`，用例断言失败。
   **修复**：改为将焦点移到外部输入框（真实失焦路径）后断言 FormItem 校验；同时保留“浮层内焦点不触发 blur”的语义。
5. **发现**：首轮单测键盘 `tabindex` 断言在按键后同步读取 DOM，未等待 `nextTick`。
   **修复**：补充 `await nextTick()` 后断言三列活动项 `tabindex="0"`。
6. **发现**：文档 Props/无障碍/步长/限制策略需与实现一致。
   **修复**：`apps/docs/components/time-picker.md` 明确步长合法集合与非法回退、`min`/`max` 步长对齐与空区间、`disabledTime` 候选时间判定、非法受控值拒绝、点击/Enter 保持展开、`name` hidden input、三列键盘与 Tab 圈定；`check:api` 38 组件 0 差异。

### 第二轮：工程质量

1. **发现**：组件初版存在未使用的导入/辅助函数（`stepUnits`、`getTimeStepUnits`、`isTimeInRange`、`isTimeDisabled`），增加维护噪音。
   **修复**：移除未使用代码，仅保留实际使用的纯函数与类型。
2. **发现**：`TIME_UNITS` 常量声明位于使用它的函数之后（函数声明提升可运行，但可读性差）。
   **修复**：将 `TIME_UNITS` 上移至组件脚本顶部。
3. **发现**：`ensureOptionVisible` 的向上/向下滚动分支缺少单测覆盖。
   **修复**：新增滚动分支单测；`time-picker.vue` 覆盖率 96.22/90.55/98.19/99.2，`time/index.ts` 100/100/100/100。
4. **发现**：`tests/treeshake/style-consumption.test.ts`、`tests/consumer/styles.test.ts`、`tests/package/style-deps.test.ts`、`tests/unit/vite-plugin/vapor-plugin.test.ts` 硬编码组件组 37 / full 55 / 样式组 43，新增组件后失败。
   **修复**：按新组件更新为 38 / 56 / 44 并加入 no-deps 列表；`test:package` 93、`test:treeshake` 37、`test:consumer` 35 全部通过。
5. **发现**：全量 visual 中 `playground-light/dark.png` 因首页新增 3 个 time-picker 示例链接而变化（1440×3937 → 1440×4033，+96px；差异区域行 3212–3936、列 24–239；公共区域差异像素 27,006 / 27,042）。
   **修复**：确认实际截图仅新增 3 条示例链接及其下方位移后，以 `--update-snapshots` 更新两个 playground 主题基准并记录日志；全量 visual 106/106 通过；未触碰其他既有基准。
6. **复核**：最终复跑 `pnpm lint`（847 文件 0/0）、`pnpm format:check`（1032 文件）、`pnpm typecheck`、`pnpm test:unit`（100/1541）、`pnpm test:coverage`（100/1541，公共工具 100%）、`pnpm build`（38+6）、`pnpm build:ui`（38）、`pnpm test:package`（11/93）、`pnpm test:treeshake`（6/37）、`pnpm test:consumer`（35）、`pnpm docs:build`（4.04s）、`check:api`（38 组件 0 差异）、`check:coverage`（35/35）、定向 Chromium e2e（14/14）、`pnpm test:visual`（106/106）、`pnpm test:a11y`（335/335），全部退出码 0；`git diff --check` 无空白错误。

## 十、遗留风险

1. **Form readonly 传导**：Form/FormItem 上下文当前没有 `readonly` 字段（既有 Form 仅支持 `disabled`），因此 `readonly` 仅作为 `FitTimePicker` 组件级 prop 生效；`disabled` 已从 Form/FormItem 传导并有单测/e2e 覆盖。若后续要求 Form 级只读，需要扩展 Form 上下文（超出 B03 范围）。
2. **“输入”语义说明**：组件沿用 B01/B02 的按钮触发器 + 三列浮层交互，不提供可键入文本输入框；“输入”按受控 `modelValue` 输入处理——格式错误、越界、不在步长网格一律按空值展示（拒绝非法输入并保持受控值一致），选择/清空只发出合法值。若后续需要可键入时间文本，需另行建卡。
3. **`disabledTime` 判定语义**：`disabledTime` 按“当前其他分量 + 本项”组合并钳制到有效区间后的候选时间判定，与 `min`/`max` 叠加；列选项禁用状态随当前工作值变化，已在类型 JSDoc、文档与报告中明确。
4. **全量 e2e 未执行**：按任务卡要求仅执行定向 Chromium（desktop-1440 + mobile-390）；Firefox/WebKit 与 tablet/laptop 视口未跑，Lead 集成阶段可在 `pnpm verify` 中覆盖。
5. **性能基线未跑**：`pnpm test:perf` 不在 B03 门禁清单内，未修改 `tests/perf/baseline.json`；如需性能回归证据由 Lead 在集成环境执行。
6. **覆盖率未覆盖分支**：`time-picker.vue` 555-557 行（浮层无任何可聚焦元素时的 Tab 兜底分支）未命中；整体覆盖率 96.22/90.55/98.19/99.2，远高于阈值，未降低覆盖率或扩大排除范围。
7. **playground 主题基准更新**：`playground-light/dark.png` 因首页示例链接增加而更新；若其他并行任务也新增示例，集成时可能再次需要合并更新该基准（属预期变化，非组件视觉回归）。
8. **视觉基准平台**：4 个 B03 基准在 Windows Chromium 生成；仓库既有基准同为跨平台无后缀命名，若 CI 字体渲染差异导致像素比超阈值，需在 CI 环境复核（`maxDiffPixelRatio=0.002`）。
9. **locale 文案独立性**：`FitTimePickerLocaleMessages` 为独立类型（任务卡要求新增独立 locale 类型，便于后续独立演进）；当前 zh-CN/en-US 文案与组件默认值一致。
10. **未推送/未合并**：所有提交仅在本地分支 `fit2/b03-time-picker`，未 push、未合并、未发布、未打 tag；由 Captain 集成。

## 十一、提交记录

| SHA | 提交 |
| --- | --- |
| `6316d22` | `feat(time-picker): 新增 FitTimePicker 时间选择器与共享时间工具`（时间工具、组件、locale、示例、文档、生成产物、单测、e2e/visual/a11y、视觉基准、断言同步、门禁日志） |
| 本报告提交（分支 tip） | `docs(report): 添加 B03 交付报告` |

## 十二、状态

`READY_FOR_REVIEW`

- 已完成：时间纯函数、`FitTimePicker` 组件、locale 文案、示例、文档、生成产物、单测、e2e/visual/a11y、两轮评审与修复、全部门禁通过。
- 待 Captain 决策/执行：审阅报告与 diff；合并 `fit2/b03-time-picker` 到集成分支（本任务未合并、未推送、未发布、未打 tag）。
