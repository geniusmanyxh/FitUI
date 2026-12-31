# A05 交付报告 — FitAiConversations / FitAiWelcome / FitAiSuggestion（Beta.3）

## 一、任务信息与状态

| 项目 | 内容 |
| --- | --- |
| 任务 ID | A05（Beta.3 AI 组件体系升级） |
| 分支 | `fit2/a05-ai-conversations-welcome-suggestion` |
| worktree | `.worktrees/a05`（`F:/CodeSpace/FitUI/.worktrees/a05`） |
| base SHA | `a8607755a0ab5dbf65726bb7cb515ba08740d72b`（`fit2/beta3-integration` tip，含 A04 合并与评审） |
| 最终代码 SHA | `9a5102f99d595644c63ee4c77e99c6cb00453b7e`（报告与 gate-logs 提交紧随其后，最终 HEAD 以 `git log -1` 为准） |
| 状态 | **READY_FOR_REVIEW** |

**原始问题与复现**：Beta.3 方案 §7.2 与 ADR-012 §4 A05 要求新增三个 AI 组件：
`FitAiConversations`（历史会话、分组、切换、重命名；P1）、`FitAiWelcome`（空会话欢迎区域；P2）、
`FitAiSuggestion`（后续问题与推荐操作；P2）。任务开始前 `packages/ai/src/` 仅有既有 6 组件与 A04 新增
3 组件，三个新目录、locale 文案、文档页、示例、生成产物、package exports 与计数断言均缺失。
按 TDD 先写 3 个单测文件（共 21 用例）后执行
`pnpm exec vitest run packages/ai/src/conversations/__tests__/conversations.test.ts packages/ai/src/welcome/__tests__/welcome.test.ts packages/ai/src/suggestion/__tests__/suggestion.test.ts`，
3 个文件全部因 `Failed to resolve import "../conversations.vue"` / `../welcome.vue` / `../suggestion.vue` 失败
（3 failed，exit 1，证据 `gate-logs/a05-tdd-red.log`）。

**根因**：A05 契约尚未实现；不存在三个组件的 SFC/类型/样式/示例/元数据、locale 字典扩展、生成器产物、
文档页与消费侧计数同步。本次按 ADR-012 §3/§4 A05 与 `docs/superpowers/tasks/A05.md` 完整落地并验证。

## 二、交付清单

三个组件目录均遵循既有模板：`<dir>.vue`（`<script setup lang="ts" vapor>`）、`types.ts`、
`component.meta.ts`、`index.ts`、`style/index.css`、`examples/*.vue`、`__tests__/`。

| 组件 | 目录 | category | docs | 示例 | 单测 |
| --- | --- | --- | --- | --- | --- |
| FitAiConversations | `packages/ai/src/conversations/` | `nav` | `ai/conversations` | `basic` / `groups` / `rename` | `conversations.test.ts`（11） |
| FitAiWelcome | `packages/ai/src/welcome/` | `data` | `ai/welcome` | `basic` / `slots` | `welcome.test.ts`（4） |
| FitAiSuggestion | `packages/ai/src/suggestion/` | `nav` | `ai/suggestion` | `basic` / `custom` | `suggestion.test.ts`（6） |

配套交付：

- **locale 文案**：`packages/ai/src/locale/messages.ts` 新增
  `FitAiConversationsLocaleMessages`（label / rename(title) / empty / pinned）、
  `FitAiWelcomeLocaleMessages`（title / description）、`FitAiSuggestionLocaleMessages`（label），
  并入 `FitAiLocaleMessages` 及 zh-CN / en-US 字典；未改 `locale/index.ts`（不在任务卡允许路径，
  与 A04 先例一致）。
- **生成与构建产物**：运行 `node internal/generators/bin/generate.mjs ai` 与 `pnpm build:ai` 同步
  `packages/ai/src/{index.ts,full.ts,style.ts,generated/{manifest.json,docs-nav.json,examples.json,whitelist.ts}}`、
  `packages/ai/package.json`（`./conversations`、`./conversations/style.css`、`./welcome`、`./welcome/style.css`、
  `./suggestion`、`./suggestion/style.css` 及 `publishConfig.exports`）；resolver/vite 为 manifest 驱动无需手改。
  AI 组件入口 9 → 12；公开示例 157 → 164（+7）。
- **文档页**：`apps/docs/ai/conversations.md`、`apps/docs/ai/welcome.md`、`apps/docs/ai/suggestion.md`
  （DemoFrame 示例 + Props/Events/Slots/Exposes 表 + CSS Variables + 无障碍 + Vapor 说明 + 源码链接）。
- **画廊分片**：`tests/fixtures/component-gallery/src/sections/a05.vue`（根 `data-testid="gallery-a05"`：
  Conversations 分组/置顶/选中/重命名/禁用/空态、Welcome 默认/插槽+推荐入口、Suggestion 尺寸/禁用/自定义插槽/空态）；
  `tests/fixtures/component-gallery/src/app.vue` 接线 2 行（见第十一节，供 Lead 复核）。
- **浏览器验收**：`tests/e2e/components/a05.spec.ts`（8 用例 × 4 Chromium 视口 = 32）、
  `tests/accessibility/components/a05.spec.ts`（17 用例：7 演示 × 明暗 axe + 语义断言 + 画廊明暗）、
  `tests/visual/components/a05.spec.ts`（画廊分片明暗基准 `a05-light.png` / `a05-dark.png`）。
- **计数同步**：见第五节。
- **报告与日志**：本报告 + `gate-logs/a05-*.log`（`git add -f` 入库）+ `gate-logs/a05-build-ai-run{1,2}.sha`。

## 三、公开 API 与兼容性影响

### 新增公开组件与类型

- `FitAiConversations`（`@geniusmanyxh/fit-ai/conversations` 与根入口）：类型
  `FitAiConversation`（`id` / `title` / `group?` / `updatedAt?` / `pinned?`）、`FitAiConversationsProps`
  （`items` / `modelValue?` / `label?` / `renameable?` / `disabled?`）；事件 `update:modelValue`（`string`）、
  `select`（`FitAiConversation`）、`rename`（`{ id: string; title: string }`）、
  `group-toggle`（`{ group: string; collapsed: boolean }`）；插槽 `header`、`item`、`empty`、`footer`。
- `FitAiWelcome`（`@geniusmanyxh/fit-ai/welcome` 与根入口）：类型 `FitAiWelcomeProps`
  （`title?` / `description?`）；事件无；插槽 `icon`、`title`、`description`、`default`。
- `FitAiSuggestion`（`@geniusmanyxh/fit-ai/suggestion` 与根入口）：类型
  `FitAiSuggestionItem`（`id` / `label` / `description?` / `disabled?`）、`FitAiSuggestionProps`
  （`items` / `label?` / `size?: 'sm' | 'md' | 'lg'`）；事件 `select`（`FitAiSuggestionItem`）；
  插槽 `item`、`empty`。

### 新增可选 API / 设计细节清单

- **既有 AI 组件公开 API 变更 0 项**：未改既有组件源码、未改名/删除任何 props/events/slots/exposes/类型字段；
  `locale/messages.ts` 仅向 `FitAiLocaleMessages` 追加新分组（向后兼容）。
- **FitAiConversations**：
  - `modelValue` 默认 `null`（支持 `v-model`）；`renameable` 默认 `false`（与 A04 `removable` 默认 false 先例一致）；
    `disabled` 默认 `false`。
  - 分组可折叠：命名分组标题为原生按钮（`aria-expanded`），点击 emit `group-toggle { group, collapsed }`；
    折叠状态由组件内部维护（不提供受控折叠 prop）。
  - 分组顺序按 `group` 首次出现顺序；未分组项（`group` 缺省/纯空白）合并渲染在最前且无分组标题/折叠按钮；
    `pinned` 项在所属分组内稳定置前，并渲染置顶图标（`aria-hidden`）+ 视觉隐藏文本（locale `pinned`）。
  - `updatedAt` 默认不渲染，经 `item` 插槽暴露供业务格式化（避免时区/快照不确定性）。
  - 行内重命名：Enter 提交（标题 trim 后非空才 emit `rename`；空/纯空白不提交并保持编辑态）、Esc 取消并恢复焦点、
    失焦取消不提交（不抢焦点）；提交后焦点回到会话主按钮；编辑中 `disabled` 变 true 会取消编辑。
  - 插槽 props：`header`/`footer` 暴露 `{ count, disabled }`；`item` 接管整行渲染并暴露
    `{ conversation, active, renaming, disabled, draft, select, startRename, setDraft, submitRename, cancelRename }`；
    `empty` 缺省渲染 locale 空态文案（`暂无历史会话` / `No conversations yet`），header/footer 在空列表时仍渲染。
- **FitAiWelcome**：根节点 `<section :aria-label="resolvedTitle">`（空状态区域语义），标题 `<h2>`，描述 `<p>`；
  `description` 为空字符串且无 `description` 插槽时隐藏描述；默认图标 SVG `aria-hidden="true"`；
  `title` 插槽位于 `<h2>` 内，根节点 `aria-label` 始终取 `title` prop / 语言字典（不解析插槽文本）。
- **FitAiSuggestion**：`size` 缺省继承 `FitConfigProvider`（显式优先）；`item` 插槽替换按钮内部内容并保留原生
  `<button>` 语义、点击与禁用阻断，作用域 `{ item, index, disabled }`；空数组无 `empty` 插槽时隐藏根节点，
  提供 `empty` 插槽时渲染根节点与空态；禁用项使用原生 `disabled` 并加 `is-disabled`。
- 类型兼容性：新组件公共类型不引用内部包（`declaration-consumer.ts` 正负断言与 tarball 消费验证通过）。
- 依赖/锁文件/workspace catalog：零变更；未改 `tests/perf/*` 基线或门槛。

## 四、关键实现决策

1. **FitAiConversations**：受控 `modelValue` + `items`，不使用 `defineModel()`（规避 Vapor 陷阱 1）。
   `sections` 由 `computed` 派生（未分组前置、命名分组按首次出现、组内置顶稳定置前），折叠状态为
   `Record<groupKey, boolean>`，不重复维护派生数据。行内重命名状态 `renamingId` + `draftTitle`；
   `focusRenameInput` 通过根模板 ref（`useTemplateRef`）查询输入框并聚焦全选；`focusItemButton` 按
   `data-conversation-id` 找回主按钮恢复焦点。`watch(() => disabled)` 仅在禁用时取消编辑。无计时器/全局监听。
2. **FitAiWelcome**：无状态组件；`resolvedTitle` / `resolvedDescription` 经 `computed` 取 `props ?? locale`；
   `showDescription` 处理空串与插槽；默认插画内联 SVG（`currentColor` + 语义色底），全部样式走 tokens。
3. **FitAiSuggestion**：`size = sizeProp ?? config.size.value`（沿用 Prompts/Actions 继承语义）；
   `showRoot = items.length > 0 || Boolean(slots.empty)`；`onSelect` 守卫 `item.disabled`；原生 `disabled` 阻断点击。
4. **i18n**：全部默认文案、aria-label 与可访问名称来自 `useFitAiLocale()`（zh-CN + en-US），运行时切换
   `FitAiConfigProvider` locale 响应式更新；显式 `label` / `title` / `description` 优先于字典。
5. **样式与主题**：三组件 CSS 仅引用语义 tokens / 设计令牌（颜色、间距、控件高度、圆角、字号行高、动效、焦点环、
   禁用透明度），无硬编码色值；含 `transition` 的组件均提供 `prefers-reduced-motion: reduce` 降级块；
   无 `data-fit-theme` 覆盖；长标题省略与窄容器换行/收缩在 390px 视口无横向溢出。
6. **Vapor 与清理**：三组件均为 `<script setup lang="ts" vapor>`，无 `h()` / VNode / `getCurrentInstance()` /
   `v-html` / VDOM 互操作；无计时器、无监听器、无异步任务；模板 ref 与 `nextTick` 焦点回调在卸载后为空操作。

## 五、计数同步清单

| 文件 | 同步内容 |
| --- | --- |
| `tests/unit/vite-plugin/vapor-plugin.test.ts` | 自动导入插件新增三组件 import 断言；`FitAiResolver` 新增三组件解析断言；AI full 名称列表 10 → 13（按生成顺序插入 `FitAiConversations` / `FitAiSuggestion` / `FitAiWelcome`）、`install` 调用次数 10 → 13、新增三组件 `toBeDefined` 断言 |
| `tests/package/style-deps.test.ts` | AI 组件数 9 → 12；新增 `conversations` / `welcome` / `suggestion` 的 `direct: []` 与 `styles` 仅自身断言；用例标题同步 |
| `tests/consumer/styles.test.ts` | 标题与断言 50 → 53 组（UI 41 + AI 12）；AI 组件数 9 → 12；全量 AI 样式 marker 增加 `.fit-ai-conversations` / `.fit-ai-welcome` / `.fit-ai-suggestion` |
| `tests/treeshake/style-consumption.test.ts` | 两个用例名与断言 50 → 53；`aiGraph.components` 9 → 12 |
| `tests/treeshake/ai-isolation.test.ts` | 场景 B 排除列表 JS/CSS 增加 `fit-ai-conversations` / `fit-ai-welcome` / `fit-ai-suggestion`（及 `.fit-ai-*` 样式） |
| `tests/package/example-source.test.ts` | `AI_DIRS` 从 9 个扩展到全部 12 个 AI 组件目录（+ `conversations` / `suggestion` / `welcome`） |
| `tests/package/declaration-consumer.ts` | `AI_REGRESSION` 新增 5 个公开类型导入（`FitAiConversation` / `FitAiConversationsProps` / `FitAiSuggestionItem` / `FitAiSuggestionProps` / `FitAiWelcomeProps`）、合法用例与 4 个 `@ts-expect-error` 负向断言（缺 title、缺 items ×2、非法 size）；`AI_APP` 模板渲染三新组件 |

**经 grep 核实无需改动的计数测试**：`tests/package/tarball.test.ts`（仅夹具与 `FitAiChat` 探针，无组件总数）、
`tests/package/generator.test.ts`（仅夹具 3 组件）、`tests/package/examples.test.ts`（下界 `>=105` 自动发现，
实际公开示例 164）、`tests/package/public-surface.test.ts`（manifest 驱动自动覆盖）、
`tests/consumer/browser.test.ts` 与 `tests/treeshake/style-browser.test.ts`（仅 AI Chat 场景与 chat 样式 marker）。
公开示例 157 → 164；视觉基准新增 2（`a05-light.png` / `a05-dark.png`）并更新受影响整页基准 4 个。

## 六、视觉基准更新证据

| 基准 | 更新前（首跑失败） | 更新后结果 | 说明 |
| --- | --- | --- | --- |
| `a05-light.png` / `a05-dark.png` | 不存在（`--update-snapshots=missing` 生成 2 passed） | 新增；裸跑 2 passed | 仅新增本组件基准（`gallery-a05` locator 截图，threshold 0） |
| `gallery-light.png` / `gallery-dark.png` | 首跑：expected 1440×19052，received 1440×20702（+1650px）；light 2,324,675 像素差异（ratio 0.08），dark 同尺寸差异 2,324,675（ratio 0.08） | `--update-snapshots` 重生成后裸跑 2 passed | A05 分片接入 `app.vue` 导致整页增长 1650px |
| `playground-light.png` / `playground-dark.png` | 首跑：expected 1440×5281，received 1440×5505（+224px）；dark 325,693 像素差异（ratio 0.05） | `--update-snapshots` 重生成后裸跑 2 passed | 7 个新示例链接 ×32px = 224px，符合 ADR-010 先例 |

证据日志：`gate-logs/a05-visual-baseline-diff.log`（首跑像素 diff）、
`a05-visual-baseline-update.log`（重生成 4 基准 + 5 passed）、`a05-visual-new.log`（新基准生成）、
`a05-visual.log`（最终裸跑 7 passed：a05 2 + gallery 2 + theme-baseline 3，含明暗差异像素 7,927,200 > 0）。
未触碰其他任何既有基准。

## 七、门禁命令与结果（实际执行，均在最终源码状态复跑）

| 门禁 | 命令 | 结果 | 退出码 | 日志 |
| --- | --- | --- | --- | --- |
| TDD 红灯 | `pnpm exec vitest run packages/ai/src/{conversations,welcome,suggestion}/__tests__/*.test.ts`（实现前） | 3 failed（缺组件文件） | 1 | `gate-logs/a05-tdd-red.log` |
| Lint | `pnpm lint` | 0 warnings / 0 errors（1035 文件） | 0 | `a05-lint.log` |
| Format | `pnpm format:check` | 1243 文件全部合规 | 0 | `a05-format-check.log` |
| Typecheck | `pnpm typecheck` | vue-tsc 0 errors | 0 | `a05-typecheck.log` |
| 单测 | `pnpm test:unit` | 134 文件 / 1938 用例全过（69.43s） | 0 | `a05-test-unit.log` |
| 覆盖率 | `pnpm test:coverage` | 134/1938 全过；All files Statements 98.4 / Branches 94.16 / Functions 99.03 / Lines 99.54；新组件 Lines 100%，Branches conversations 89.23 / welcome 100 / suggestion 100；公共工具 13/13（100%）PASS | 0 | `a05-test-coverage.log` |
| UI 构建 | `pnpm build:ui` | 41 个组件入口构建完成 | 0 | `a05-build-ui.log` |
| AI 构建 | `pnpm build:ai` ×2 | 12 个组件入口；两次产物 SHA-256 清单（111 文件）diff 为空（幂等） | 0 | `a05-build-ai.log`、`a05-build-ai-second.log`、`a05-build-ai-run{1,2}.sha` |
| 包测试 | `FIT_CONSUMER_CACHE_DIR=…/fitui-a05-cache pnpm test:package` | 11 文件 / 93 用例全过（72.11s） | 0 | `a05-test-package.log` |
| Tree-shake | `FIT_CONSUMER_CACHE_DIR=…/fitui-a05-cache pnpm test:treeshake`（与 package 串行） | 6 文件 / 37 用例全过（101.79s） | 0 | `a05-test-treeshake.log` |
| 消费测试 | `FIT_CONSUMER_CACHE_DIR=…/fitui-a05-cache pnpm test:consumer` | 四段全过：types 3 文件/10、styles 4 文件/14、examples 1 文件/4（公开示例 164）、size-audit 1 文件/8（合计 9 文件/36 用例，141.1s） | 0 | `a05-test-consumer.log` |
| 文档构建 | `pnpm docs:build` | 构建完成 4.67s | 0 | `a05-docs-build.log` |
| 文档 API | `pnpm --filter @fit-apps/docs check:api` | 合计 41 组件，缺页 0，差异 0 条 | 0 | `a05-docs-check-api.log` |
| 文档覆盖 | `pnpm --filter @fit-apps/docs check:coverage` | 35 目录：covered 35 / pending 0 / missing 0 | 0 | `a05-docs-check-coverage.log` |
| 定向 e2e | `FIT_TEST_PORT=5451 FIT_GALLERY_TEST_PORT=5461 pnpm test:e2e:chromium tests/e2e/components/a05.spec.ts` | 8 用例 × 4 Chromium 视口 = 32 passed（33.0s） | 0 | `a05-e2e.log` |
| 文档 e2e | `FIT_TEST_PORT=5451 FIT_GALLERY_TEST_PORT=5461 FIT_DOCS_PREVIEW_PORT=5400 pnpm test:e2e:chromium tests/e2e/docs/docs.spec.ts tests/e2e/docs/d04.spec.ts` | 56 passed（2.1m，含 AI 总览/三新文档页 nav 可达与搜索隔离） | 0 | `a05-e2e-docs.log` |
| 画廊 e2e | `FIT_TEST_PORT=5451 FIT_GALLERY_TEST_PORT=5461 pnpm test:e2e:chromium tests/e2e/components/gallery.spec.ts` | 8 用例 × 4 视口 = 32 passed（45.0s） | 0 | `a05-e2e-gallery.log` |
| 无障碍 | `FIT_TEST_PORT=5451 FIT_GALLERY_TEST_PORT=5461 pnpm test:a11y tests/accessibility/components/a05.spec.ts` | 17 passed（15.0s；7 演示 × 明暗 axe 零 serious/critical + 语义断言 + 画廊明暗） | 0 | `a05-a11y.log` |
| 视觉 | `FIT_TEST_PORT=5451 FIT_GALLERY_TEST_PORT=5461 pnpm test:visual tests/visual/components/{a05,gallery}.spec.ts tests/visual/theme-baseline.spec.ts` | 7 passed（13.9s） | 0 | `a05-visual.log` |
| 性能 | `pnpm test:perf` | 6 文件 / 40 用例全过（10.5s；v2 基准跑通，无基线修改） | 0 | `a05-test-perf.log` |
| 性能场景 | `pnpm test:perf:scenarios` | 1 文件 / 3 用例全过（58.6s；既有 AI 场景通过，无基线修改） | 0 | `a05-test-perf-scenarios.log` |

说明：`test:package` / `test:treeshake` / `test:consumer` 严格串行，并设置独立
`FIT_CONSUMER_CACHE_DIR=C:/Users/16245/AppData/Local/Temp/fitui-a05-cache` 规避共享临时缓存竞争；
d04 既有 spec 按自身硬编码端口 5358 启动 docs preview（未修改既有 spec），`docs.spec.ts` 使用任务卡分配的
`FIT_DOCS_PREVIEW_PORT=5400`；运行前后 netstat 确认 5159/5451/5461/5400/5358/5148 无 LISTENING 残留；
未在任务 worktree 内启动预览 dev server 与 Playwright 门禁并发。

## 八、浏览器验证与截图/视觉证据

- **e2e a05（Chromium desktop-1440 / laptop-1280 / tablet-768 / mobile-390）32 passed**：
  Conversations 覆盖 nav/aria-label、`aria-current` 切换与 `select` 状态、键盘 Enter 切换、长标题 `title`
  属性与 `text-overflow: ellipsis` 计算样式、禁用列表阻断；分组按序渲染、置顶项组内置前与置顶图标/读屏文本、
  分组折叠/展开与 `group-toggle` 状态、`aria-expanded`；重命名行内输入聚焦/全选与可访问名称、Enter 提交
  trim 标题并恢复焦点、Esc 取消恢复焦点、空标题不提交保持编辑、失焦取消、底部插槽新建会话并切换选中；
  Welcome 默认与覆盖文案、`section` 语义、`h2` 标题、默认图标 `aria-hidden`、居中布局、暗色语义色、
  icon/title/description/default 插槽与推荐入口点击/键盘；Suggestion 点击/键盘 `select`、原生禁用与
  禁用阻断、sm/md/lg 尺寸与继承、换行布局、自定义 item 插槽与 empty 空态、暗色语义色；全部用例断言
  390px 移动端无横向溢出。
- **a11y 17 passed**：7 个演示 × 明暗 axe 零 serious/critical；语义断言覆盖会话导航/aria-current/键盘、
  分组折叠按钮 `aria-expanded` 与键盘、重命名输入 `aria-label` 与空标题/提交/焦点恢复、欢迎区域标题与图标、
  推荐操作 `role=group`/原生禁用/键盘 Enter；画廊 A05 分片明暗 axe 通过。
- **视觉 7 passed**：新增 `a05-light.png` / `a05-dark.png`（画廊分片 locator 截图），更新并复验
  `gallery-{light,dark}.png` 与 `playground-{light,dark}.png`；明暗差异像素 7,927,200 > 0。
- **回归**：docs e2e 56 passed（含 AI 总览、12 个 AI 文档页 nav 链接可达、搜索双侧互斥、分类隔离、安装页复制）；
  gallery e2e 32 passed（含主题切换/URL ?theme=dark/尺寸/图标/Divider 语义）。
- **截图路径**：`tests/visual/__snapshots__/visual-chromium/a05-light.png`、`a05-dark.png`
  （另见完成摘要 artifacts 中的副本）；整页基准同目录 `gallery-*.png` / `playground-*.png`。

## 九、性能与体积变化

- 未新增任何依赖、未改 `pnpm-lock.yaml` / `pnpm-workspace.yaml` / `tests/perf/*` 基线或门槛。
- `pnpm test:perf` 40 用例全过；`apps/benchmark/run.mjs` v2 场景跑通（结果写入被 `.gitignore` 忽略的
  `apps/benchmark/results`，未入库）。
- `pnpm test:perf:scenarios` 3 用例全过；既有 AI 场景实测：`ai-markdown-streaming` median 6.6ms / min 5.3ms /
  normalizedMin 1.55；`ai-bubble-list-100` 6.8 / 6.3 / 2.6667；`ai-bubble-list-500` 29.1 / 26.3 / 11.125；
  `ai-bubble-list-1000` 57.6 / 50.1 / 21.7826（均在既有回归断言内，基线未改）。
- 体积/摇树：`tests/treeshake` 37 用例与 `size-audit` 8 用例全过（仅 AI 子路径按需、Core 零 AI 残留、
  AI Bubble 场景新组件零残留、AI full 场景包含全部 12 组件且主题仅一次）；无阈值调整。
  新组件独立目录、仅引入自身样式与 locale，不耦合既有 AI 组件运行时（FitAiWelcome 示例经公开子路径组合
  FitAiSuggestion，仅示例层依赖）；`tests/package/style-deps.test.ts` 验证三新组件 `direct: []`、样式仅自身。

## 十、两轮自检发现与修复

**第一轮（任务卡 / ADR-012 逐项核对）**：
- 逐条核对三组件契约：类型字段、事件名称与载荷、插槽与 slot props、分组/置顶/折叠/切换/重命名
  （Enter/Esc/失焦/空标题/禁用）、长标题截断与 `title`、欢迎区空状态语义与四个插槽、推荐项原生按钮与禁用语义、
  i18n zh-CN/en-US、明暗主题与窄容器、Vapor 规范与清理均落地并有单测 + e2e 证据；meta
  category/docs/examples/status、生成产物、package exports、文档三页、计数断言同步完整。
- 发现并修复：① TDD 转绿阶段 2 个单测期望错误（默认渲染用例误用含分组的夹具、item 插槽用例未计入置顶排序），
  修正夹具/期望后通过；② item 插槽单测最初断言原始 DOM 节点文本随 `renaming` 变化失败，定位为 Vapor
  作用域插槽的原始 DOM 函数只在挂载时调用一次（真实模板插槽通过响应式 slot props 代理更新），改为断言
  插槽 props 代理的响应式值（`renaming`/`draft` 随状态变化）并通过；③ lint 报 `no-unsafe-optional-chaining`
  （可选链后断言访问）与 a11y spec 变量重名，修正后 0 警告 0 错误；④ 新增 docs 页经 oxfmt 格式化后
  `format:check` 全绿。
- 范围核验：`packages/ui`、`internal`、`pnpm-lock.yaml`、`pnpm-workspace.yaml`、`playwright.config.ts`、
  `tests/perf` diff 均为空；既有 AI 组件文件零改动；未修改 `TASKS.md`；未推送/合并/tag/部署。

**第二轮（门禁与浏览器复验）**：
- 浏览器门禁全部一次通过：e2e a05 32 passed、a11y 17 passed（7 演示明暗 axe 零 serious/critical）、
  docs e2e 56 passed、gallery e2e 32 passed；视觉首跑按预期失败并记录像素 diff（尺寸/像素数见第六节）→
  仅更新受影响 4 个整页基准并新增 a05 两基准 → 最终裸跑 7 passed。
- 最终状态复跑：lint/format/typecheck、test:unit 134/1938、test:coverage（阈值与公共工具 100% PASS）、
  build:ui、build:ai ×2 哈希幂等（111 文件）、test:package → test:treeshake 串行、test:consumer、
  docs:build、docs check:api 41/0/0、docs check:coverage 35/35、test:perf 40、test:perf:scenarios 3 全部通过；
  收工 netstat 确认 5159/5451/5461/5400/5358/5148 无监听残留。

## 十一、剩余风险与偏差

1. **`app.vue` 接线**：按任务卡允许新增 A05 分片并接线，`tests/fixtures/component-gallery/src/app.vue` 精确 diff 为
   `+import A05Section from './sections/a05.vue'` 与模板 `+    <A05Section />`（2 行，A04Section 之后）；
   需 Lead 合并前复核（任务卡要求）。
2. **locale/index.ts 未导出新消息接口类型**：受允许路径限制仅修改 `locale/messages.ts`；
   `FitAiLocaleMessages` 结构已包含 `conversations` / `welcome` / `suggestion`，但对应消息接口未在
   `locale/index.ts` 具名再导出（A04 先例；该模块亦非包 exports 子路径）。如需对外暴露可另行追加。
3. **check:api 覆盖范围**：脚本仅遍历 `packages/ui/src/generated/manifest.json`（41 组件，0 差异）；
   三个 AI 文档页的 Props/Events/Slots/Exposes 表按源码人工核对一致，并由 `check:coverage` 35/35、
   d04 文档 e2e 可达性/导航验证覆盖。
4. **仅执行 Chromium 定向浏览器门禁**：按任务卡验收执行 Chromium 四视口 e2e/a11y/visual；未在 Firefox/WebKit
   跑 A05 新 spec（新 spec 未使用 Chromium 专属权限/API，供 Lead 全量 `test:e2e` 使用）。
5. **视觉基准为本机 Chromium 生成**：跨平台差异由既有 `maxDiffPixelRatio=0.002` 兜底；a05 基准按
   `gallery-a05` 分片 locator 截图，整页顺序变化不影响；gallery/playground 整页基准已按本次实际 diff 更新，
   后续任务接入分片/示例仍会按先例继续增长。
6. **Conversations `item` 插槽**：接管整行渲染（含重命名交互），自定义渲染需自行依据 `disabled` 禁用内部控件
   并使用暴露的 `select` / `startRename` / `setDraft` / `submitRename` / `cancelRename`；该插槽仅单测覆盖，
   未在示例/画廊中使用。
7. **Welcome `title` 插槽与无障碍名称**：根节点 `aria-label` 取 `title` prop / 语言字典，不解析插槽文本；
   自定义 `title` 插槽时请同时传入 `title` prop 以保持可访问名称与可见标题一致（文档已说明）。
8. **d04 端口**：d04 既有 spec 硬编码其分配端口 5358；本次按任务卡使用 5400 跑 docs.spec，并在运行前后确认
   5358/5400 空闲、无残留（未修改既有 spec）。
9. **性能场景为单次空闲运行**：`test:perf` / `test:perf:scenarios` 通过且未改基线；如需跨机复测由 Lead/Q03 统一进行。

## 十二、提交记录与结论

提交链（`a860775..HEAD`，Conventional Commits 中文）：

1. `d117fd4` `test(ai): 新增 FitAiConversations/FitAiWelcome/FitAiSuggestion 单元测试（TDD 先行，含红灯证据）`
2. `6588654` `feat(ai): 实现 FitAiConversations/FitAiWelcome/FitAiSuggestion 纯 Vapor 组件并同步生成产物与计数断言`
3. `545418d` `docs(ai): 新增 Conversations/Welcome/Suggestion 文档页与画廊 A05 分片`
4. `9a5102f` `test(ai): 新增 A05 e2e/无障碍/视觉验收与明暗基准，更新受影响整页基准`
5. 本报告 + `gate-logs/a05-*.log` + 幂等哈希清单（紧随其后的 `docs: 归档 A05 交付报告与门禁日志（两轮自检、基准更新证据与计数同步清单）` 提交）

**结论**：A05 契约、示例、文档、生成产物、计数断言、浏览器验收、视觉基准与全量非浏览器门禁均已完成并验证通过，
状态 **READY_FOR_REVIEW**；无阻塞项，等待 Lead 复核（重点：`app.vue` 2 行接线 diff 与整页基准更新证据）后集成合并。
未执行 push / merge / tag / deploy。
