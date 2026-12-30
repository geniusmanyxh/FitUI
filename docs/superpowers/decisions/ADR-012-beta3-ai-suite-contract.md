# ADR-012 — Beta.3 AI 组件体系升级契约（A04–A09）

- 状态：Accepted（Lead，2026-12-30，Beta.3 启动；修订 ADR-011 §1 中「Beta.3 保持 BACKLOG」的假设）
- 前置：ADR-001～011；Beta.2 验收 `docs/superpowers/reports/beta2-acceptance.md`（`dev-vite8` @ `cbd07f3`）；方案第七章（§7.1–7.5）
- 适用：A04–A09（Beta.3）

## 1. 背景与范围

负责人 2026-12-30 指出「AI 工作台参考应用验收需要依赖 Beta.3（方案第七章 AI 体验升级），建议先执行 Beta.3」。据此调整执行顺序：

- **Beta.3 先行**；RC.1 暂停推进（R02 已派发的公开 API 冻结工具照常完成并合并入 `fit2/rc-integration`，其冻结基线在 Beta.3 合并后由 Lead 刷新纳入新增 AI 组件；R03–R05、R07–R09 待 Beta.3 验收后继续；原 RC.1 R06「AI 工作台参考应用」移交 Beta.3 A09 执行）。
- Beta.3 范围 = 方案 §7.2 新增 8 个 AI 组件 + §7.3 Markdown 性能优化 + §7.4 BubbleList 长会话优化 + §7.5 AI 工作台参考应用。
- 产品定位（§7.1）：FitAI 继续提供模型无关的 AI 交互组件，保持独立安装能力；模型调用、鉴权、网络请求、持久化及业务工具执行由应用层负责。
- 集成分支 `fit2/beta3-integration`（从 `dev-vite8` @ `cbd07f3` 创建），worktree `.worktrees/beta3-integration`。任务完成后 Lead 串行 `--no-ff` 合并入 `fit2/beta3-integration`；Beta.3 验收通过后合并入 `fit2/rc-integration`（本地），不推送、不合并 `dev-vite8`（除非负责人指示）。

## 2. 任务与端口分配

| 任务 | 内容 | 优先级 | 分支 | Worktree | dev | test | gallery_test | docs preview |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A04 | 新增 FitAiActions / FitAiSources / FitAiAttachments | P1 | fit2/a04-ai-actions-sources-attachments | .worktrees/a04 | 5158 | 5450 | 5460 | 5399 |
| A05 | 新增 FitAiConversations / FitAiWelcome / FitAiSuggestion | P1+P2 | fit2/a05-ai-conversations-welcome-suggestion | .worktrees/a05 | 5159 | 5451 | 5461 | 5400 |
| A06 | 新增 FitAiThinking / FitAiToolCall | P2 | fit2/a06-ai-thinking-toolcall | .worktrees/a06 | 5160 | 5452 | 5462 | 5401 |
| A07 | Markdown 性能优化（§7.3） | P1 | fit2/a07-markdown-perf | .worktrees/a07 | 5161 | 5453 | 5463 | 5402 |
| A08 | BubbleList 长会话优化（§7.4） | P1 | fit2/a08-bubble-list-history | .worktrees/a08 | 5162 | 5454 | 5464 | 5403 |
| A09 | AI 工作台参考应用 `apps/ai-workspace-example/`（§7.5，原 R06） | P0 | fit2/a09-ai-workspace-example | .worktrees/a09 | 5163 | 5455 | 5465 | 5404 |

- 串行顺序：A04 → A05 → A06 → A07 → A08 → A09（设备 worker 单线程；A04–A06 都改 `packages/ai/src/generated/*`、`packages/ai/package.json`、AI 文档、playground 基准与计数断言，串行避免冲突；A07/A08 分别改 markdown/bubble-list；A09 依赖全部新组件与优化）。
- 每任务从已验收的 `fit2/beta3-integration` tip 创建独立分支/worktree；Lead 串行 `--no-ff` 合并。任务完成后 Lead 归档其 worktree 与分支（保留集成分支）。
- 主工作区 `F:\CodeSpace\FitUI` 的 docs 5385 / playground 5100 预览服务为 Lead 预览，任务不得占用/干扰；任务 worktree 内不得同时启动预览 dev server 与 Playwright 门禁（Vite command-lock）。

## 3. 冻结约束

- 沿用 ADR-001/007/008/009/010/011：冻结工具链不升级；不新增依赖（Shiki 为既有依赖，保持动态 `import('shiki')`，无代码块零高亮请求）；不改锁文件/workspace catalog（A09 新增 `apps/ai-workspace-example` importer 段与 C15 先例一致，需 Lead 复核）；Vapor 强制规范；TDD；两轮评审；报告 12 节；禁止删/跳过测试、降覆盖率（Statements/Lines/Functions ≥95%、Branches ≥90% + 公共工具 Lines ≥95%）、扩排除范围、无依据改视觉/性能基线、修改既有性能基线/门槛、推送/发布/tag/部署/合并。
- **既有 AI 组件 API 兼容**：不得改名/删除既有 props/events/slots/exposes/类型字段；只允许向后兼容的可选新增（新可选 props、新可选插槽、`FitAiMessage` 新可选字段），并在报告中逐项列出（这是 RC.1 公开 API 冻结前的最后一次兼容扩展）。
- 新组件一律：目录 `packages/ai/src/<dir>/`（kebab-case；单文件组件 `<dir>.vue`、`types.ts`、`component.meta.ts`、`index.ts`、`style/index.css`、`examples/*.vue`、`__tests__/`）；`<script setup lang="ts" vapor>`；`FitAi*` PascalCase；`.fit-ai-<block>` BEM 类名；只引用设计令牌/语义变量，禁止硬编码颜色；公开 API 中文 JSDoc；明暗主题；键盘可操作 + 可访问名称；文案经 `useFitAiLocale`/locale 字典（zh-CN + en-US）；计时器/监听器/异步任务清理；`defineExpose()` 显式公开（如有）。
- **生成与接线**：新组件写 `component.meta.ts`（`category` 取 AI 现有分类 basic/form/data/nav/feedback 中合适者；`docs: 'ai/<dir>'`；`examples` 列出示例名；`status: 'stable'`），运行 `node internal/generators/bin/generate.mjs ai` 更新 `packages/ai/src/index.ts`/`full.ts`/resolver/vite 插件/generated 清单；`pnpm build:ai` 自动同步 `packages/ai/package.json` 的 `exports`/`publishConfig.exports`/`sideEffects`（以构建结果为准提交）。文档页 `apps/docs/ai/<dir>.md` 需含 Props/Events/Slots/Exposes 表并与源码 0 差异（`pnpm --filter @fit-apps/docs check:api`）；`apps/docs/ai/index.md` 由 generated docs-nav 自动渲染。
- **硬编码计数断言同步**：`tests/unit/vite-plugin/vapor-plugin.test.ts`（AI 组件/full 列表）、`tests/consumer/styles.test.ts`、`tests/treeshake/style-consumption.test.ts`、`tests/package/tarball.test.ts`、`tests/package/generator.test.ts`、`tests/package/declaration-consumer.ts`、`tests/package/examples.test.ts`、`tests/package/example-source.test.ts`、`tests/consumer/browser.test.ts` 等（以实际 grep 为准）；同步计数/列表但不得削弱断言；公开示例数、视觉基准数按实际新增记录。
- **视觉基准**：新示例会改变 playground 整页基准 `playground-{light,dark}.png`（每个示例链接 +32px，先例 ADR-010）与 gallery 基准；仅允许以像素 diff 证据更新受影响基准，新增组件基准只新增本组件文件；其余既有基准不得改动。
- **性能**：`tests/perf/*` 既有场景基线/门槛与 `apps/benchmark/*` 既有基准脚本行为不得修改；A07/A08 可新增测量场景/基准页面及新场景基线条目（附实测证据），既有 `ai-markdown-streaming`、`ai-bubble-list-100/500/1000` 场景必须通过（优化应持平或改善）。
- `test:package` 与 `test:treeshake` 不得并行；性能门禁在空闲机器运行。

## 4. 各任务契约

### A04 FitAiActions / FitAiSources / FitAiAttachments（P1）

三个消息级辅助组件，可独立使用，也可与 FitAiBubble/FitAiChat 组合。

**FitAiActions**（`packages/ai/src/actions/`，子路径 `./actions`）
- 用途：消息操作条——复制、重试、反馈（赞/踩）、自定义操作。
- 类型（`types.ts` 导出）：
  ```ts
  export type FitAiActionsSize = 'sm' | 'md' | 'lg'
  export type FitAiFeedback = 'up' | 'down'
  export interface FitAiActionItem {
    id: string
    label: string
    disabled?: boolean
    danger?: boolean
  }
  export interface FitAiActionsProps {
    content?: string
    copyable?: boolean
    retryable?: boolean
    feedbackable?: boolean
    feedback?: FitAiFeedback | null
    actions?: FitAiActionItem[]
    disabled?: boolean
    size?: FitAiActionsSize
    label?: string
  }
  ```
- 事件：`copy`（载荷 `{ text: string; ok: boolean }`）、`retry`、`feedback`（载荷 `FitAiFeedback | null`：点击当前已选反馈取消并 emit `null`；同时 `update:feedback` 支持 `v-model:feedback`）、`action`（载荷 `FitAiActionItem`）。
- 行为：复制用 `navigator.clipboard?.writeText(content)`；成功 emit `copy { ok: true }` 并短暂显示已复制状态（`aria-live="polite"` 状态文案，约 1.5–2s 后恢复，计时器卸载/重复点击清理）；不可用或失败 emit `copy { ok: false }`，不抛错。`content` 为空/未提供时复制按钮禁用或隐藏（报告说明）；`disabled` 禁用全部操作。反馈按钮 `aria-pressed`；键盘可操作（原生 button）。`copyable`/`retryable`/`feedbackable` 默认 `true`；`size` 默认 `'md'`；`label` 默认 locale 文案。文案经 `useFitAiLocale`（复制/重试/赞/踩/已复制/复制失败/操作组标签等，zh-CN + en-US）。
- 插槽：`default`（内置按钮之后的额外内容，可暴露 `{ disabled }` 等插槽 props，报告说明）。
- 示例：至少 `basic`、`feedback`、`custom`。

**FitAiSources**（`packages/ai/src/sources/`，子路径 `./sources`）
- 用途：来源引用列表——序号、标题、文档信息（摘要/站点）、引用跳转。
- 类型：
  ```ts
  export interface FitAiSource {
    id: string
    title: string
    url?: string
    snippet?: string
    site?: string
  }
  export interface FitAiSourcesProps {
    sources: FitAiSource[]
    label?: string
    max?: number
  }
  ```
- 事件：`source-click`（载荷 `FitAiSource`）。若提供 `url` 且通过安全校验则新窗口打开（`target="_blank"` + `rel="noopener noreferrer"`）；仅允许 `http:`/`https:` 绝对 URL 或站内相对路径，拒绝 `javascript:`/`data:` 等危险协议并降级为不可点击/仅触发事件（需测试覆盖）。
- 插槽：`item`（自定义单项渲染，slot props 含 `source`、`index`）、`empty`（无来源时的内容）。
- 行为：列表语义（`<ol>` 或等价）；链接可访问名称；空数组行为（隐藏或渲染 empty 插槽，报告说明）；`max` 超出时的截断/折叠策略（报告说明）。
- 示例：至少 `basic`、`rich`（含 snippet/site）、`unsafe-url` 或等价安全示例（可选）。

**FitAiAttachments**（`packages/ai/src/attachments/`，子路径 `./attachments`）
- 用途：图片和文件展示、移除、状态。
- 类型：
  ```ts
  export type FitAiAttachmentStatus = 'pending' | 'uploading' | 'done' | 'error'
  export interface FitAiAttachment {
    id: string
    name: string
    size?: number
    type?: string
    url?: string
    status?: FitAiAttachmentStatus
  }
  export interface FitAiAttachmentsProps {
    items: FitAiAttachment[]
    removable?: boolean // 默认 false（原写默认 true；A04 评审接受默认 false，见 reports/A04-review.md）
    disabled?: boolean
    label?: string
    size?: FitAiActionsSize | 'sm' | 'md' | 'lg'
  }
  ```
- 事件：`remove`（载荷 `FitAiAttachment`，报告明确）、`select`（点击项，载荷 `FitAiAttachment`；不内置灯箱/弹层，由应用处理）。
- 行为：图片项显示缩略图（`<img>` 带 `alt`，加载失败回退为文件图标/名称，不破版）；文件项显示文件名 + 大小格式化（B/KB/MB）；状态呈现（uploading 加载指示/`aria-busy`、error 错误态 + 可访问错误文本、done 正常）；移除按钮可访问名称含文件名（locale 文案），`disabled` 时不触发 remove；危险 URL 不渲染为可加载资源。
- 插槽：`item`（自定义渲染）、`empty`。
- 示例：至少 `basic`（混合图片与文件）、`status`（uploading/error/done）、`removable` 或等价。

**A04 通用**：三个组件独立测试；单测覆盖 props/events/slots/状态/清理/i18n/安全 URL/键盘与 aria；e2e `tests/e2e/components/a04.spec.ts`（playground 演示页 `/demo/ai/<dir>/<example>`，明暗 + 移动端）；视觉 `tests/visual/components/a04.spec.ts` + 新基准；a11y 用例；文档 `apps/docs/ai/{actions,sources,attachments}.md`；同步计数断言与 playground/gallery 基准；`pnpm --filter @fit-apps/docs check:api`、`check:coverage` 通过。

### A05 FitAiConversations / FitAiWelcome / FitAiSuggestion

**FitAiConversations**（`packages/ai/src/conversations/`，子路径 `./conversations`，P1）
- 用途：历史会话列表——分组、切换、重命名（新建/删除由应用通过插槽或操作区提供）。
- 类型：
  ```ts
  export interface FitAiConversation {
    id: string
    title: string
    group?: string
    updatedAt?: number
    pinned?: boolean
  }
  export interface FitAiConversationsProps {
    items: FitAiConversation[]
    modelValue?: string | null
    label?: string
    renameable?: boolean
    disabled?: boolean
  }
  ```
- 事件：`update:modelValue`（切换）、`select`（载荷 `FitAiConversation`）、`rename`（载荷 `{ id, title }`，提交非空标题；空标题不提交）、`group-toggle`（若分组可折叠；报告明确）。
- 行为：分组标题渲染、当前项 `aria-current="true"` 或等价；键盘可达；行内重命名（Enter 提交、Esc 取消；失焦行为报告明确并测试）；重命名输入框可访问名称；长标题截断 + `title` 属性；明暗主题、窄容器适配。不内置持久化/后端。
- 插槽：`header`、`item`（slot props 含 `conversation`、`active`、`renaming` 或等价）、`empty`、`footer`（应用放新建按钮等）。
- 示例：至少 `basic`、`groups`、`rename`。

**FitAiWelcome**（`packages/ai/src/welcome/`，子路径 `./welcome`，P2）
- 用途：空会话欢迎区域（标题、描述、图标插画插槽、建议入口）。
- 类型：`FitAiWelcomeProps { title?: string; description?: string }`（title/description 默认 locale 文案，可覆盖）。
- 插槽：`icon`、`title`、`description`、`default`（额外内容，如 FitAiPrompts 或 FitAiSuggestion）。
- 行为：空状态语义、居中布局、明暗主题、窄容器适配；不硬编码文案（locale zh-CN/en-US）。
- 示例：至少 `basic`、`slots`。

**FitAiSuggestion**（`packages/ai/src/suggestion/`，子路径 `./suggestion`，P2）
- 用途：后续问题与推荐操作（一组可点击的推荐项）。
- 类型：
  ```ts
  export interface FitAiSuggestionItem {
    id: string
    label: string
    description?: string
    disabled?: boolean
  }
  export interface FitAiSuggestionProps {
    items: FitAiSuggestionItem[]
    label?: string
    size?: 'sm' | 'md' | 'lg'
  }
  ```
- 事件：`select`（载荷 `FitAiSuggestionItem`）；禁用项不触发。
- 插槽：`item`（slot props 含 `item`、`index`）；`empty`。
- 行为：按钮可访问（原生 button，禁用语义）；换行布局、窄容器适配；明暗主题；键盘可达。
- 示例：至少 `basic`、`custom`（插槽）。

**A05 通用**：同 A04 的组件交付要求（目录模板、单测、`tests/e2e/components/a05.spec.ts`、`tests/visual/components/a05.spec.ts` + 新基准、a11y、文档 `apps/docs/ai/{conversations,welcome,suggestion}.md`、生成器、计数断言同步、基准证据）。

### A06 FitAiThinking / FitAiToolCall

**FitAiThinking**（`packages/ai/src/thinking/`，子路径 `./thinking`，P2）
- 用途：展示业务提供的公开进度与摘要（不请求模型、不暴露隐藏推理内容；仅渲染业务传入的摘要文本/步骤）。
- 类型：
  ```ts
  export type FitAiThinkingStatus = 'pending' | 'running' | 'done' | 'error'
  export interface FitAiThinkingStep {
    id: string
    label: string
    status?: FitAiThinkingStatus
  }
  export interface FitAiThinkingProps {
    title?: string
    content?: string
    steps?: FitAiThinkingStep[]
    status?: FitAiThinkingStatus
    open?: boolean
    duration?: number
  }
  ```
- 事件：`update:open`、`toggle`。
- 行为：可折叠区域（按钮 `aria-expanded` + 区域关联）；running 状态有动画/指示但遵守 `prefers-reduced-motion`；steps 状态图标/文案；`aria-live` 状态提示（如完成）；无 `content`/`steps` 时的最小渲染；清理计时器（若有）。`open` 默认值（如 running 时展开）在报告说明。
- 插槽：`title`、`default`（自定义摘要/步骤）、`status`。
- 示例：至少 `basic`、`steps`、`collapsible`。

**FitAiToolCall**（`packages/ai/src/tool-call/`，子路径 `./tool-call`，P2）
- 用途：工具调用状态及结果展示（业务提供工具名、参数摘要、状态、结果摘要）。
- 类型：
  ```ts
  export type FitAiToolCallStatus = 'pending' | 'running' | 'success' | 'error'
  export interface FitAiToolCallProps {
    name: string
    title?: string
    status?: FitAiToolCallStatus
    arguments?: string
    result?: string
    error?: string
    open?: boolean
  }
  ```
- 事件：`update:open`、`toggle`、`retry`（错误时提供重试按钮，emit `retry`；报告明确）。
- 行为：状态标签（pending/running/success/error）含可访问文本，不只靠颜色；参数/结果用等宽/代码样式（纯文本渲染，禁止 `v-html`/HTML 注入）；长内容折叠/滚动；`aria-expanded`；明暗主题；reduced motion。
- 插槽：`icon`、`arguments`、`result`、`actions`。
- 示例：至少 `basic`、`status`（四种状态）、`collapsible`。

**A06 通用**：同 A04 交付要求（`tests/e2e/components/a06.spec.ts`、`tests/visual/components/a06.spec.ts`、a11y、文档 `apps/docs/ai/{thinking,tool-call}.md`）。

### A07 Markdown 性能优化（§7.3）

- 现状：`packages/ai/src/markdown/markdown.vue` 内容变化时重新全文解析；Shiki 动态 `import('shiki')` 按需高亮；异步竞态保护/卸载清理/纯文本降级已存在（保持）。
- 要求（逐项对照方案 §7.3）：
  1. 测量纯文本、长代码块、表格、混合 Markdown 的解析与渲染成本（方法、数据与结论，优化前后对比；可用 `apps/benchmark` 或独立基准页面 + 脚本/测试，附真实数字）。
  2. 合并同一帧内的连续流式更新（如微任务/`requestAnimationFrame` 批处理；注意 Vapor 与测试可控性，需有清理）。
  3. 缓存已经稳定完成的内容块（块级缓存，未变化块不重解析/不重建）。
  4. 对仍在生成的尾部内容做增量处理；无法保证解析一致性时回退完整解析。
  5. 避免重复高亮未变化的代码块（按块键/内容哈希缓存高亮结果）。
  6. 高亮库继续动态加载：无代码块时零高亮请求（测试/构建证据）。
  7. 保留异步竞态保护、卸载清理、加载失败纯文本降级。
  8. 对每组增量输入比较最终结果与一次性完整解析结果一致（等价测试，覆盖围栏代码块、未闭合代码块、表格、列表、行内代码等边界）。
- 不新增依赖；Shiki 版本冻结；公开 API（`FitAiMarkdownProps { content?: string }` 等）不变；无 `v-html`/HTML 注入；安全渲染保持（`tests/e2e/ai/markdown-safety.spec.ts` 通过）。
- 性能门禁：既有 `ai-markdown-streaming` 场景不回归（`pnpm test:perf`、`pnpm test:perf:scenarios` 全绿，基线/门槛不改）；可追加新场景测量（仅新增条目，附证据）。
- 报告记录：优化前后测量表、增量等价测试证据、高亮请求证据（首屏、首次高亮、全部异步资源三类指标分开统计——方案 §7.3 提到上一轮约 1.95 MB gzip 全部异步 JS、约 254 KB gzip 首次高亮新增，后续分别统计避免混用）。

### A08 BubbleList 长会话优化（§7.4）

- 现状：`FitAiBubbleList`（受控 `items`，消息 id 稳定键，`followThreshold` 默认 24，`follow-change` 事件，「新消息」按钮）。
- 要求（逐项对照方案 §7.4）：
  1. 支持向上加载历史消息：新增可选 props/事件（如 `hasMore`/`loadingHistory` + `load-history` 事件，或等价命名；在接近顶部/上滚到顶部时触发，防重复触发与 loading 态）。
  2. 历史消息插入后保持原有阅读位置（prepend 后滚动补偿，锚定原首条可见消息）。
  3. 用户主动上滚后暂停自动跟随（保留既有 followThreshold/follow-change 行为）。
  4. 新消息到达时提供回到底部按钮（保留既有「新消息」按钮，确保可访问与键盘操作）。
  5. 支持大规模消息列表的分批渲染（分批/分段渲染或等价；需真实测量大规模列表滚动与更新表现）。
  6. 测量可变高度消息的滚动表现后再决定是否引入虚拟列表（给出测量数据与结论；若引入需保证可变高度、历史 prepend 锚定、回底、键盘/屏幕阅读器与既有测试全部兼容；若不引入说明数据依据）。
  7. 保留以消息 ID 为稳定键的更新机制（流式增量不重建既有节点）。
- 兼容：既有 props/events/slots 行为不变（只允许新增可选 props/events/slots）；`FitAiChat` 组合保持；既有单测/e2e（`tests/e2e/ai/*`、`tests/e2e/components/a03.spec.ts`）通过。
- 性能门禁：既有 `ai-bubble-list-100/500/1000` 场景不回归；可追加新场景（仅新增条目，附证据）。
- 报告记录：优化前后测量表（含大规模列表与可变高度测量）、历史 prepend 位置保持测试证据、分批渲染/虚拟列表决策依据。

### A09 AI 工作台参考应用（§7.5，原 R06）

- 详见任务卡 `docs/superpowers/tasks/A09.md`：使用 Beta.3 新组件（FitAiConversations/FitAiActions/FitAiSources/FitAiAttachments/FitAiWelcome/FitAiThinking/FitAiToolCall/FitAiSuggestion）与既有 6 个 AI 组件，实现方案 §7.5 全部流程（新建及切换会话、输入消息/快捷提示词/附件、模拟流式回答、停止生成并保留已有内容、错误提示及重新生成、Markdown/代码块/来源引用、历史消息上翻与阅读位置保持、会话切换后旧请求不再更新当前会话），并接入门禁与 tarball 独立消费验证。

## 5. 与 RC.1 的衔接

- R02（`fit2/r02-api-freeze`，FITU-27）照常完成并合并入 `fit2/rc-integration`（工具 + 当前 47 组件冻结基线）。Beta.3 验收通过后 `fit2/beta3-integration` `--no-ff` 合并入 `fit2/rc-integration`；Lead 在 `.worktrees/integration` 运行 `pnpm check:api-freeze --write` 刷新基线纳入 Beta.3 新增 AI 组件并提交（`chore(api-freeze): 刷新公开 API 冻结基线（纳入 Beta.3）`），作为 RC.1 冻结基线。
- RC.1 剩余任务：R03（包审计，组件数按 Beta.3 后实际值）、R04（43 导出/332 旧测试核对）、R05（迁移参考应用）、R07（兼容矩阵，覆盖新组件与新参考应用）、R08（升级指南/FAQ/已知限制，纳入 Beta.3 新组件说明）、R09（本地候选 2.0.0-rc.1 / 1.0.0-rc.1 + `rc1-acceptance.md`）。原 R06 由 A09 取代；RC.1 在 R09 验收时复验 AI 工作台完整流程。
- 交付停留本地 `fit2/beta3-integration` → `fit2/rc-integration`；不推送、不合并 `dev-vite8`、不发布、不打 tag（除非负责人指示）。

## 6. 完成定义

- A04–A09 全部 ACCEPTED 并合并入 `fit2/beta3-integration`；Beta.3 阶段验收报告 `docs/superpowers/reports/beta3-acceptance.md`（Lead）。
- 8 个新 AI 组件交付（组件 + 文档 + 示例 + 单测 + e2e + 视觉 + a11y + tarball/消费验证）；Markdown 与 BubbleList 优化达标（含测量证据、等价/兼容测试、性能门禁不回归）；`apps/ai-workspace-example/` 完整流程验收通过（含 tarball 独立消费 + e2e + 视觉 + a11y + 文档）。
- 全量非浏览器门禁 + Chromium e2e/visual/a11y 在集成分支 tip 通过（既有已知 q04-core 外部 URL 超时环境问题按先例记录）。
