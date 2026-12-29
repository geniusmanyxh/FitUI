# E04 交付报告 — 国际化体系

## 1. 任务信息

| 项 | 值 |
| --- | --- |
| 任务编号 | E04（Alpha.3） |
| 分支 | `fit2/e04-i18n` |
| Worktree | `F:/CodeSpace/FitUI/.worktrees/e04` |
| Base SHA | `85409e8`（`fit2/e00-integration` 验收 tip） |
| 最终代码 SHA | `76c364e`（实现 `6130b14` + 文档 `76c364e`；报告提交紧随其后） |
| 状态 | `READY_FOR_REVIEW` |

## 2. 原始问题与复现

`FitConfigProvider.locale` 已能传递语言标记，但组件文案与 ARIA 标签大量硬编码中文，切换
`locale` 不生效；AI 包没有独立语言配置入口，强制依赖 Core 才能切换语言。

**复现**：在 `FitConfigProvider` 上设置 `locale="en-US"`，Pagination 仍显示「共 N 条」、
「上一页」，Table 空态仍为「暂无数据」，Dialog 按钮仍为「取消/确定」，Input 清空/密码按钮
仍为中文 `aria-label`；AI 组件在无 Core Provider 时无法配置语言。

**TDD 红证据**：先写 7 个新测试文件（UI/AI 字典、Provider、组件、Core 互操作），执行
`pnpm exec vitest run packages/ui/src/locale packages/ai/src/locale tests/unit/i18n`，
7 个测试文件全部因缺少 `locale` 模块失败（`Test Files 7 failed (7)`，`EXIT: 1`）。
日志归档：`gate-logs/e04-tdd-red.log`。

## 3. 根因

- 组件文案、占位符、校验错误与 ARIA 标签直接写死在 SFC / `validate.ts` / `loading/directive.ts`，
  没有统一字典与响应式读取入口。
- `FitConfigProvider` 只透传 `locale` 字符串，没有类型化字典与 `useLocale()` 消费层。
- AI 包独立于 Core，缺少自己的语言 Provider 与字典；`CONFIG_CONTEXT_KEY` 使用
  `Symbol('fit-config-context')`，UI/AI 各自打包后注入键不同，无法跨包共享配置上下文。
- 英文文案普遍更长，分页、Dialog/Drawer footer、CodeBlock 头部与 AI「新消息」按钮缺少换行/
  不截断保护。

## 4. 改动范围

### 核心字典与上下文

- 新增 `packages/ui/src/locale/messages.ts`：`FitLocale`（`zh-CN` / `en-US`）、
  `FitLocaleMessages` 及 19 个组件分组类型、`zhCNLocaleMessages`、`enUSLocaleMessages`、
  `fitLocaleMessages`、`resolveFitLocale`、`getFitLocaleMessages`；仅识别 `zh-CN` / `en-US`，
  其余回退 `zh-CN`。
- 新增 `packages/ui/src/locale/index.ts`：`useLocale()` 返回 `{ locale, messages }`（均为
  `ComputedRef`），读取 `FitConfigProvider` 注入的 `locale`。
- `packages/ui/src/config-provider/index.ts` 导出 `useLocale`、字典与解析函数；`types.ts`
  re-export 全部 locale 类型（根入口 `@geniusmanyxh/fit-ui` 经 `export type *` 获得）。
- `packages/composables/src/keys.ts`：`CONFIG_CONTEXT_KEY` 改为
  `Symbol.for('fit-config-context')`，UI/AI 各自打包后共享同一注入键。

### UI 组件接入

- 文案/ARIA 接入：Pagination、Table、Select、Form/FormItem、Dialog、Drawer、Empty、Loading
  （`spinner.vue` + `vLoading` 指令）、Alert、Message、Notification、Tag、Input、InputNumber、
  Tabs、Menu、Progress、Breadcrumb、CodeBlock。
- 所有 locale 驱动默认 props 改为 `= undefined` 并在 computed 中回退字典；显式 props（含空串）
  优先。`FitFormItem` 记录校验错误来源（内置 / 显式 `rule.message` / validator 默认 / validator
  自定义），语言切换时内置规则与 `validator-default` 文案响应式重算；显式 `rule.message` 与
  自定义 validator 文案保持原文。`validateRule(rule, value, messages?)` 新增可选字典参数。
- 长文案 CSS 防护：Pagination `flex-wrap`；Dialog/Drawer footer `flex-wrap` 与按钮换行；
  CodeBlock 头部操作 `flex: none` 与反馈 `nowrap`；AI BubbleList「新消息」按钮自适应宽度/
  高度。

### AI 独立语言配置

- 新增 `packages/ai/src/locale/messages.ts`（`FitAiLocale`、`FitAiLocaleMessages`、
  `zhCNAiLocaleMessages`、`enUSAiLocaleMessages`、`fitAiLocaleMessages`、
  `resolveFitAiLocale`、`getFitAiLocaleMessages`）、`types.ts`、`config-provider.vue`
  （`FitAiConfigProvider`，Vapor SFC，继承上层配置并仅覆盖 `locale`）、`index.ts`
  （`useFitAiLocale`、字典 API、Provider 导出）。
- AI 组件接入：Bubble、BubbleList、Chat、Markdown、Prompts、Sender。
- `FitAiConfigProvider` 从 `@geniusmanyxh/fit-ai/chat` 与根入口 `@geniusmanyxh/fit-ai` 导出；
  `useFitAiLocale` 从 `/chat` 导出；类型从根入口与 `/chat` 导出。AI 源码不导入 Core。

### 示例、文档与测试

- 新增示例：`packages/ui/src/config-provider/examples/locale.vue`、
  `packages/ai/src/chat/examples/locale.vue`；更新 `component.meta.ts` 与生成产物
  （`packages/ui/src/generated/*`、`packages/ai/src/generated/*`、`packages/ai/src/index.ts`、
  `full.ts`）。
- 新增文档：`apps/docs/guide/i18n.md` 与侧边栏入口；更新 `config-provider.md` 及 18 个组件文档、
  7 个 AI 文档（含 `installation.md` 的独立语言配置与跨包共存说明）。
- 新增单测：`packages/ui/src/locale/__tests__/`（字典 6、Provider 5、组件 22）、
  `packages/ai/src/locale/__tests__/`（字典 6、Provider 5、组件 7）、
  `tests/unit/i18n/ai-core-interop.test.ts`（4）；更新
  `tests/unit/vite-plugin/vapor-plugin.test.ts` 的 AI full 白名单断言。
- 新增浏览器测试：`tests/e2e/components/e04-i18n.spec.ts`（8 用例，覆盖中英文、运行时切换、
  嵌套 Provider、`fr-FR` 回退、显式 props 优先、表单错误重算、长文案布局、axe、AI 独立配置）。
- 视觉基线：`tests/visual/__snapshots__/visual-chromium/playground-{light,dark}.png` 因
  playground 首页新增两个示例链接而更新（高度 3617 → 3681，diff 仅新增
  `core/config-provider/locale` 与 `ai/chat/locale` 两行）。

## 5. 公共 API 与兼容影响

### 新增公开 API

- `@geniusmanyxh/fit-ui/config-provider`：`useLocale`、`fitLocaleMessages`、
  `getFitLocaleMessages`、`resolveFitLocale`、`zhCNLocaleMessages`、`enUSLocaleMessages`、
  `FitLocaleContext`。
- `@geniusmanyxh/fit-ui` 根入口：经 `config-provider/types.ts` 导出 `FitLocale`、
  `FitLocaleMessages` 及各组件文案分组类型。
- `@geniusmanyxh/fit-ai/chat`：`FitAiConfigProvider`、`useFitAiLocale`、
  `FitAiConfigProviderProps`、`FitAiLocale`、`FitAiLocaleMessages`；根入口导出
  `FitAiConfigProvider` 与上述类型。
- `@geniusmanyxh/fit-ui/form`：`validateRule(rule, value, messages?)` 新增可选第三参数，
  缺省 zh-CN 字典；旧调用完全兼容。

### 兼容性

- 默认语言保持 `zh-CN`，既有中文默认文案逐字保留（单测逐项断言）；显式 props 优先，空串也
  按显式值处理。
- `FitConfigProvider.locale` 类型保持 `string`；未识别语言回退 `zh-CN`，嵌套 Provider 显式
  未知语言不回退外层。
- 组件 SFC 默认值由字面量改为 `undefined` + 字典回退，运行时默认行为不变；`check:api` 0 差异。
- AI 包仍不依赖 Core 运行时；同时安装 Core 时，`FitAiConfigProvider` 可继承主题/尺寸/品牌色/
  Teleport 配置，Core `FitConfigProvider` 也可直接为 AI 组件提供语言。
- 无新增依赖、无锁文件变更、无版本变更；未推送/发布/合并。

## 6. 测试命令、结果与退出码

| 命令 | 结果 | 退出码 |
| --- | --- | --- |
| `pnpm test:unit` | 91 文件 / 1286 用例全部通过（47.74s） | 0 |
| `pnpm test:coverage` | 91 文件 / 1286 用例通过；覆盖率阈值通过；公共工具 13/13（100%）PASS | 0 |
| `pnpm test:package` | 11 文件 / 93 用例通过（62.91s） | 0 |
| `pnpm test:treeshake` | 6 文件 / 37 用例通过（97.98s） | 0 |
| `pnpm test:consumer` | types / styles / examples / size-audit 全部通过（115.5s） | 0 |
| `pnpm docs:build` | VitePress 构建成功（3.72s） | 0 |
| `pnpm --filter @fit-apps/docs check:api` | 35 组件，缺页 0，差异 0 | 0 |
| `pnpm --filter @fit-apps/docs check:coverage` | 35/35 covered，pending 0，missing 0 | 0 |
| `pnpm build` | UI 35 入口 + AI 6 入口构建成功 | 0 |
| `pnpm lint` | 0 warnings / 0 errors | 0 |
| `pnpm format:check` | All matched files use the correct format | 0 |
| `pnpm typecheck` | `vue-tsc --noEmit` 通过 | 0 |
| `git diff --check` | 无空白错误 | 0 |
| `pnpm test:visual` | 59 passed（更新基线后复跑） | 0 |
| `pnpm test:a11y` | 294 passed（3.1m） | 0 |
| E04 e2e（chromium-desktop-1440 + mobile-390） | 16 passed（8 + 8） | 0 |
| 既有 e2e（components + ai，desktop-1440） | 168 passed（2.3m） | 0 |
| 既有移动端 e2e（q04-mobile，mobile-390） | 12 passed | 0 |
| TDD 红证据（`gate-logs/e04-tdd-red.log`） | 7 测试文件失败（缺少 locale 模块） | 1 |

## 7. 浏览器验证与截图

使用 Playwright Chromium 在 `chromium-desktop-1440` 与 `chromium-mobile-390` 验证
`/demo/core/config-provider/locale` 与 `/demo/ai/chat/locale`：

- 默认 zh-CN 文案与 ARIA 标签；切换 en-US 后分页、表格、选择器、表单校验、Dialog/Drawer、
  Empty、Loading、Input/InputNumber、Tabs、Menu、Progress、Breadcrumb、CodeBlock、Alert、Tag
  全部更新；显式长文案（Dialog 取消/确认）保持显式值优先。
- 嵌套 Provider 隔离（内层 en-US / zh-CN 切换不影响外层）；`fr-FR` 回退 zh-CN。
- 表单校验错误在语言切换后响应式重算（无需重新校验）。
- 长文案布局：分页、Dialog footer 长按钮、CodeBlock 头部、AI Sender 与 Chat 容器无溢出，
  关键操作在 390px 视口可见且不被裁剪。
- axe-core：核心与 AI 页面中英文均无 serious/critical 违规。
- 文档预览：`/guide/i18n` 与 `/components/config-provider` 渲染正常。

截图（`~/.capy/work/e04/`）：

- `core-zh-desktop.png`、`core-en-desktop.png`、`core-en-mobile.png`
- `ai-zh-desktop.png`、`ai-en-desktop.png`、`ai-en-mobile.png`
- `docs-i18n-guide.png`、`docs-config-provider.png`

## 8. 性能与体积变化

- 未新增依赖、未改锁文件；新增字典为静态对象与少量插值函数，`useLocale` / `useFitAiLocale`
  使用 `computed` 缓存，无额外监听器/定时器/全局状态。
- `pnpm test:treeshake` 37 用例通过（含 AI 隔离：仅 Core 单组件零 AI 残留、仅 AI Bubble 不含
  Core 与其余 AI 组件）；`pnpm test:consumer` 的 size-audit 通过。
- 构建产物验证：UI 与 AI dist 均含 `Symbol.for("fit-config-context")`；AI dist 声明无
  `@fit-internal/` 导入、无 `@geniusmanyxh/fit-ui` 导入。
- CSS 仅增加换行/不截断规则，未引入动画或布局查询；视觉基线仅因 playground 新增示例链接变化。
- 未做独立 bundle 体积前后对比（无基线采集要求）；字典体积为固定小对象。

## 9. 两轮评审发现与修复

### 第一轮（功能与实现自查）

1. **内联 Drawer 定位**：locale 示例中 `FitDrawer :teleport="false"` 缺少定位父级，绝对定位
   会覆盖视口；新增 `.i18n-example__block--drawer`（`position: relative` + `min-height`）。
2. **内联 Dialog 长按钮裁剪**：默认 `top="15vh"` 使面板下移，在 260px 演示块内被
   `overflow: hidden` 裁剪；示例改为 `top="0"`、`min-height: 300px`，并加强 e2e 断言检查
   面板与按钮均在演示块边界内。
3. **AI 示例 Markdown 代码块未解析**：模板属性中的字面 `\n` 不是换行；改为脚本常量
   `markdownContent` 并 `:content` 绑定。
4. **文档代码块检查失败**：`chat.md` 根入口值导入缺少 `/style`；改为子路径导入 + 注释说明
   根入口需显式引入全量样式。
5. **类型检查**：Provider 测试 `app.mount(host) as NestedVm` 不满足重叠断言；改为
   `as unknown as NestedVm`。
6. **e2e 选择器**：filterable Select 选中值在 input 而非 `.fit-select__label`；空态文案在
   `.fit-select__empty` 而非 listbox 内；AI Chat 默认 `loading=false` 显示发送按钮而非停止
   按钮；Markdown 解析器将 `js` 归一为 `javascript`；均已修正断言。
7. **视觉基线**：新增两个示例链接使 playground 首页高度 +64px；以 diff 证据确认仅新增链接后
   更新 `playground-{light,dark}.png`。

### 第二轮（需求符合性与边界复核）

1. 逐项核对验收清单：类型化字典（zh-CN/en-US 键结构一致、默认 zh-CN）、嵌套/运行时切换、
   显式 props 优先、未知语言回退、覆盖清单全部组件/文案/ARIA、AI 独立配置、中英文/长文案/
   切换/读屏测试与真实浏览器验证均满足。
2. 复核所有组件默认值改为 `= undefined` 后均使用 `??` 回退字典，显式空串仍优先；`FitFormItem`
   错误来源分类确保内置规则与 validator 默认文案随语言重算，显式 `rule.message` 与自定义
   validator 文案保持原文。
3. 复核 `vLoading` 指令动态创建 spinner 并在 locale 变化时更新 `aria-label`，卸载清理不变。
4. 复核 AI 包无 Core 导入、`FitAiConfigProvider` 继承/覆盖逻辑与 `CONFIG_CONTEXT_KEY` 全局
   Symbol 互操作；`declarations.test.ts`、`ai-isolation`、`ai-core-interop` 均通过。
5. 扫描剩余中文：仅剩开发期告警/错误与组件元数据描述，不属于用户界面文案；无需改动。
6. 复核文档 `check:api` 0 差异、`check:coverage` 35/35、docs build 通过；无新增阻塞问题。

## 10. 剩余风险

- 本机仅安装 Chromium，Firefox/WebKit 未运行；完整跨浏览器 e2e 矩阵需在具备浏览器的环境补跑。
- 全量 `pnpm test:e2e` 未跑全矩阵；已跑新增 E04 用例（desktop/mobile）、既有 components + AI
  desktop 与移动端 q04 专项。
- 语言解析严格匹配 `zh-CN` / `en-US`，其他语言标记（含 `zh-TW`、`en-GB`）按设计回退
  `zh-CN`；后续扩展语言需同步字典类型与测试。
- 表单显式 `rule.message` 与自定义 validator 返回文案不随语言切换翻译（按设计保持原文）。
- `FitAiConfigProvider` 仅提供 `locale` prop；独立使用时主题/尺寸走默认或继承上层，不创建
  独立主题状态。
- 视觉基线已因新增示例链接更新；若 Captain 要求保持旧基线，需要调整 playground 首页示例
  展示策略（当前按既有自动发现机制新增链接）。

## 11. 提交列表

- `6130b14` `feat(i18n): 接入中英文类型化文案字典与语言配置`
- `76c364e` `docs(i18n): 补充国际化指南与组件文档`
- 本报告提交紧随其后（`docs(reports): 归档 E04 国际化体系交付报告`）

## 12. 状态

`READY_FOR_REVIEW`
