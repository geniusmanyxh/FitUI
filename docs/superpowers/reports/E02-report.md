# E02 交付报告 — 提高测试覆盖质量

## 一、任务信息

| 项目     | 内容                                                                 |
| -------- | -------------------------------------------------------------------- |
| 任务编号 | E02（FitUI 2.0 Alpha.3，测试工程师）                                 |
| 分支     | `fit2/e02-coverage`                                                  |
| worktree | `F:/CodeSpace/FitUI/.worktrees/e02`                                  |
| 基准 SHA | `961d9de`（`fit2/e00-integration` 验收 tip，含 ADR-008 与任务卡）     |
| 脚本提交 | `b189fd6`（`test(coverage): 接入公共工具覆盖率检查并固化目标阈值`）  |
| 测试提交 | `f722ece`（`test(coverage): 补充七类优先领域与边界覆盖用例`）        |
| 报告提交 | 本文件所在提交（分支 tip；最终 SHA 见 `git log -1` 与 Captain 最终回复） |
| 依据     | `AGENTS.md`、ADR-008 §3 E02、`docs/superpowers/tasks/E02.md`、升级方案 572–593 行 |
| 状态     | `READY_FOR_REVIEW`                                                   |

## 二、原始问题与复现

E02 前的覆盖率与测试质量存在以下问题（基线 `961d9de`）：

1. **覆盖率未达 Alpha.3 目标**：`pnpm test:coverage` 基线 77 文件 / 1058 用例全部通过，但 All files 为 Statements 93.11% / Branches 85.97% / Functions 96.64% / Lines 93.49%（lcov 原始计数：Lines 3650/3904、Branches 2299/2674、Functions 1442/1492），低于目标值 Statements/Lines ≥95%、Functions ≥97%、Branches ≥90%。
2. **`vitest.config.ts` 阈值仍为旧值**：`statements: 90 / lines: 90 / functions: 90 / branches: 85`，未固化目标阈值。
3. **公共工具缺少独立覆盖率检查**：`packages/shared/src/demo-protocol.ts` 基线行覆盖率仅 10/13 = 76.92%，低于 95% 最低要求与 98% 后续目标；没有独立脚本按 `packages/shared/src/**` 口径统计与断言。
4. **七类优先领域测试不足**：`demo-protocol.ts` 无专门单测；Table 跨页选择/命令式排序、Form 异步校验竞态、Select 键盘/搜索/异步、弹层嵌套与监听器释放、Markdown 异步高亮失败/卸载、真实发布包声明/样式/示例消费补充用例缺失或不足。
5. **生成入口覆盖缺口**：`packages/{ui,ai}/src/vite/plugin.ts`（复制生成）、`vite/index.ts`、`resolver/index.ts`、`full.ts` 在单元覆盖率口径下几乎未覆盖，是 Branches 偏低的主要来源之一。

TDD 红证据（先提升阈值并新增检查脚本，再补测试）：

| 命令 | 结果 | 退出码 | 日志 |
| --- | --- | ---: | --- |
| `pnpm test:coverage`（阈值提升后、补测前） | 78 文件 / 1069 用例通过，但四项全局阈值全部失败：Lines 93.49% < 95%、Functions 96.64% < 97%、Statements 93.11% < 95%、Branches 85.97% < 90% | 1 | `gate-logs/e02-red-coverage.log` |
| `node scripts/coverage-tools.mjs`（补测前） | `packages/shared/src/demo-protocol.ts` 10/13 = 76.92% < 95%，FAIL | 1 | `gate-logs/e02-red-tools.log` |

## 三、根因

1. **阈值未随 Alpha.3 目标更新**：`vitest.config.ts` 仍停留在 Alpha.2 的 90/90/90/85，无法阻止覆盖率回退。
2. **公共工具口径缺失**：覆盖率仅看全局汇总，未单独约束 `packages/shared/src/**`；`demo-protocol.ts` 的协议校验分支（错误来源/版本/id/非法载荷）没有系统用例。
3. **生成入口未纳入单测**：`packages/{ui,ai}/src/vite/plugin.ts` 为生成器复制产物，此前仅由 `tests/package` 的构建夹具间接覆盖，未进入根 `vitest` 覆盖率统计；`full.ts`/`resolver`/`vite` 入口同理。
4. **优先领域缺少边界与竞态用例**：异步校验/高亮缺少「旧结果晚到」「卸载后返回」「模块加载失败」用例；弹层缺少跨组件嵌套与全局监听器释放断言；Table/Select 缺少跨页、全禁用、未知主键等边界；真实发布包补充验收未覆盖 tarball 清单字段、声明入口、样式令牌与示例组件覆盖。
5. **零散分支未覆盖**：input-number/dropdown/popover/tooltip/color/theme-context/events/sender/bubble-list/breadcrumb/checkbox/tabs 等存在少量边界分支（禁用/只读、非 HTMLElement 焦点、空值回退、定时器清理等）。

## 四、改动范围

| 文件 | 变更 |
| --- | --- |
| `vitest.config.ts` | 仅将 `coverage.thresholds` 提升为 `statements: 95 / lines: 95 / functions: 97 / branches: 90`；`include` 与 `exclude` 列表零改动（未扩大排除范围）。 |
| `scripts/coverage-tools.mjs`（新增，附 `.d.mts`） | 公共工具独立行覆盖率检查：解析 `coverage/lcov.info`，路径 `\`→`/` 归一化，筛选 `packages/shared/src/` 且 `LF > 0` 的记录，汇总行覆盖率并断言阈值（默认 95%，后续目标 98%）；支持 `--lcov=`、`--threshold=`、`--include=`、`--help`；无匹配文件/低于阈值/非法参数/缺失 lcov 均以退出码 1 失败；导出 `parseLcov`、`computeToolsCoverage`、`evaluateToolsCoverage`、`formatToolsCoverageReport`、`main` 等供单测与 CLI 复用。 |
| `package.json` | 仅覆盖率脚本：`test:coverage` 改为 `vitest run --coverage && node scripts/coverage-tools.mjs`；新增 `test:coverage:tools`（独立运行公共工具检查）。未改依赖、版本、锁文件或其他脚本。 |
| `tests/unit/scripts/coverage-tools.test.ts`（新增，11 用例） | 脚本单测：lcov 解析（多记录/CRLF/缺失 `end_of_record`）、路径归一化、口径筛选与零可执行行过滤、阈值判定（默认/自定义/无匹配）、报告格式、CLI 退出码（通过/失败/自定义阈值/无匹配/缺失 lcov/非法阈值/未知参数/`--help`）、`main` 注入 root/logger；并断言 `vitest.config.ts` 阈值与 exclude 列表逐项不变、`package.json` 覆盖率脚本接线。 |
| `packages/shared/src/__tests__/demo-protocol.test.ts`（新增，20 用例） | 优先 1：协议常量冻结；全部合法事件/命令（`demo:ready`/`demo:resize`/`demo:error`/`demo:update-props`/`demo:update-theme`/`demo:reset`）；非对象/null/数组/函数；错误 source、错误 version、缺失/非字符串/空 id；未知/缺失 type；各类型非法载荷（height/message/props/theme）。 |
| `tests/unit/vite-plugin/vapor-plugin.test.ts`（新增，52 用例） | 覆盖 `packages/{ui,ai}/src/vite/plugin.ts` 两份复制生成产物全部分支（vapor SFC 识别、template vapor、空/空白 setup 注入、kebab-case、绑定去重、type-only fail-fast、默认/命名/命名空间导入、局部声明、普通 script 去重、data-vapor 精确匹配等），以及 `vite/index.ts`、`resolver/index.ts`、`full.ts`（ui 53 / ai 6 组件注册）入口行为。 |
| `packages/ui/src/table/__tests__/table-state.test.ts`（+9 用例）与 `table-extra-host.vue`（新增） | 优先 2：缺省 data/columns 空表；空单元格与 sortable 无 label 回退；字符串相等排序；同主键刷新选中引用静默更新；同大小不同主键广播；未知行 toggle 忽略；跨页全选合并/取消保留他页/排序后选中保持/跨页清空；`setCurrentRow` 未知主键与命令式排序/清除；`defaultSort` 置空与 `spanMethod` 默认 1×1。 |
| `packages/ui/src/form/__tests__/form-async.test.ts`（新增，12 用例）与 `form-extra-host.vue`、`form-context-probe.vue`、`form-clone-host.vue`（新增） | 优先 3：旧慢校验通过不清除新失败；`resetField`/`clearValidate`/卸载使在途校验失效；多字段乱序完成；多规则短路；上下文派生值读取与 `removeField` 未知字段；`clearValidate` 单字段/数组；`validateField` 未知字段/数组；无 prop 字段；单对象规则与外部 error 清除；不可克隆值快照回退；FormItem 独立挂载回退。 |
| `packages/ui/src/select/__tests__/select.test.ts`（+13 用例）与 `select-expose-host.vue`（新增） | 优先 4：关闭态 ArrowUp/Enter/Space 展开与搜索态 Space 不拦截；禁用态与全禁用/空选项安全；active 落在禁用项时方向键回退；搜索展开/过滤/保持展开聚焦；大小写不敏感、自定义 noMatchText、分组禁用项 aria；多选非数组回退/未知值标签/隐藏域；异步 loading/空态/清除/远程搜索等状态；expose focus/blur/clear。 |
| `packages/ui/src/dialog/__tests__/use-overlay.test.ts`（新增，8 用例） | 优先 5：`nextOverlayId` 递增；`useEscapeStack` push/pop 幂等、仅顶层响应、非 Escape 忽略、监听器注册/移除；`useFocusTrap` activate/release 幂等、空容器安全、Tab 首尾循环、无可用元素停留容器。 |
| `packages/ui/src/overlay/__tests__/overlay-nesting.test.ts`（新增，5 用例） | 优先 5：Dialog/Drawer/Popover/Dropdown/Tooltip/Select 六类浮层嵌套 ESC 逆序逐层关闭；嵌套 Dialog 焦点还原；非模态浮层焦点移出后关闭不抢焦点；全部关闭后移除 document keydown/click/pointerdown 监听；打开状态卸载随 scope dispose 释放监听且恢复 body overflow。 |
| `packages/ai/src/markdown/__tests__/markdown-async.test.ts`（新增，5 用例） | 优先 6：卸载时在途 `codeToTokensBase` 完成不写回；内容变更期间旧结果丢弃仅最新生效；`codeToTokensBase` 拒绝优雅降级；相同代码块缓存复用；空 alt 图片与不安全协议图片降级文本。 |
| `packages/ui/src/code-block/__tests__/code-block.test.ts`（+9 用例） | 优先 6 关联：js/css/html tokenizer 边界（进制/科学计数/下划线数字/未闭合字符串/模板转义/未知字符回退/DOCTYPE/非法标签名/空行）；异步高亮模块加载期间卸载与 code 变更竞态；空代码占位；clipboard 拒绝后 execCommand 成功/抛错降级。 |
| `tests/package/public-surface.test.ts`（新增，4 用例） | 优先 7：真实 tarball 清单字段（files/sideEffects/peerDependencies/publishConfig）与 dist 入口逐项存在；声明产物（vite/resolver/full/types/组件）齐全且无私有模块说明符；40 个组件 CSS 使用设计令牌（config-provider 仅 `display: contents`）、无硬编码十六进制色与私有 `@import`；全部 41 组件均有公开示例且经公开子路径导入、Vapor 脚本、无内部/相对引用。 |
| `packages/ui/src/input-number/__tests__/input-number.test.ts`（+5 用例） | 小数步长 stepStrictly；decrease 在 min/readonly 阻断与 null 起步；precision 0 截断与无小数点输入；valueOnClear max 非有限回退 null 与旧值 null 不发 change；非方向键不阻止默认行为。 |
| `packages/ui/src/dropdown/__tests__/dropdown.test.ts`（+4 用例） | hover 未打开 mouseleave 不排程；触发器非导航键；openMenu 在 nextTick 前被外部点击关闭不聚焦；初始关闭置 disabled 不产生多余 close 与恢复；rememberFocus 非 HTMLElement。 |
| `packages/ui/src/popover/__tests__/popover.test.ts`（+3 用例） | 初始关闭置 disabled 与 hover 禁用不排程、恢复可打开；click 模式触发器 mouseenter/leave 无副作用；rememberFocus 非 HTMLElement。 |
| `packages/ui/src/tooltip/__tests__/tooltip.test.ts`（+2 用例） | manual 模式 focusout 不排程；非 hover 模式浮层 mouseenter/leave 无副作用；初始关闭置 disabled 与恢复。 |
| `packages/ai/src/sender/__tests__/sender.test.ts`（+4 用例）与 `expose-host.vue`（新增） | autosize 仅 maxRows 时 minRows 回退 1、超 maxRows 固定高度纵向滚动；autosize=false 不计算高度；loading+disabled 停止按钮不 emit；expose focus/blur。 |
| `packages/ai/src/bubble-list/__tests__/bubble-list.test.ts`（+2 用例）与 `expose-host.vue`（新增） | 挂载后下一拍已暂停跟随不强制落底；expose `scrollToBottom` 回底并恢复跟随。 |
| `tests/unit/theme/color.test.ts`（+2 用例） | HSL 红/绿/蓝与 g<b 环绕分支；中间亮度品牌色两候选均不足 4.5:1 退回纯黑前景。 |
| `tests/unit/theme/use-theme.test.ts`（+2 用例） | localStorage 读取抛错静默回退 defaultTheme；无当前 effectScope 时 `useTheme` 返回可用上下文并可手动 dispose。 |
| `tests/unit/testing-host/events.test.ts`（+2 用例） | `typeText` 支持 textarea 原生 setter；`trigger` 自定义事件 init 已存在字段不覆盖原生属性。 |
| `packages/ui/src/breadcrumb/__tests__/breadcrumb.test.ts`（+1 用例） | 组件模式纯文本项 disabled 与末项 aria-current 落在 span。 |
| `packages/ui/src/checkbox/__tests__/checkbox.test.ts`（+1 用例） | 无 value/label 时组标识回退空串，独立使用可切换。 |
| `packages/ui/src/tabs/__tests__/tabs.test.ts`（+1 用例） | 全部标签禁用时方向键不切换不抛错。 |
| `docs/superpowers/reports/E02-report.md` | 本报告。 |

未修改：`pnpm-lock.yaml`、`pnpm-workspace.yaml`、`packages/**` 源码/样式/清单、`apps/**`、`internal/**`、既有测试断言（仅追加用例与测试宿主）、`vitest.config.ts` 的 `include`/`exclude`、`.gitignore`。

## 五、公共 API / 兼容影响

- **无公开运行时 API 变更**：未修改 `packages/ui`、`packages/ai`、`packages/shared`、`packages/theme`、`packages/composables` 的源码、导出、样式、版本或依赖；发布包内容与体积不变。
- **覆盖率门禁收紧**：`vitest.config.ts` 阈值提升为 Statements/Lines ≥95%、Functions ≥97%、Branches ≥90%；后续任何提交低于阈值将使 `pnpm test:coverage` 失败。
- **新增根命令**（仅开发/CI 脚本，不进入发布包）：
  - `pnpm test:coverage`：在原有 `vitest run --coverage` 后追加 `node scripts/coverage-tools.mjs`，公共工具行覆盖率不达标同样使命令失败。
  - `pnpm test:coverage:tools`：独立运行公共工具覆盖率检查（读取已有 `coverage/lcov.info`）。
- **公共工具覆盖率口径**：`coverage/lcov.info` 中路径以 `packages/shared/src/` 开头且 `LF > 0` 的记录；当前仅 `packages/shared/src/demo-protocol.ts`（13 行），`packages/shared/src/index.ts` 无有效可执行行不计入；阈值 95%，后续目标 98%。
- **`pnpm verify:release` 兼容**：其 `test:coverage` 步骤自动包含公共工具检查，无需改脚本。
- **未扩大排除范围**：`vitest.config.ts` 的 `exclude` 7 项与 `include` 2 项保持基线原样，由 `tests/unit/scripts/coverage-tools.test.ts` 逐项断言。

## 六、测试命令、结果与退出码

全部在 `F:/CodeSpace/FitUI/.worktrees/e02` 内执行；日志位于 `gate-logs/e02-*.log`（`*.log` 被 `.gitignore` 忽略，保留在工作树供审计，不提交）。

| 命令 | 结果 | 退出码 | 日志 |
| --- | --- | ---: | --- |
| `pnpm test:coverage`（阈值提升后、补测前，红） | 78 文件 / 1069 用例通过；四项阈值全部失败（Lines 93.49%、Functions 96.64%、Statements 93.11%、Branches 85.97%） | 1 | `gate-logs/e02-red-coverage.log` |
| `node scripts/coverage-tools.mjs`（补测前，红） | `demo-protocol.ts` 10/13 = 76.92% < 95%，FAIL | 1 | `gate-logs/e02-red-tools.log` |
| `pnpm test:coverage`（最终，绿） | 84 文件 / 1231 用例通过；All files Statements 99.18% / Branches 95.43% / Functions 99.32% / Lines 99.84%；公共工具 13/13 = 100.00% PASS | 0 | `gate-logs/e02-coverage.log` |
| `pnpm test:coverage:tools` | `packages/shared/src/demo-protocol.ts: 13/13 (100.00%)`，阈值 95%（后续目标 98%），PASS | 0 | `gate-logs/e02-coverage-tools.log` |
| `pnpm test:unit` | 84 文件 / 1231 用例通过（150.75s） | 0 | `gate-logs/e02-test-unit.log` |
| `pnpm test:package` | 11 文件 / 93 用例通过（243.43s；含新增 `public-surface.test.ts` 4 用例） | 0 | `gate-logs/e02-test-package.log` |
| `pnpm test:treeshake` | 6 文件 / 37 用例通过（297.40s） | 0 | `gate-logs/e02-test-treeshake.log` |
| `pnpm test:consumer` | types 9 + styles 14 + examples 4 + size-audit 8 = 35 用例通过（431.4s；串行） | 0 | `gate-logs/e02-test-consumer.log` |
| `pnpm lint` | 0 warnings / 0 errors（738 文件） | 0 | `gate-logs/e02-lint.log` |
| `pnpm format:check` | All matched files use the correct format（907 文件） | 0 | `gate-logs/e02-format.log` |
| `pnpm typecheck` | `vue-tsc --noEmit -p tsconfig.json` 通过 | 0 | `gate-logs/e02-typecheck.log` |
| `git diff --check` | 无空白错误 | 0 | — |

覆盖率前后对比：

| 指标 | 基线（Alpha.2） | 最终（E02） | 变化 | 最低要求 | 后续目标 | 结果 |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Statements | 93.11% | 99.18% | +6.07pp | 90% | 95% | 达标 |
| Lines | 93.49%（3650/3904） | 99.84%（3898/3904） | +6.35pp | 90% | 95% | 达标 |
| Functions | 96.64%（1442/1492） | 99.32%（1482/1492） | +2.68pp | 90% | 97% | 达标 |
| Branches | 85.97%（2299/2674） | 95.43%（2552/2674） | +9.46pp | 85% | 90% | 达标 |
| 公共工具 Lines | 76.92%（10/13） | 100.00%（13/13） | +23.08pp | 95% | 98% | 达标 |

新增测试文件与用例数：

- 新增单元测试文件 7 个 / 113 用例：`tests/unit/scripts/coverage-tools.test.ts`（11）、`packages/shared/src/__tests__/demo-protocol.test.ts`（20）、`tests/unit/vite-plugin/vapor-plugin.test.ts`（52）、`packages/ui/src/form/__tests__/form-async.test.ts`（12）、`packages/ui/src/dialog/__tests__/use-overlay.test.ts`（8）、`packages/ui/src/overlay/__tests__/overlay-nesting.test.ts`（5）、`packages/ai/src/markdown/__tests__/markdown-async.test.ts`（5）。
- 新增包验收测试文件 1 个 / 4 用例：`tests/package/public-surface.test.ts`（4）。
- 既有测试文件追加 15 个 / 60 用例：`table-state`（+9）、`select`（+13）、`code-block`（+9）、`input-number`（+5）、`dropdown`（+4）、`sender`（+4）、`popover`（+3）、`tooltip`（+2）、`color`（+2）、`use-theme`（+2）、`events`（+2）、`bubble-list`（+2）、`breadcrumb`（+1）、`checkbox`（+1）、`tabs`（+1）。
- 新增测试宿主 7 个：`table-extra-host.vue`、`select-expose-host.vue`、`form-extra-host.vue`、`form-context-probe.vue`、`form-clone-host.vue`、`sender/expose-host.vue`、`bubble-list/expose-host.vue`。
- 合计：单元测试 1058 → 1231（+173），包验收 89 → 93（+4）；新增跳过/删除/弱化既有测试 0。

七类优先领域与新增用例对应：

| 优先领域 | 新增用例 |
| --- | --- |
| 1. `demo-protocol.ts` 合法消息/错误版本/来源/非法载荷 | `demo-protocol.test.ts` 20 用例 |
| 2. Table 状态集合及跨页操作 | `table-state.test.ts` +9 用例（跨页全选/取消/清空/排序保持、未知行键、命令式排序、当前行） |
| 3. Form 异步校验竞态 | `form-async.test.ts` 12 用例（旧慢校验晚到、reset/clear/卸载失效、乱序完成、规则短路） |
| 4. Select 键盘、搜索和异步状态 | `select.test.ts` +13 用例（键盘开合/禁用/全禁用、搜索过滤/noMatch、多选回退、异步与 expose） |
| 5. 弹层嵌套、焦点恢复、事件监听器释放 | `use-overlay.test.ts` 8 + `overlay-nesting.test.ts` 5 + dropdown/popover/tooltip +9 用例 |
| 6. Markdown 异步高亮失败和组件卸载 | `markdown-async.test.ts` 5 + `code-block.test.ts` +9 用例 |
| 7. 真实发布包声明、样式及示例消费 | `public-surface.test.ts` 4 用例 + 既有 `types/styles/examples` 消费验收（`test:package` 93、`test:consumer` 35 用例全通过） |

## 七、浏览器验证与截图

- 本任务为单元测试与覆盖率门禁任务，未修改组件运行时、样式或构建产物，未新增浏览器 e2e/视觉用例。
- 真实发布包消费浏览器验证随 `pnpm test:consumer` 执行并通过（退出码 0，`gate-logs/e02-test-consumer.log`）：
  - `tests/consumer/browser.test.ts`（2 用例）：真实 tarball 消费项目 UI 交互与明暗主题、AI Chat 发送/提示词/明暗主题、无页面错误；截图落盘 `node_modules/.cache/u05-consumer-browser/`（`ui-interactions-light.png`、`ui-interactions-dark.png`、`ui-dialog-open.png`、`ai-interactions-light.png`、`ai-interactions-dark.png`）。
  - `tests/treeshake/style-browser.test.ts`（2 用例）：UI/AI 子路径样式计算值明暗主题验证；截图落盘 `node_modules/.cache/u02-style-browser/`（`ui-light.png`、`ui-dark.png`、`ai-light.png`、`ai-dark.png`）与计算样式 JSON。
- 未执行全量 `test:e2e` / `test:visual` / `test:a11y`（非 E02 验收范围，由 E01 的夜间/发布候选流程覆盖）。

## 八、性能 / 体积变化

- **发布包体积与运行时性能**：未修改组件源码、样式、构建配置或依赖，发布包内容与体积无变化；`test:treeshake`（37 用例，含 size-audit 与 AI 隔离）与 `test:consumer` 中 `size-audit`（8 用例）全部通过。
- **测试耗时变化**：`pnpm test:unit` 基线 153.6s → 最终 150.75s（同量级）；`pnpm test:coverage` 最终 171.6s（含公共工具检查）；`pnpm test:package` 243.43s（新增 `public-surface.test.ts` 约 29s，复用 `ensurePacked` 构建产物）；`pnpm test:treeshake` 297.40s；`pnpm test:consumer` 431.4s。
- **新增脚本开销**：`scripts/coverage-tools.mjs` 仅读取 `coverage/lcov.info` 并做线性解析，独立运行 < 1s。

## 九、两轮评审发现与修复

### 第一轮（需求符合性评审）

对照任务卡 E02 验收标准、ADR-008 §3 E02、升级方案 572–593 行逐项核对，发现并修复：

1. **覆盖率脚本单测位于被忽略目录**：`tests/unit/coverage/coverage-tools.test.ts` 被 `.gitignore` 的 `coverage` 规则忽略，`git status` 不可见，提交时会静默遗漏。修复：移动到 `tests/unit/scripts/coverage-tools.test.ts` 并重新运行（11 用例通过），确认纳入提交。
2. **优先 7 缺少新增用例**：既有 U05/U03 消费测试已覆盖真实包声明/样式/示例，但任务卡要求 7 类优先测试均有新增用例；且 `test:consumer` 脚本显式列出文件，不能新增 consumer 文件。修复：新增 `tests/package/public-surface.test.ts`（4 用例，由 `test:package` 目录通配自动纳入），补充 tarball 清单字段、声明入口、样式令牌与 41 组件示例覆盖断言。
3. **样式令牌断言误伤 `config-provider`**：`config-provider/style.css` 仅 `display: contents`，不含 `var(--fit-`。修复：对该组件断言 `display: contents`，其余 40 个组件断言使用设计令牌。
4. **阈值与排除范围核对**：`vitest.config.ts` diff 仅 4 行阈值（95/95/97/90），`include`/`exclude` 零改动；单测逐项断言 exclude 7 项与 include 2 项，防止后续扩大排除。
5. **既有测试完整性核对**：`git diff` 无删除的 `it(`/`test(` 行，无新增 `.skip/.only/.todo`；新增用例全部为追加。

### 第二轮（工程质量评审）

检查测试稳定性、异步清理、类型安全、脚本健壮性与跨平台兼容，发现并修复：

1. **`events.test.ts` 类型收窄错误**：新增 textarea 用例用 `let received: InputEvent | null` 在回调内赋值，`pnpm typecheck` 报 TS2339（收窄为 `never`）。修复：改为数组收集事件，`typecheck` 退出 0。
2. **Markdown 异步测试 mock 形状与图片分支**：初版 mock 返回 token 数组而非「行数组」，导致 `line.map` 被 `.catch` 吞掉、高亮不生效；不安全图片用例使用 `data:` 协议在 markdown-it 解析阶段即被 `validateLink` 拒绝，未进入图片渲染分支。修复：mock 改为 `[[token]]`；不安全图片改用 `mailto:`（通过链接白名单但不通过图片白名单），并保留空 alt 安全图片断言；5 用例通过。
3. **`activeElement` 覆盖恢复方式**：dropdown/popover 的 rememberFocus 用例通过 `Object.defineProperty(document, 'activeElement', ...)` 注入非 HTMLElement，初版在 finally 中重新定义自有属性而非移除覆盖。修复：改为 `Reflect.deleteProperty(document, 'activeElement')` 恢复原型 getter；`use-theme.test.ts` 手动 `useTheme()` 用例 dispose 后清理 `data-fit-theme` 属性。
4. **定时器与全局桩清理复核**：`code-block.test.ts` 新增 clipboard 降级用例使用 fake timers，确认文件级 `afterEach` 恢复 real timers 并删除 `navigator.clipboard`/`document.execCommand` 桩；markdown/code-block 卸载用例断言无 DOM 残留；overlay 用例断言 document keydown/click/pointerdown 监听移除与 `body.style.overflow` 恢复。
5. **`coverage-tools.mjs` 边界健壮性复核**：`LF = 0` 文件被过滤避免除零；缺失 lcov、非法阈值（非数字/≤0/>100）、未知参数、无匹配记录均输出明确 stderr 并以 1 退出；`main` 支持注入 root/logger 便于单测；CLI 子进程测试覆盖 Windows 路径与退出码。
6. **生成入口测试隔离复核**：`vapor-plugin.test.ts` 同时导入 ui/ai 两份 `plugin.ts` 与 `full.ts`（含 CSS 副作用导入），在根 `vitest` jsdom 环境通过且不污染其他用例；`full.ts` 注册数量与白名单映射断言与生成产物一致。

两轮评审后无未修复的高/中风险问题；剩余风险见下节。

## 十、剩余风险

1. **生成入口测试依赖生成产物**：`tests/unit/vite-plugin/vapor-plugin.test.ts` 直接导入 `packages/{ui,ai}/src/vite/plugin.ts`、`vite/index.ts`、`resolver/index.ts`、`full.ts` 生成文件；若生成器模板变更，需同步更新断言（当前 52 用例已覆盖主要分支，剩余 5 个分支为防御性不可达代码）。
2. **公共工具口径当前仅 1 个文件**：`packages/shared/src/` 目前只有 `demo-protocol.ts` 有可执行行（`index.ts` 为 0 行）；后续新增公共工具文件会自动纳入同一口径，需保持行覆盖率 ≥95%（目标 98%）。
3. **`test:package` 耗时增加**：新增 `public-surface.test.ts` 复用 `ensurePacked()` 构建 + pack，单文件约 29s；`test:package` 总耗时 243s，仍在超时阈值内。
4. **异步竞态用例依赖微任务/定时器时序**：markdown/code-block/form 竞态用例使用 `vi.waitFor` 与短 `setTimeout` 等待；当前在 Windows 本机稳定通过，低性能 CI 环境如出现抖动可适当放宽 `waitFor` 超时。
5. **覆盖率剩余缺口**：最终 Branches 95.43%，剩余未覆盖分支主要为防御性空值回退（如 `?? ''`、`templateStart < 0`、`hasInjectionContext()` 恒真环境分支）与 `use-floating.ts` 单行；不影响阈值与行为验证。
6. **全量浏览器矩阵未本地执行**：本任务未运行 `test:e2e`/`test:visual`/`test:a11y`；真实包消费浏览器用例（`browser.test.ts`、`style-browser.test.ts`）已随 `test:consumer` 通过。

## 十一、提交列表

| SHA | 提交信息 | 范围 |
| --- | --- | --- |
| `b189fd6` | `test(coverage): 接入公共工具覆盖率检查并固化目标阈值` | `vitest.config.ts` 阈值、`scripts/coverage-tools.mjs` + `.d.mts`、`package.json` 覆盖率脚本、`tests/unit/scripts/coverage-tools.test.ts` |
| `f722ece` | `test(coverage): 补充七类优先领域与边界覆盖用例` | 7 个新增单测文件、1 个新增包验收文件、15 个既有测试文件追加、7 个测试宿主 |
| 本报告提交（分支 tip） | `docs(reports): 添加 E02 测试覆盖率交付报告` | `docs/superpowers/reports/E02-report.md` |

## 十二、状态

`READY_FOR_REVIEW`
