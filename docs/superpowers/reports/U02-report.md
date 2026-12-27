# U02 报告 — 修复按需样式与依赖关系

## 1. 任务信息

| 项目 | 内容 |
| --- | --- |
| 任务 ID | U02 |
| 分支 | `fit2/u02-style-deps` |
| 工作树 | `F:/CodeSpace/FitUI/.worktrees/u02` |
| 基准 SHA | `409ca25`（`docs(superpowers): 评审通过 U01 并合并落档`） |
| 实现提交 SHA | `65d3975f064abb66bf700397a5c328892fe10c91` |
| 文档提交 SHA | `bdeae9082cfd405231c7cb7713f1c5ad21b5be44` |
| 报告提交 | 本报告所在提交（HEAD；最终 SHA 见 Captain 最终报告） |
| 状态 | `READY_FOR_REVIEW` |

## 2. 原始问题与复现

上一轮 82 次独立消费构建覆盖 41 个组件组与两种导入方式，暴露以下问题：

- README 推荐的根入口命名导入 + `import '@geniusmanyxh/fit-ui/theme'` 只加载公共主题令牌，不加载任何组件样式。
- Button 按 README 使用时实际高度约 21px，设计默认 `md` 高度为 36px。
- Table 子路径入口缺少 Checkbox、Empty、Loading 等依赖组件样式。
- Chat 子路径入口缺少 BubbleList、Bubble、Sender、Prompts、Markdown 等依赖样式。

TDD 红证据（实现前执行）：

- `pnpm vitest run --config tests/package/vitest.config.ts tests/package/style-deps.test.ts`：6 failed（`buildStyleDependencyGraph is not a function`、缺少 `tests/fixtures/build-probe/dist/style-deps.json`、README 不含子路径导入示例）。
- `pnpm vitest run --config tests/package/vitest.config.ts tests/treeshake/style-consumption.test.ts`：失败于缺少 `dist/style-deps.json`；当时 `dist/table/index.js` 仅含 `import '../theme.css'` 与 `import './style.css'`，`dist/table/style.css` 不含 `fit-checkbox` 等依赖样式。
- `pnpm vitest run --config tests/package/vitest.config.ts tests/treeshake/style-browser.test.ts`：`.fit-checkbox__box` 等待超时（依赖样式未加载导致元素不可见）。

## 3. 根因

1. `internal/build/src/index.ts` 的 `buildPackage` 只给每个组件入口注入 `import '../theme.css'` 与 `import './style.css'`，没有分析组件之间的样式依赖；Vite 8 lib 多入口 + `cssCodeSplit` 下组件入口不产出 CSS、也不注入 CSS import。
2. 组件源码中组合组件通过 JS 模块图导入依赖组件（如 Table 导入 Checkbox/Empty/Loading，Chat 导入 BubbleList/Prompts/Sender，Bubble 导入 Markdown），但构建产物入口未把这些依赖组件的 `style.css` 关联进来。
3. 文档把根入口 + `/theme` 写成默认推荐方式，而 `/theme` 按契约只包含公共主题令牌，导致按文档使用时组件自身样式缺失。

## 4. 修改范围

- `internal/build/src/index.ts`
  - 新增 `buildStyleDependencyGraph(root)`：用 `@vue/compiler-sfc` 解析 SFC，用 TypeScript AST 分析组件入口、同组件文件与静态运行时导入；按 `src/generated/manifest.json` 识别目录入口、`index` 与直接 `.vue` 导入；排除 `import type`/内联 `type`、上下文、非入口工具文件、未使用导入与动态 `import()`。
  - 直接依赖按目录名排序，DFS 后序计算传递依赖（依赖在前、自身最后），去重；循环依赖抛出完整链（如 `组件样式依赖存在循环: x -> y -> z -> x`）。
  - `buildPackage` 为每个 `dist/<dir>/index.js` 注入 `import '../theme.css'`、依赖组件 `../<dep>/style.css`（按图顺序）与自身 `./style.css`；保留每组件独立 `style.css`、根入口纯 JS、`/full`、`/style`、`/theme` 与动态导入语义；构建产物写入 `dist/style-deps.json`。
- 新增测试：
  - `tests/package/style-deps.test.ts`（6 测试）：真实 UI/AI 依赖图、解析规则与排除项、去重、循环链、fixture 构建产物、文档契约。
  - `tests/treeshake/style-consumption.test.ts`（6 测试）：41 组件组 dist 入口 CSS import 顺序/去重/主题一次；41 组件组真实 Vite 构建仅加载自身与依赖样式；Vapor 自动导入插件 FitTable/FitAiChat 依赖样式；Button 零 Table/Dialog/AI/Shiki；异步 Table 样式异步；根入口 + `/style`、`/theme`、根入口纯 JS。
  - `tests/treeshake/style-browser.test.ts`（2 测试）：Playwright Chromium 明暗主题计算样式与截图；UI 子路径（Button 36px、Table 选择框/空态/加载态）与 AI Chat 单独导入（消息区/输入区/提示词/Markdown）。
  - `tests/treeshake/real-consumer.ts`：新增 `vite.auto-ai.config.ts` 自动导入场景配置。
- 文档：`README.md`、`apps/docs/guide/{installation,quick-start,migration}.md`、`apps/docs/components/installation.md`、`apps/docs/ai/{installation,index}.md`，以及 41 个 `apps/docs/components/*.md` 与 `apps/docs/ai/*.md` 的安装导入段和正文示例。
- 未修改组件运行时行为、`internal/generators/src/index.ts`、`packages/ui|ai/package.json` 的 version/dependencies、锁文件或依赖版本。

## 5. 公开 API / 兼容性影响

按 ADR-007 §1 冻结契约落地：

| 使用方式 | 样式行为 | 定位 |
| --- | --- | --- |
| `/button` 等组件子路径 | 自动加载公共主题、自身及依赖组件样式 | 默认推荐 |
| Vapor 自动导入插件 | 自动加载对应组件及依赖样式 | 推荐 |
| 包根命名导入 + `/style` | 全量样式 | 手动导入 |
| `/full` | 全量注册及全量样式 | 全量安装 |
| `/theme` | 仅公共主题令牌 | 主题定制 |

- 组件子路径入口新增依赖 CSS import；公共主题仍由共享 `theme.css` 模块引入，同包内去重为一次。
- 根入口 `dist/index.js` 保持纯 JS；`/full` 仍以 `import './style.css'` 开头；`/style` 与 `/theme` 语义不变；动态导入仍保持异步 chunk。
- `dist/style-deps.json` 为构建期内部产物（未加入 `exports`），不构成公开 API。
- 文档默认示例统一为组件子路径；根入口示例明确配合 `/style`；`/theme` 明确仅主题令牌。

## 6. 测试命令、结果与退出码

| 命令 | 结果 | 退出码 |
| --- | --- | --- |
| `pnpm lint` | 0 warnings / 0 errors（692 files） | 0 |
| `pnpm format:check` | All matched files use the correct format（858 files） | 0 |
| `pnpm typecheck` | 通过 | 0 |
| `pnpm test:unit` | 70 files / 995 tests passed | 0 |
| `pnpm build` | UI 35 组件 + AI 6 组件构建完成（约 8.9s） | 0 |
| `pnpm test:package` | 8 files / 63 tests passed | 0 |
| `pnpm test:treeshake` | 6 files / 37 tests passed | 0 |
| `pnpm playground:build` | 构建成功（1.62s） | 0 |
| `pnpm docs:build` | 构建成功（5.64s） | 0 |
| `pnpm vitest run --config tests/package/vitest.config.ts tests/package/style-deps.test.ts` | 6 tests passed | 0 |
| `pnpm vitest run --config tests/package/vitest.config.ts tests/treeshake/style-consumption.test.ts` | 6 tests passed | 0 |
| `pnpm vitest run --config tests/package/vitest.config.ts tests/treeshake/style-browser.test.ts` | 2 tests passed | 0 |

关键验证覆盖：

- 41 个组件组（UI 35 + AI 6）真实 Vite 构建：每个组件仅加载自身与依赖样式，主题标记 1 次，无全量样式预引入；依赖样式顺序与 `dist/style-deps.json` 一致。
- 真实依赖图：UI `table → checkbox, empty, loading`；`dialog/drawer → button`；`input → icon`；`alert/avatar/menu/message/notification/result/tabs → icon`；其余无组件依赖。AI `bubble → markdown`、`bubble-list → bubble`、`chat → bubble-list, prompts, sender`，Chat 传递顺序 `markdown, bubble, bubble-list, prompts, sender, chat`。
- Button 单独导入：JS/CSS 不含 Table、Dialog、AI、Markdown-it、Shiki 标记；主题 1 次。
- 异步 Table：首屏 JS/CSS 不含 Table/Checkbox/Empty/Loading 与主题；异步 chunk 含四者样式且顺序为 Checkbox → Empty → Loading → Table，主题 1 次。
- 根入口 + `/style`：全量样式且主题 1 次；`/theme` 仅主题令牌；`dist/index.js` 无 CSS import；`dist/full.js` 以 `./style.css` 开头。
- 文档契约测试通过；额外脚本检查 `apps/docs/{components,ai,guide}` 代码块中根入口值导入均配合 `/style`（0 处遗漏）。

## 7. 浏览器验证与截图

- 工具：Playwright Chromium（headless），静态服务绑定 `127.0.0.1:5382`，测试内关闭；无残留监听。
- 本机 Playwright 1.66.1 默认期望 `chromium-1260`，但本机仅安装 `chromium-1228`；测试在默认启动失败时回退查找已安装 Chromium 可执行文件，仍为真实 Chromium 渲染。
- UI 场景（仅子路径导入 `FitButton` + `FitTable`，无全量样式）：
  - 明暗主题 `--fit-control-height-md` 均为 `36px`，Button 计算高度 `36px`、`display: inline-flex`。
  - Table 选择框 `.fit-checkbox__box` 16×16、实线边框；空态 `.fit-empty` 纵向 flex、padding-top 32px；加载态 `.fit-loading--cover` absolute 定位、容器 relative；明暗颜色随主题切换。
  - 截图：`node_modules/.cache/u02-style-browser/ui-light.png`、`ui-dark.png`；计算样式：`computed-styles-ui.json`。
- AI 场景（仅子路径导入 `FitAiChat`，无全量样式）：
  - 消息区 `.fit-ai-chat` flex 纵向、背景/边框生效；BubbleList flex 纵向；Bubble 颜色生效；Markdown 行高 22px、字体含 system-ui、代码块 padding-top 12px 与边框/背景生效；Sender 输入区 flex 与边框/背景生效；Prompts 列表 flex wrap、项背景生效；明暗主题颜色切换。
  - 截图：`node_modules/.cache/u02-style-browser/ai-light.png`、`ai-dark.png`；计算样式：`computed-styles-ai.json`。
- 两场景均断言无全量样式预引入（UI 无 AI/Dialog/Select/CodeBlock/Pagination；AI 无 Table/Button/Dialog/Checkbox/Empty/Loading），同包主题标记各 1 次。

## 8. 性能与体积变化

- 构建期新增 41 个组件的源码分析（SFC + TS AST），`pnpm build` 实测约 8.9s；未做基线耗时对比，无构建失败。
- 组件 `style.css`、`theme.css`、汇总 `style.css` 内容不变；新增体积主要是组件入口 JS 的 CSS import 头部：
  - UI 35 组件共新增 13 行依赖 CSS import（Table 最多 3 行）；`dist/style-deps.json` 5,078 bytes。
  - AI 6 组件共新增 8 行依赖 CSS import（Chat 最多 5 行）；`dist/style-deps.json` 1,135 bytes。
- 运行时 CSS 由 Vite 按模块去重：同包主题仅加载一次；未使用组件样式不进入产物；动态导入保持异步。
- 既有 `size-audit`、`real-matrix`、`ai-isolation`、`matrix` 测试全部通过，未更新任何体积/视觉基线。

## 9. 两轮评审发现与修复

### 第一轮：需求符合性评审

1. **发现**：Vapor 自动导入插件只验证了无依赖的 FitButton，未直接验证带依赖组件的自动导入样式。
   **修复**：新增 `vite.auto-ai.config.ts` 与自动导入测试，验证 FitTable 自动加载 Checkbox/Empty/Loading、FitAiChat 自动加载 BubbleList/Bubble/Sender/Prompts/Markdown，且主题各 1 次；复跑 `style-consumption.test.ts` 6/6 通过。
2. **发现**：浏览器测试把 UI 与 AI 合在一个应用，主题标记为 2，且“Table 单独导入 / Chat 单独导入”不够直接。
   **修复**：拆分为 UI 子路径（Button + Table）与 AI Chat 单独导入两个浏览器场景，各自断言同包主题 1 次、无全量预引入，并分别产出明暗截图与计算样式；复跑 `style-browser.test.ts` 2/2 通过。
3. **发现**：迁移指南仍有根入口值导入未配合 `/style` 的示例（导入对照、CJS→ESM、反馈 API、图标消费）。
   **修复**：统一改为组件子路径导入；文档代码块检查 0 处遗漏。

### 第二轮：工程质量评审

1. **发现**：`parseSfc` 返回的 `errors` 未检查，损坏 SFC 可能静默得到空模板依赖。
   **修复**：检查 `parsed.errors` 并抛出包含文件与错误信息的异常；全量 178 个组件 SFC 解析 0 错误。
2. **发现**：模板 AST 遍历未包含动态指令参数 `arg` 表达式。
   **修复**：遍历键补充 `arg`，覆盖 `v-bind:[expr]` 等动态参数场景。
3. **发现**：浏览器测试 `closePage` 若 `page.close()` 抛错可能泄漏 browser/server。
   **修复**：改为嵌套 `try/finally` 确保 page、browser、server 依次释放；测试后确认 5382 无监听。
4. **发现**：浏览器测试 `evaluate` 类型只接受字符串参数，选择器映射依赖隐式断言。
   **修复**：泛化为 `evaluate<T, A>(fn, arg)`，类型检查通过。

## 10. 遗留风险

- 依赖分析对“运行时导入但仅在类型位置使用”或“同组件文件内未使用导入”采取保守策略，可能多带少量 CSS，但不会漏掉实际渲染依赖；当前 41 个组件真实图与预期完全一致。
- `dist/style-deps.json` 为内部构建产物，未加入 `exports`；若后续需要公开消费该图，需另行评审契约。
- 浏览器测试依赖本机已安装 Chromium；CI 若未安装 Playwright 期望版本，将走已安装版本回退路径，需保证至少存在一个可用 Chromium。
- 本次仅本地验证，未推送、未合并、未发布、未打 tag；未运行远端 CI。

## 11. 提交记录

| SHA | 提交信息 |
| --- | --- |
| `65d3975f064abb66bf700397a5c328892fe10c91` | `fix(build): 生成组件样式依赖图并注入按需样式` |
| `bdeae9082cfd405231c7cb7713f1c5ad21b5be44` | `docs(style): 更新按需样式契约与组件导入示例` |
| 本报告提交（HEAD） | `docs(report): 添加 U02 样式依赖修复报告` |

## 12. 状态

`READY_FOR_REVIEW`

- 已满足任务卡验收项：style-contract、dependency-graph、browser-verified、docs-updated。
- 工作树干净；未修改主工作区或其他 worktree；未推送/合并/发布/打 tag；无残留测试服务进程。
