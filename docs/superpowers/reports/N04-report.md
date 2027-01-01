# N04 任务交付报告 — 表单与弹层一致性专项（P1，M1）

## 一、任务信息

| 项 | 值 |
| --- | --- |
| 任务编号 | N04（表单控件与弹层一致性专项） |
| 分支 | `fit2/n04-form-overlay` |
| worktree | `H:/MyCodeSpace/FitUI/.worktrees/n04`（独立 `pnpm install --frozen-lockfile`） |
| 基准 SHA | `a93472c`（fit2/n00-integration 派发基线） |
| 最终代码 SHA | `08675a8`（报告提交前最后代码提交） |
| 端口组 | Agent A 组（ADR-013 §2.4）：5510–5518，每次测试/构建命令内联导出 |
| 状态 | READY_FOR_REVIEW |
| 公开 API 变化 | 无（`pnpm check:api-freeze` 差异 0） |
| 新增依赖 | 无 |

## 二、原始需求与核查范围

按任务卡对九组件（Input、Select、Textarea、DatePicker、TimePicker、Dialog、Drawer、Popover、Tooltip）做八类一致性核查，逐项先出问题清单，可复现缺陷走 TDD（红→绿）最小修复、每缺陷独立提交；不重写弹层体系、不改公开 API。

核查方式：九组件源码逐文件精读（dialog/drawer/popover/tooltip/use-overlay/use-outside-close/use-floating/overlay 冻结模块全文；input/textarea/select/date-picker/time-picker 全文）、既有单测 363 用例基线复跑全绿、五份临时探针测试（jsdom 行为实测，均已删除不入库）覆盖：嵌套弹层 Esc 顺序、遮罩点击联动、焦点圈定序列、id 响应式对照、clear 防护对照。

## 三、问题清单（九组件 × 八类核查项）

### 3.1 确认缺陷（均已 TDD 修复，每项独立提交）

| # | 缺陷 | 组件 | 根因 | 复现/测试 | 提交 |
| --- | --- | --- | --- | --- | --- |
| D1 | 焦点圈定把 `input[type=hidden]` 当可聚焦元素：末位真实可聚焦元素上按 Tab 不循环回圈（jsdom 实测焦点停在原地；真实浏览器中 Tab 默认行为可逃逸圈定到浮层外） | Dialog、Drawer（共享 `dialog/use-overlay.ts` 的 `useFocusTrap`） | `FOCUSABLE_SELECTOR` 含 `input` 但未排除 `type=hidden`；Dialog 正文放 `FitSelect(name=…)` 时其隐藏域进入圈定序列并可能成为末元素 | `use-overlay.test.ts` 新增用例「Tab 圈定：type=hidden 输入不算可聚焦元素」（红：`defaultPrevented` false 且焦点未循环） | `24636cf` |
| D2 | `id` prop 非响应式：运行时改 `id` 后 combobox 元素 id/ARIA 关联不更新（探针实测 setProps 后仍为旧值） | Select | `comboboxId = id ?? nextOverlayId(...)` 在 setup 时一次性取值（Input 已按 O-2 响应式化，Select 漏改） | `select.test.ts` 新增「id 属性响应式更新」（红：'sel-a' ≠ 'sel-b'） | `e8f2f58` |
| D3 | `id` prop 非响应式（同 D2，含 `-count` 计数 id 派生） | Textarea | 同上 | `textarea.test.ts` 新增同名用例（红） | `ce04fcd` |
| D4 | `defineExpose().clear()` 无状态防护：禁用/只读控件可被编程清空并发出事件 | Input | `clear()` 无守卫；对比 DatePicker/TimePicker 均有 `locked`（禁用∥只读）防护 | `input.test.ts` 新增「expose clear：禁用/只读时忽略」（红：值被清空且发出 clear） | `22f51c0` |
| D5 | `defineExpose().clear()` 缺禁用防护（只读已有） | Select | `clear()` 只判 `readonly`，漏 `disabled`；同 D4 基准（DatePicker/TimePicker） | `select.test.ts` 新增「defineExpose clear：禁用时忽略」（红：`update:modelValue` [['']]） | `08675a8` |

### 3.2 核查通过项（证据 = 既有测试 + 探针实测，未改动）

- **disabled/readonly/loading 行为一致**：Select（disabled/readonly watch 关浮层、`isOptionDisabled`、loading 下 listbox 隐藏 + `aria-busy`）、DatePicker/TimePicker（`locked` watch 关浮层、`setOpen` 拒绝）、Popover/Tooltip（disabled watch 关浮层并清计时器）、Input/Textarea（原生属性 + FormItem/ConfigProvider 回退一致）——均有既有单测覆盖；clear 防护差异经 D4/D5 修复后九组件一致。
- **错误状态与焦点环互不覆盖**：五类表单组件（input/textarea/select/date-picker/time-picker）CSS 均为「错误态覆盖边框/outline 颜色、焦点环保持可见」的显式组合规则（如 `.fit-input.is-error .fit-input__wrapper:focus-within { outline-color: var(--fit-color-danger) }`），无互相抵消；`aria-invalid` 语义一致。视觉基准 44 用例 + a11y 161 用例全绿佐证。
- **嵌套弹层 Esc 最上层优先**：共享 `useEscapeStack` 模块栈；`overlay-nesting.test.ts`（六类浮层逆序关闭、嵌套 Dialog 焦点还原）、Dialog/Drawer/Tooltip/Popover/Select/DatePicker/TimePicker 各自「Esc 仅关最顶层」用例全绿；探针实测「Dialog 内 Popover：Esc#1 只关 Popover、Esc#2 正确发出 dialog close('escape')」「遮罩点击同步经外部点击栈关闭内部 Popover（不遗留孤儿浮层）」。
- **开关弹层后焦点位置正确**：Dialog/Drawer 焦点圈定与还原、Select/Popover/DatePicker/TimePicker 的 `rememberFocus/tryRestoreFocus`（Tab 跳出跳过还原、焦点在他处不抢占）均有既有用例；DatePicker/TimePicker roving tabindex 首尾循环用例全绿。
- **边缘定位与小屏滚动不遮挡**：`overlay/position` 纯函数 flip/shift 夹取（padding 4）与 `clampToViewport=false`（inline 模式）共 7 个定位用例 + Tooltip inline 折叠线用例全绿；桌面 1440 / 移动 390 e2e 全绿。
- **不可见弹层不保留可聚焦元素**：九组件浮层一律 `v-show`（display:none）隐藏、Dialog/Drawer `destroyOnClose` 销毁正文；关闭态 Select `aria-activedescendant` 置空等均有用例。
- **暗色/局部品牌色/Teleport 主题继承**：九组件 Teleport 浮层根均绑 `config.teleportProps`（暗色/品牌色探针变量 `--fit-color-primary` 断言）；inline 形态不绑主题属性的差异行为有用例锁定。
- **监听器/观察器/定时器卸载清理**：`use-floating`（resize/scroll capture）、`useEscapeStack`/`useOutsideClose`（document 级监听栈空即移除）、`useScrollLock`（计数锁 + scope dispose 自动解锁）、Popover/Tooltip 计时器、Dialog 拖拽 mousemove/mouseup、`overlay-nesting.test.ts`「打开状态卸载不残留监听」用例全绿。

### 3.3 观察项（不构成缺陷，未改动，供 Lead 参考）

1. Tooltip 为纯 hover 触发且宿主弹层（如 Dialog）关闭时，若焦点未离开 Tooltip 触发器，Tooltip 浮层不会随宿主关闭（无外部点击栈、ESC 栈仍可逐层关闭）。与 Element Plus 现行为一致，属于非模态浮层设计决策；若要「宿主关闭即关内部非模态浮层」需引入跨浮层协调（涉共享 overlay 工具），超出本任务最小修复边界，未实施。
2. DatePicker 键盘移动活动日可落在禁用日期上（`aria-disabled` + Enter 无效），与「网格焦点连续性」权衡，既有用例锁定该行为，未改。

## 四、根因分析或设计依据

- D1：选择器枚举了标签与 aria 状态，但遗漏了「可聚焦性」的原生例外——`input[type=hidden]` 匹配 `input` 选择器却永不参与焦点序列。修复采用类型判断过滤（jsdom/真实浏览器行为一致，无布局 API 依赖），与既有 disabled/aria-hidden 过滤同层。
- D2/D3：Input 在 O-2 缺陷修复时已确立「显式 id 响应式优先」契约（`computed(() => id ?? fallback)`），Select/Textarea 为同批组件但未同步该契约。修复照搬 Input 的实现形态（fallback 提升为 setup 常量，避免 computed 内副作用自增）。
- D4/D5：DatePicker/TimePicker 的 `clear` 以 `locked`（禁用∥只读）为防护基准；Input 完全无防护、Select 仅防只读，属同一契约的三种实现。统一到「禁用∥只读时忽略」。

## 五、实际修改文件（共 10 个源码/测试文件）

| 文件 | 变更 |
| --- | --- |
| `packages/ui/src/dialog/use-overlay.ts` | `useFocusTrap` 过滤 `input[type=hidden]`（+5 行） |
| `packages/ui/src/dialog/__tests__/use-overlay.test.ts` | 新增隐藏域圈定用例 |
| `packages/ui/src/select/select.vue` | `comboboxId` 响应式化；`clear` 补 disabled 防护；JSDoc 同步 |
| `packages/ui/src/select/__tests__/select.test.ts` | 新增 id 响应式用例、clear 禁用防护用例 |
| `packages/ui/src/select/__tests__/select-expose-host.vue` | 宿主透传 disabled（测试夹具） |
| `packages/ui/src/textarea/textarea.vue` | `inputId`/`countId` 响应式化 |
| `packages/ui/src/textarea/__tests__/textarea.test.ts` | 新增 id 响应式用例 |
| `packages/ui/src/input/input.vue` | `clear` 补 disabled/readonly 防护；JSDoc 同步 |
| `packages/ui/src/input/__tests__/input.test.ts` | 新增 clear 防护用例 |
| `packages/ui/src/input/__tests__/expose-host.vue` | 宿主透传 disabled/readonly（测试夹具） |

证据文件：`gate-logs/n04-01…05-red.log`（红）、`n04-01…05-green.log`（绿）、`n04-unit-all.log`、`n04-e2e-desktop.log`、`n04-e2e-mobile.log`、`n04-visual.log`、`n04-a11y.log`、`n04-lint.log`、`n04-format.log`、`n04-typecheck.log`、`n04-api-freeze.log`、`n04-visual-baseline-before.sha`、`n04-visual-baseline-after.sha`（`git add -f` 归档）。

未触碰：`packages/ui/src/overlay/**`（ADR-005 冻结共享模块，无需 Lead 评估项）、N01（table）/N05（avatar/docs）目录、其他任务 worktree 与证据、任务卡 allowed_paths 之外任何文件。

## 六、API 与兼容影响

- 公开 Props/Events/Slots/Exposes/导出类型零变化；`pnpm check:api-freeze` 差异 0（ui 55 组件/179 类型/89 子路径/80 公开值，ai 15/37/35/19）。
- 行为修正均为缺陷收敛：仅「此前不正确的行为」（隐藏域被圈定、id 不随 prop 更新、禁用/只读可被编程清空）转为与组件组内契约一致；无默认行为变更。
- `defineExpose().clear` 的 JSDoc 文案随行为同步（Input：补「禁用/只读时忽略」；Select：补「禁用」），签名不变。

## 七、测试证据（实际命令 + 结果）

| 验证 | 命令（worktree 根，均内联导出 5510–5518 端口组） | 结果 | 退出码 |
| --- | --- | --- | --- |
| 基线单测（修复前） | `pnpm exec vitest run --maxWorkers=2 <九组件目录>` | 8 文件 143 + 8 文件 220 全过 | 0 |
| D1 红/绿 | `pnpm exec vitest run --maxWorkers=2 packages/ui/src/dialog/__tests__/use-overlay.test.ts` → 1 failed/8 passed；绿后 dialog+drawer+date-picker+time-picker 5 文件 166 全过 | 红→绿 | 0 |
| D2 红/绿 | `…select.test.ts` → 1 failed/48 passed；绿后 select 全量 6 文件 107 全过 | 红→绿 | 0 |
| D3 红/绿 | `…textarea/` → 1 failed/22 passed；绿后 23 全过 | 红→绿 | 0 |
| D4 红/绿 | `…input/` → 1 failed/30 passed；绿后 31 全过 | 红→绿 | 0 |
| D5 红/绿 | `…select.test.ts` → 1 failed/49 passed；绿后 select+input 7 文件 139 全过 | 红→绿 | 0 |
| 九组件全量单测 | `pnpm exec vitest run --maxWorkers=2 <九组件目录>` | 16 文件 368 全过（363 既有 + 5 新增） | 0 |
| e2e 桌面 | `pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --project=chromium-desktop-1440 --workers=1 tests/e2e/components/{c05,c06,c07,c11,b01,b03,c13,c14,gallery}.spec.ts` | 86 passed / 0 failed（1.7m） | 0 |
| e2e 移动 | 同上 `--project=chromium-mobile-390 tests/e2e/mobile/q04-mobile.spec.ts` | 12 passed / 0 failed | 0 |
| 视觉 | `--project=visual-chromium tests/visual/components/{同八 spec + gallery}` | 44 passed / 0 failed；基准 sha 前后一致（`71bf481…`），零基准改动 | 0 |
| a11y | `--project=a11y-chromium tests/accessibility/components/{同八 spec + gallery,e05-state-matrix}` | 161 passed / 0 failed | 0 |
| lint | `pnpm lint` | 0 warnings 0 errors（1144 文件） | 0 |
| format | `pnpm format:check` | 全部合规（1376 文件） | 0 |
| typecheck | `pnpm typecheck`（vue-tsc） | 无错误 | 0 |
| API 冻结 | `pnpm check:api-freeze` | 差异 0 条 | 0 |

## 八、浏览器与视觉证据

- 真实浏览器（Playwright chromium-desktop-1440 / chromium-mobile-390 / visual-chromium / a11y-chromium）实际执行，非仅编译通过：e2e 98、视觉 44、a11y 161 全过。
- 视觉基准零改动：`sha1sum(tests/visual/__snapshots__/visual-chromium/*.png)` before/after 均为 `71bf4810eb5ced1df5e923d1b95cc6975ce19865`，无需 Lead 评审任何基准更新项。

## 九、性能与体积变化

未涉及性能路径改动；本次改动均为 O(1) 状态判断/响应式 id 解析，无新增依赖、无打包产物变化（未跑 `test:perf`，本任务无性能验收项）。

## 十、两轮评审结果

由 Lead 执行（本报告提交后）。建议复跑：`use-overlay.test.ts` 全量、`select.test.ts` 全量、`pnpm check:api-freeze`，并抽查 `24636cf`（D1 焦点圈定）与 `08675a8`（D5 clear 防护）diff。

## 十一、未解决风险

1. 观察项 §3.3-1（宿主弹层关闭不联动关闭内部纯 hover Tooltip）如需收敛，属共享 overlay 工具行为变更，需 Lead 立项裁决。
2. `useFocusTrap` 未过滤 `display:none/visibility:hidden` 子树（jsdom 无法布局验证，未引入不可测行为）；真实浏览器中若正文含 v-show 隐藏的可聚焦元素，圈定序列与原生 Tab 序会有偏差。如需收敛建议后续任务以 `checkVisibility` 特性检测处理。
3. Firefox/WebKit 全量矩阵未在本任务重跑（沿用 R07/R07F 阶段证据；本次改动不涉浏览器分支路径，Chromium 桌面/移动/视觉/a11y 均绿）。

## 十二、Git 提交记录（基准 `a93472c` 之后）

| SHA | 提交 |
| --- | --- |
| `24636cf` | fix(dialog): 焦点圈定过滤隐藏输入域 |
| `e8f2f58` | fix(select): id 属性改为响应式解析 |
| `ce04fcd` | fix(textarea): id 属性改为响应式解析 |
| `22f51c0` | fix(input): 清空防护禁用与只读状态 |
| `08675a8` | fix(select): 清空防护补充禁用状态 |
| （本提交） | docs(report): N04 一致性专项交付报告与门禁证据 |

## 十三、最终状态

**READY_FOR_REVIEW** — 九组件八类核查完成，5 个可复现缺陷全部 TDD 闭环，全部门禁绿（单测 368、e2e 98、视觉 44 基准零改动、a11y 161、lint/format/typecheck/api-freeze 全绿），公开 API 零差异。
