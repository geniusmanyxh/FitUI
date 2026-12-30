# A06 交付报告 — FitAiThinking / FitAiToolCall（Beta.3）

## 一、任务信息与状态

| 项目 | 内容 |
| --- | --- |
| 任务 ID | A06（Beta.3 AI 组件体系升级，P2） |
| 分支 | `fit2/a06-ai-thinking-toolcall` |
| worktree | `.worktrees/a06`（`F:/CodeSpace/FitUI/.worktrees/a06`） |
| base SHA | `df2432ad5a972e88b00f683e0a85387058248823`（`fit2/beta3-integration` tip，含 A04/A05 合并与评审） |
| 最终代码 SHA | `9c2125c59cbace6099304b7159eeb5300eb96d99`（报告与 gate-logs 提交紧随其后，最终 HEAD 以 `git log -1` 为准） |
| 状态 | **READY_FOR_REVIEW** |

**原始问题与复现**：Beta.3 方案 §7.2 与 ADR-012 §4 A06 要求新增两个 P2 AI 过程展示组件：
`FitAiThinking`（展示业务提供的公开进度与摘要，不请求模型、不暴露隐藏推理内容）与
`FitAiToolCall`（工具调用状态及结果展示）。任务开始前 `packages/ai/src/` 仅有既有 6 组件与
A04/A05 新增 6 组件，两个新目录、locale 文案、文档页、示例、生成产物、package exports、
e2e/视觉/a11y 用例与计数断言均缺失。按 TDD 先写 2 个单测文件（共 20 用例）后执行
`pnpm exec vitest run packages/ai/src/thinking/__tests__/thinking.test.ts packages/ai/src/tool-call/__tests__/tool-call.test.ts`，
2 个测试文件全部因 `Failed to resolve import "../thinking.vue"` / `"../tool-call.vue"` 失败
（2 failed，exit 1，证据 `gate-logs/a06-tdd-red.log`）。

**根因**：A06 契约尚未实现；不存在两个组件的 SFC/类型/样式/示例/元数据、locale 字典扩展、
生成器产物、文档页与消费侧计数同步。本次按 ADR-012 §3/§4 A06 与 `docs/superpowers/tasks/A06.md`
完整落地并验证。

## 二、交付清单

两个组件目录均遵循既有模板：`<dir>.vue`（`<script setup lang="ts" vapor>`）、`types.ts`、
`component.meta.ts`、`index.ts`、`style/index.css`、`examples/*.vue`、`__tests__/`。

| 组件 | 目录 | 子路径 | category | docs | 示例 | 单测 |
| --- | --- | --- | --- | --- | --- | --- |
| FitAiThinking | `packages/ai/src/thinking/` | `./thinking` | `feedback` | `ai/thinking` | `basic` / `steps` / `collapsible` / `slots` | `thinking.test.ts`（10） |
| FitAiToolCall | `packages/ai/src/tool-call/` | `./tool-call` | `data` | `ai/tool-call` | `basic` / `status` / `collapsible` / `slots` | `tool-call.test.ts`（10） |

配套交付：

- **locale 文案**：`packages/ai/src/locale/messages.ts` 新增
  `FitAiThinkingLocaleMessages`（title / status / duration(ms)）与
  `FitAiToolCallLocaleMessages`（label(name) / status / arguments / result / error / retry），
  并入 `FitAiLocaleMessages`（新增 `thinking` / `toolCall` 分组）及 zh-CN / en-US 字典；
  未改 `locale/index.ts`（不在任务卡允许路径，与 A04/A05 先例一致）。
- **生成与构建产物**：运行 `node internal/generators/bin/generate.mjs ai` 与 `pnpm build:ai`
  同步 `packages/ai/src/{index.ts,full.ts,style.ts,generated/{manifest.json,docs-nav.json,examples.json,whitelist.ts}}`、
  `packages/ai/package.json`（`./thinking`、`./thinking/style.css`、`./tool-call`、`./tool-call/style.css`
  及 `publishConfig.exports`）；resolver/vite 为 manifest/whitelist 驱动无需手改。
  AI 组件入口 12 → 14；公开示例 164 → 172（+8）。
- **文档页**：`apps/docs/ai/thinking.md`、`apps/docs/ai/tool-call.md`
  （DemoFrame 示例 + Props/Events/Slots/Exposes 表 + CSS Variables + 无障碍 + Vapor 说明 + 源码链接）。
- **画廊分片**：`tests/fixtures/component-gallery/src/sections/a06.vue`（根 `data-testid="gallery-a06"`：
  Thinking done/running+steps/error/minimal 与 ToolCall success/error/running/pending 的明暗静态矩阵）；
  `tests/fixtures/component-gallery/src/app.vue` 接线 2 行（见第十一节，供 Lead 复核）。
- **浏览器验收**：`tests/e2e/components/a06.spec.ts`（10 用例 × 4 Chromium 视口 = 40）、
  `tests/accessibility/components/a06.spec.ts`（19 用例：8 演示 × 明暗 axe + 语义断言 + 画廊明暗）、
  `tests/visual/components/a06.spec.ts`（画廊分片明暗基准 `a06-light.png` / `a06-dark.png`）。
- **计数同步**：见第五节。
- **报告与日志**：本报告 + `gate-logs/a06-*.log`（`git add -f` 入库）+ `gate-logs/a06-build-ai-run{1,2}.sha`。

## 三、公开 API 与兼容性影响

### 新增公开组件与类型

- `FitAiThinking`（`@geniusmanyxh/fit-ai/thinking` 与根入口）：类型
  `FitAiThinkingStatus = 'pending' | 'running' | 'done' | 'error'`、
  `FitAiThinkingStep { id: string; label: string; status?: FitAiThinkingStatus }`、
  `FitAiThinkingProps { title?: string; content?: string; steps?: FitAiThinkingStep[]; status?: FitAiThinkingStatus; open?: boolean; duration?: number }`；
  事件 `update:open`（`boolean`）、`toggle`（`boolean`）；插槽 `title`、`default`、`status`。
- `FitAiToolCall`（`@geniusmanyxh/fit-ai/tool-call` 与根入口）：类型
  `FitAiToolCallStatus = 'pending' | 'running' | 'success' | 'error'`、
  `FitAiToolCallProps { name: string; title?: string; status?: FitAiToolCallStatus; arguments?: string; result?: string; error?: string; open?: boolean }`；
  事件 `update:open`（`boolean`）、`toggle`（`boolean`）、`retry`（无载荷）；插槽 `icon`、`arguments`、`result`、`actions`。

### 新增可选 API / 设计细节清单

- **既有 AI 组件公开 API 变更 0 项**：未改既有组件源码，未改名/删除任何 props/events/slots/exposes/类型字段；
  `locale/messages.ts` 仅向 `FitAiLocaleMessages` 追加 `thinking` / `toolCall` 分组（向后兼容）。
- **FitAiThinking**：
  - `status` 默认 `'done'`；`open` 未提供时 `running` 默认展开、其余状态默认收起；未受控点击后由内部状态接管
    （`innerOpen ?? status === 'running'`），用户接管后状态变化保持用户选择，未交互时 `running → done` 自动收起。
  - `toggle` 与 `update:open` 载荷均为新的展开布尔值 `(open: boolean)`（受控时同样 emit 意图，不自行改内部状态）。
  - 无 `content`/`steps` 且无 `default` 插槽时**最小渲染**：根节点 + 静态头部（标题、用时、状态指示）+ `role="status"`
    状态区；不渲染折叠按钮与面板（避免 `aria-controls` 指向不存在元素）。
  - 面板收起使用 `hidden` 属性保留 DOM，保证 `aria-controls` 始终有效；面板样式显式 `[hidden] { display: none }`。
  - `duration` 为毫秒；`0 → 用时 0 秒`，`1200 → 用时 1.2 秒`，`2000 → 用时 2 秒`（整数去尾零，en-US `Took 1.2s`）；
    负数 / `NaN` / `Infinity` 不展示。
  - 步骤 `status` 缺省继承组件 `status`；每步渲染状态图标（`aria-hidden`）、文案与状态文本（不只依赖颜色）。
  - 根节点 `<section :aria-label>` 取 `title` prop 或语言字典，不解析 `title` 插槽文本（与 Welcome 先例一致）。
  - 插槽作用域：`title` → `{ title, status, open }`；`status` → `{ status }`；
    `default` → `{ content?: string; steps: FitAiThinkingStep[]; status }`（替换默认摘要与步骤）。
- **FitAiToolCall**：
  - `status` 默认 `'pending'`；`open` 未提供时 `error` 默认展开、其余状态默认收起；受控/未受控语义同 Thinking。
  - `title` 缺省时主标题为 `name`；提供 `title` 且与 `name` 不同时同时展示等宽 `name` 标签（`title` 属性保留完整工具名，
    长名省略）；根节点 `aria-label` 始终取语言字典 `工具调用 <name>` / `Tool call <name>`。
  - 内置重试按钮仅在 `status === 'error'` 时渲染于头部操作区（`actions` 区域，面板折叠时仍可见），点击 emit
    `retry`（无载荷）；`actions` 插槽暴露的 `retry()` 在非 error 状态调用被守卫、不触发事件。
  - 无参数/结果/错误且无 `arguments`/`result` 插槽时最小渲染（静态头部 + 状态区；error 时仍渲染重试按钮），
    不渲染折叠按钮与面板。
  - 参数/结果/错误使用 `<pre class="fit-ai-tool-call__code" tabindex="0"><code>` 纯文本渲染；
    `max-height: 240px`（组件内部变量 `--_fit-ai-tool-call-code-max-height`）+ `overflow: auto` 滚动，`pre-wrap` 换行不破版；
    区块标签为 `参数` / `结果` / `错误`（en-US `Arguments` / `Result` / `Error`）。
  - **插槽作用域使用 `toolName` 而非 `name`**：Vapor 模板中 `<slot name="icon" :name="name">` 的动态 `:name`
    会覆盖静态插槽名（实测插槽无法命中），故统一改名为 `toolName`，避免与插槽 `name` 属性冲突。
    作用域：`icon` → `{ status, toolName }`；`arguments` → `{ arguments?, toolName }`；
    `result` → `{ result?, status, toolName }`；`actions` → `{ status, toolName, retry }`。
  - `arguments` / `result` 插槽存在但对应文本为空时仍渲染该区块；错误区块无插槽（始终默认纯文本渲染）。
- 类型兼容性：新组件公共类型不引用内部包（`declaration-consumer.ts` 正负断言与 tarball 消费验证通过）。
- 依赖/锁文件/workspace catalog：零变更；未改 `tests/perf/*` 基线或门槛。

## 四、关键实现决策

1. **FitAiThinking**：受控 `open` + 内部 `innerOpen` 回退（不使用 `defineModel()`，规避 Vapor 陷阱 1）；
   `resolvedTitle` / `resolvedStatus` / `resolvedSteps` / `durationText` 全部经 `computed` 派生；
   面板 id 用模块级计数器 `thinkingSeed` 生成（禁实例 UID）；`hasBody` 决定是否渲染折叠按钮与面板。
2. **FitAiToolCall**：`arguments` 为保留字，解构时重命名 `arguments: args = undefined`；
   `hasArguments` / `hasResult` / `hasError` 判断非空文本，`showArguments` / `showResult` 兼容空文本插槽；
   面板 id 用模块级计数器 `toolCallSeed`；重试按钮与 `actions` 插槽共用头部操作区（按钮不嵌套在折叠按钮内）。
3. **默认展开策略**：Thinking `running` 展开、其余收起；ToolCall `error` 展开、其余收起；
   两者均在未提供 `open` 时生效，用户点击后内部接管，状态自动联动仅发生在用户未交互时。
4. **i18n**：全部默认标题/状态/区块标签/重试/用时与 `aria-label` 来自 `useFitAiLocale()`（zh-CN + en-US），
   运行时切换 `FitAiConfigProvider` locale 响应式更新；显式 `title` 覆盖优先于字典。
5. **样式与主题**：两组件 CSS 仅引用语义 tokens / 设计令牌（颜色、间距、控件高度、圆角、字号行高、代码字体、动效、
   焦点环、状态层），无硬编码色值；含 `transition`/`animation` 的组件均提供 `prefers-reduced-motion: reduce` 降级块
   （关闭旋转动画与过渡）；无 `data-fit-theme` 覆盖；390px 视口无横向溢出（e2e 断言）。
6. **Vapor 与清理**：两组件均为 `<script setup lang="ts" vapor>`，无 `h()` / VNode / `getCurrentInstance()` /
   `v-html` / `defineModel()` / VDOM 互操作；参数/结果/错误/摘要/步骤均为纯文本插值渲染（无 HTML 注入）；
   无计时器、无监听器、无异步任务，单测以假计时器断言计时器数为 0；不发起任何网络请求（单测 spy `fetch` 断言）。

## 五、计数同步清单

| 文件 | 同步内容 |
| --- | --- |
| `tests/unit/vite-plugin/vapor-plugin.test.ts` | 自动导入插件新增 `FitAiThinking` / `FitAiToolCall` 子路径 import 断言；`FitAiResolver` 新增两组件解析断言；AI full 名称列表 13 → 15（按生成顺序插入 `FitAiThinking` / `FitAiToolCall`）、`install` 调用次数 13 → 15、新增两组件 `toBeDefined` 断言 |
| `tests/package/style-deps.test.ts` | AI 组件数 12 → 14；新增 `thinking` / `tool-call` 的 `direct: []` 与 `styles` 仅自身断言；用例标题同步 |
| `tests/consumer/styles.test.ts` | 标题与断言 53 → 55 组（UI 41 + AI 14）；AI 组件数 12 → 14；全量 AI 样式 marker 增加 `.fit-ai-thinking` / `.fit-ai-tool-call` |
| `tests/treeshake/style-consumption.test.ts` | 两个用例名与断言 53 → 55；`aiGraph.components` 12 → 14 |
| `tests/treeshake/ai-isolation.test.ts` | 场景 B 排除列表 JS/CSS 增加 `fit-ai-thinking` / `fit-ai-tool-call`（及 `.fit-ai-*` 样式） |
| `tests/package/example-source.test.ts` | `AI_DIRS` 从 12 个扩展到全部 14 个 AI 组件目录（+ `thinking` / `tool-call`） |
| `tests/package/declaration-consumer.ts` | `AI_REGRESSION` 新增 5 个公开类型导入（`FitAiThinkingProps` / `FitAiThinkingStatus` / `FitAiThinkingStep` / `FitAiToolCallProps` / `FitAiToolCallStatus`）、合法用例与 4 个 `@ts-expect-error` 负向断言（非法思考状态、缺 label 步骤、缺 name、非法工具调用状态）；`AI_APP` 模板渲染两新组件 |

**经 grep 核实无需改动的计数测试**：`tests/package/tarball.test.ts`（仅夹具与 `FitAiChat` 探针，无组件总数）、
`tests/package/generator.test.ts`（仅夹具 3 组件）、`tests/package/examples.test.ts`（下界 `>=105` 自动发现，
实际公开示例 172）、`tests/package/public-surface.test.ts`（manifest 驱动自动覆盖）、
`tests/consumer/browser.test.ts` 与 `tests/treeshake/style-browser.test.ts`（仅 AI Chat 场景与 chat 样式 marker）。
公开示例 164 → 172（+8）；视觉基准新增 2（`a06-light.png` / `a06-dark.png`）并更新受影响整页基准 4 个。

## 六、视觉基准更新证据

| 基准 | 更新前（首跑失败） | 更新后结果 | 说明 |
| --- | --- | --- | --- |
| `a06-light.png` / `a06-dark.png` | 不存在（`--update-snapshots=missing` 生成 2 passed） | 新增；裸跑 2 passed | 仅新增本组件基准（`gallery-a06` locator 截图，threshold 0） |
| `gallery-light.png` / `gallery-dark.png` | 首跑：expected 1440×20702，received 1440×22036（+1334px）；暗色 1,879,532 像素差异（ratio 0.06）；亮色因尺寸不同仅报告尺寸差异 | `--update-snapshots` 重生成后裸跑 2 passed | A06 分片接入 `app.vue` 导致整页增长 1334px |
| `playground-light.png` / `playground-dark.png` | 首跑：expected 1440×5505，received 1440×5761（+256px）；暗色 366,771 像素差异（ratio 0.05）；亮色因尺寸不同仅报告尺寸差异 | `--update-snapshots` 重生成后裸跑 2 passed | 8 个新示例链接 ×32px = 256px，符合 ADR-010 先例 |

证据日志：`gate-logs/a06-visual-baseline-diff.log`（首跑像素 diff）、
`a06-visual-baseline-update.log`（重生成 4 基准 + 5 passed）、`a06-visual-new.log`（新基准生成）、
`a06-visual.log`（最终裸跑 7 passed：a06 2 + gallery 2 + theme-baseline 3，含明暗差异像素 8,295,840 > 0）。
未触碰其他任何既有基准。

## 七、门禁命令与结果（实际执行，均在最终源码状态复跑）

| 门禁 | 命令 | 结果 | 退出码 | 日志 |
| --- | --- | --- | --- | --- |
| TDD 红灯 | `pnpm exec vitest run packages/ai/src/{thinking,tool-call}/__tests__/*.test.ts`（实现前） | 2 failed（缺组件文件） | 1 | `gate-logs/a06-tdd-red.log` |
| Lint | `pnpm lint` | 0 warnings / 0 errors（1057 文件） | 0 | `a06-lint.log` |
| Format | `pnpm format:check` | 1269 文件全部合规 | 0 | `a06-format-check.log` |
| Typecheck | `pnpm typecheck` | vue-tsc 0 errors | 0 | `a06-typecheck.log` |
| 单测 | `pnpm test:unit` | 136 文件 / 1958 用例全过（74.58s） | 0 | `a06-test-unit.log` |
| 覆盖率 | `pnpm test:coverage` | 136/1958 全过；All files Statements 98.37 / Branches 94.21 / Functions 98.95 / Lines 99.55；新组件 Lines 100%，Branches thinking 96.66 / tool-call 97.14；公共工具 13/13（100%）PASS | 0 | `a06-test-coverage.log` |
| UI 构建 | `pnpm build:ui` | 41 个组件入口构建完成 | 0 | `a06-build-ui.log` |
| AI 构建 | `pnpm build:ai` ×2 | 14 个组件入口；两次产物 SHA-256 清单（125 文件）diff 为空（幂等） | 0 | `a06-build-ai.log`、`a06-build-ai-second.log`、`a06-build-ai-run{1,2}.sha` |
| 包测试 | `FIT_CONSUMER_CACHE_DIR=…/fitui-a06-cache pnpm test:package` | 11 文件 / 93 用例全过（70.45s） | 0 | `a06-test-package.log` |
| Tree-shake | `FIT_CONSUMER_CACHE_DIR=…/fitui-a06-cache pnpm test:treeshake`（与 package 串行） | 6 文件 / 37 用例全过（106.34s） | 0 | `a06-test-treeshake.log` |
| 消费测试 | `FIT_CONSUMER_CACHE_DIR=…/fitui-a06-cache pnpm test:consumer` | 四段全过：types 3 文件/10、styles 4 文件/14、examples 1 文件/4（公开示例 172）、size-audit 1 文件/8（合计 9 文件/36 用例，132.6s） | 0 | `a06-test-consumer.log` |
| 文档构建 | `pnpm docs:build` | 构建完成 6.69s | 0 | `a06-docs-build.log` |
| 文档 API | `pnpm --filter @fit-apps/docs check:api` | 合计 41 组件，缺页 0，差异 0 条 | 0 | `a06-docs-check-api.log` |
| 文档覆盖 | `pnpm --filter @fit-apps/docs check:coverage` | 35 目录：covered 35 / pending 0 / missing 0 | 0 | `a06-docs-check-coverage.log` |
| 定向 e2e | `FIT_TEST_PORT=5452 FIT_GALLERY_TEST_PORT=5462 pnpm test:e2e:chromium tests/e2e/components/a06.spec.ts` | 10 用例 × 4 Chromium 视口 = 40 passed（36.5s） | 0 | `a06-e2e.log` |
| 文档 e2e | `FIT_TEST_PORT=5452 FIT_GALLERY_TEST_PORT=5462 FIT_DOCS_PREVIEW_PORT=5401 pnpm test:e2e:chromium tests/e2e/docs/docs.spec.ts tests/e2e/docs/d04.spec.ts` | 56 passed（2.2m，含 AI 总览、14 个 AI 文档页 nav 链接可达与搜索隔离） | 0 | `a06-e2e-docs.log` |
| 画廊 e2e | `FIT_TEST_PORT=5452 FIT_GALLERY_TEST_PORT=5462 pnpm test:e2e:chromium tests/e2e/components/gallery.spec.ts` | 8 用例 × 4 视口 = 32 passed（47.1s） | 0 | `a06-e2e-gallery.log` |
| 无障碍 | `FIT_TEST_PORT=5452 FIT_GALLERY_TEST_PORT=5462 pnpm test:a11y tests/accessibility/components/a06.spec.ts` | 19 passed（51.3s；8 演示 × 明暗 axe 零 serious/critical + 语义断言 + 画廊明暗） | 0 | `a06-a11y.log` |
| 视觉 | `FIT_TEST_PORT=5452 FIT_GALLERY_TEST_PORT=5462 pnpm test:visual tests/visual/components/{a06,gallery}.spec.ts tests/visual/theme-baseline.spec.ts` | 7 passed（13.7s） | 0 | `a06-visual.log` |
| 性能 | `pnpm test:perf` | 6 文件 / 40 用例全过（10.8s；v2 基准跑通，无基线修改） | 0 | `a06-test-perf.log` |
| 性能场景 | `pnpm test:perf:scenarios` | 1 文件 / 3 用例全过（51.3s；既有 AI 场景通过，无基线修改） | 0 | `a06-test-perf-scenarios.log` |

说明：`test:package` / `test:treeshake` / `test:consumer` 严格串行，并设置独立
`FIT_CONSUMER_CACHE_DIR=C:/Users/16245/AppData/Local/Temp/fitui-a06-cache` 规避共享临时缓存竞争；
d04 既有 spec 按自身硬编码端口 5358 启动 docs preview（未修改既有 spec），`docs.spec.ts` 使用任务卡分配的
`FIT_DOCS_PREVIEW_PORT=5401`；运行前后 netstat 确认 5452/5462/5401/5160/5358/5335/5148 无 LISTENING 残留；
未在任务 worktree 内启动预览 dev server 与 Playwright 门禁并发。

## 八、浏览器验证与截图/视觉证据

- **e2e a06（Chromium desktop-1440 / laptop-1280 / tablet-768 / mobile-390）40 passed**：
  Thinking 覆盖默认标题/状态/用时、`aria-expanded`/`aria-controls` 与面板关联、受控折叠点击与键盘 Enter、
  running 默认展开与旋转指示器、最小渲染（无按钮/无面板）、steps 四状态图标与文案及缺省继承、
  `v-model:open` 外部控制与 status 切换（running/error/pending/done）、title/status/default 插槽内容替换；
  ToolCall 覆盖标题 + 工具名标签、状态 `role=status`/`aria-live`、参数/结果等宽纯文本与精确文本、
  `tabindex=0` 代码区、受控折叠点击与键盘 Enter、四种状态可访问文本、error 默认展开与错误区块、
  内置重试按钮 `retry` 事件累计、折叠后重试仍可见、长内容 `max-height: 240px` + `overflow: auto` 实际滚动、
  icon/arguments/result/actions 插槽与 `retry()` 回调、最小渲染；
  reduced-motion 模拟下两组件旋转动画 `animation-name: none`（默认非 none）；明暗主题计算色与 390px 无横向溢出。
- **a11y 19 passed**：8 个演示 × 明暗 axe 零 serious/critical；语义断言覆盖 Thinking 折叠按钮
  `aria-expanded`/`aria-controls` 与键盘、`role=status`/`aria-live=polite`、步骤 `ol/li` 与图标 `aria-hidden`、
  最小渲染无按钮；ToolCall 折叠按钮关联、代码区 `tabindex=0` 可聚焦、error 状态 live region、
  重试按钮可访问名称「重试」与键盘 Enter 触发；画廊 A06 分片明暗 axe 通过。
- **视觉 7 passed**：新增 `a06-light.png` / `a06-dark.png`（画廊分片 locator 截图，已人工查看确认明暗布局与状态色），
  更新并复验 `gallery-{light,dark}.png` 与 `playground-{light,dark}.png`；明暗差异像素 8,295,840 > 0。
- **回归**：docs e2e 56 passed（含 AI 总览、14 个 AI 文档页 nav 链接可达、搜索双侧互斥、分类隔离、安装页复制）；
  gallery e2e 32 passed（含主题切换/URL ?theme=dark/尺寸/图标/Divider 语义）。
- **截图路径**：`tests/visual/__snapshots__/visual-chromium/a06-light.png`、`a06-dark.png`
  （整页基准同目录 `gallery-*.png` / `playground-*.png`）。

## 九、性能与体积变化

- 未新增任何依赖、未改 `pnpm-lock.yaml` / `pnpm-workspace.yaml` / `tests/perf/*` 基线或门槛。
- `pnpm test:perf` 40 用例全过；`apps/benchmark/run.mjs` v2 场景跑通（结果写入被 `.gitignore` 忽略的
  `apps/benchmark/results`，未入库）。
- `pnpm test:perf:scenarios` 3 用例全过；既有 AI 场景实测：`ai-markdown-streaming` median 5.1ms / min 4.8ms /
  normalizedMin 1.92；`ai-bubble-list-100` 6 / 5.5 / 2.3913；`ai-bubble-list-500` 27.1 / 25.5 / 10.625；
  `ai-bubble-list-1000` 54.9 / 48.1 / 21.3478（均在既有回归断言内，基线未改）。
- 体积/摇树：`tests/treeshake` 37 用例与 `size-audit` 8 用例全过（仅 AI 子路径按需、Core 零 AI 残留、
  AI Bubble 场景新组件零残留、AI full 场景包含全部 14 组件且主题仅一次）；无阈值调整。
- 新组件独立目录、仅引入自身样式与 locale，不耦合既有 AI 组件运行时；`tests/package/style-deps.test.ts`
  验证 `thinking` / `tool-call` 的 `direct: []`、样式仅自身。

## 十、两轮自检发现与修复

**第一轮（任务卡 / ADR-012 逐项核对）**：
- 逐条核对两组件契约：类型字段、事件名称与载荷、插槽与 slot props、可折叠 `aria-expanded`/`aria-controls`/`hidden`、
  running 动效与 reduced-motion、steps 状态图标与文案、aria-live 状态播报、无 content/steps 最小渲染、
  duration 格式化与非法值忽略、工具调用四状态可访问文本、参数/结果/错误纯文本安全渲染（无 `v-html`）、
  长内容滚动折叠、错误重试与 `retry` 事件、纯文本注入防护、无网络请求、无计时器遗留、i18n zh-CN/en-US、
  明暗主题与窄容器、Vapor 规范与清理均落地并有单测 + e2e 证据；meta category/docs/examples/status、
  生成产物、package exports、文档两页、计数断言同步完整。
- 发现并修复：① Vapor 模板 `<slot name="icon" :name="name">` 中动态 `:name` 覆盖静态插槽名导致
  icon/arguments/result/actions 插槽不渲染，统一将工具调用插槽作用域的 `name` 改名为 `toolName`
  （同步类型文档、示例、单测与文档页）；② 单测未受控实例断言 `update:open` 时 `mountVapor` 仅在受控键
  或 `onUpdate:*` 存在时注入记录器，测试显式传入 `open: undefined` 保持未受控语义并记录事件；
  ③ `mountWithLocale` 外层包装的 `setProps` 不向内层组件透传非 locale 属性，i18n 测试改为逐状态独立挂载
  + 运行时 locale 切换验证；④ a11y 用例 `tool-call/status` 目标 testid 不存在，改用页面内可见的
  `tool-call-pending`；⑤ lint 报 `no-unsafe-optional-chaining`（2 处）与未使用导入，修正后 0 警告 0 错误；
  ⑥ 补充 actions 插槽 `retry()` 在非 error 状态被守卫的单测断言。
- 范围核验：`packages/ui`、`internal`、`pnpm-lock.yaml`、`pnpm-workspace.yaml`、`playwright.config.ts`、
  `tests/perf` diff 均为空；既有 AI 组件文件零改动；未修改 `TASKS.md`；未推送/合并/tag/部署。

**第二轮（门禁与浏览器复验）**：
- 浏览器门禁：e2e a06 40 passed、a11y 19 passed（8 演示明暗 axe 零 serious/critical）、docs e2e 56 passed、
  gallery e2e 32 passed；视觉首跑按预期失败并记录像素 diff（尺寸/像素数见第六节）→ 仅更新受影响 4 个整页基准
  并新增 a06 两基准 → 最终裸跑 7 passed。
- 最终状态复跑：lint/format/typecheck、test:unit 136/1958、test:coverage（阈值与公共工具 100% PASS）、
  build:ui、build:ai ×2 哈希幂等（125 文件）、test:package → test:treeshake 串行、test:consumer、
  docs:build、docs check:api 41/0/0、docs check:coverage 35/35、test:perf 40、test:perf:scenarios 3 全部通过；
  收工 netstat 确认 5452/5462/5401/5160/5358/5335/5148 无监听残留。

## 十一、剩余风险与偏差

1. **`app.vue` 接线**：按任务卡允许新增 A06 分片并接线，`tests/fixtures/component-gallery/src/app.vue` 精确 diff 为
   `+import A06Section from './sections/a06.vue'` 与模板 `+    <A06Section />`（2 行，A05Section 之后）；
   需 Lead 合并前复核（任务卡要求）。
2. **`locale/index.ts` 未导出新消息接口类型**：受允许路径限制仅修改 `locale/messages.ts`；
   `FitAiLocaleMessages` 结构已包含 `thinking` / `toolCall`，但对应消息接口未在 `locale/index.ts` 具名再导出
   （A04/A05 先例；该模块亦非包 exports 子路径）。如需对外暴露可另行追加。
3. **check:api 覆盖范围**：脚本仅遍历 `packages/ui/src/generated/manifest.json`（41 组件，0 差异）；
   两个 AI 文档页的 Props/Events/Slots/Exposes 表按源码人工核对一致，并由 `check:coverage` 35/35、
   docs e2e 的 AI 文档页可达性/导航验证覆盖。
4. **仅执行 Chromium 定向浏览器门禁**：按任务卡验收执行 Chromium 四视口 e2e/a11y/visual；未在 Firefox/WebKit
   跑 A06 新 spec（新 spec 未使用 Chromium 专属权限/API，供 Lead 全量 `test:e2e` 使用）。
5. **视觉基准为本机 Chromium 生成**：跨平台差异由既有 `maxDiffPixelRatio=0.002` 兜底；a06 基准按
   `gallery-a06` 分片 locator 截图，整页顺序变化不影响；gallery/playground 整页基准已按本次实际 diff 更新，
   后续任务接入分片/示例仍会按先例继续增长。
6. **最小渲染与 `aria-expanded`**：无 `content`/`steps`（Thinking）或无参数/结果/错误（ToolCall）时仅渲染静态头部与状态区，
   不渲染折叠按钮/面板（无 `aria-expanded`）；有内容时按钮始终带 `aria-expanded` 与有效 `aria-controls`。
   此设计已在文档与单测/e2e 明确。
7. **`toggle` 事件载荷**：契约为 `toggle` 未规定载荷，本实现与 `update:open` 一致 emit 新展开态 `(open: boolean)`；
   `retry` 无载荷。均已在文档 Events 表与报告列明。
8. **工具调用插槽作用域 `toolName`**：为避免 Vapor `<slot name>` 动态 `:name` 属性冲突，插槽作用域使用 `toolName`
   而非 `name`；已在文档 Slots 表与示例/单测中固定。
9. **d04 端口**：d04 既有 spec 硬编码其分配端口 5358；本次按任务卡使用 5401 跑 docs.spec，并在运行前后确认
   5358/5401 空闲、无残留（未修改既有 spec）。
10. **性能场景为单次空闲运行**：`test:perf` / `test:perf:scenarios` 通过且未改基线；如需跨机复测由 Lead/Q03 统一进行。

## 十二、提交记录与结论

提交链（`df2432a..HEAD`，Conventional Commits 中文）：

1. `9ccb390` `test(ai): 新增 FitAiThinking/FitAiToolCall 单元测试（TDD 先行，含红灯证据）`
2. `9252c69` `feat(ai): 实现 FitAiThinking/FitAiToolCall 纯 Vapor 组件并同步生成产物与计数断言`
3. `2caf162` `docs(ai): 新增 Thinking/ToolCall 文档页与画廊 A06 分片`
4. `9c2125c` `test(ai): 新增 A06 e2e/无障碍/视觉验收与明暗基准，更新受影响整页基准`
5. 本报告 + `gate-logs/a06-*.log` + 幂等哈希清单（紧随其后的
   `docs: 归档 A06 交付报告与门禁日志（两轮自检、基准更新证据与计数同步清单）` 提交）

**结论**：A06 契约、示例、文档、生成产物、计数断言、浏览器验收、视觉基准与全量非浏览器门禁均已完成并验证通过，
状态 **READY_FOR_REVIEW**；无阻塞项，等待 Lead 复核（重点：`app.vue` 2 行接线 diff 与整页基准更新证据）后集成合并。
未执行 push / merge / tag / deploy。
