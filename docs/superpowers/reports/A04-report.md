# A04 交付报告 — FitAiActions / FitAiSources / FitAiAttachments（Beta.3）

## 一、任务信息与状态

| 项目 | 内容 |
| --- | --- |
| 任务 ID | A04（Beta.3 AI 组件体系升级） |
| 分支 | `fit2/a04-ai-actions-sources-attachments` |
| worktree | `.worktrees/a04`（`F:/CodeSpace/FitUI/.worktrees/a04`） |
| base SHA | `735ac0296286394a2a82913ffdac99ee706e53dc`（Beta.3 启动提交，含 ADR-012 与任务卡） |
| 最终代码 SHA | `04ea6b2bc0fef06b2c052777d9825230049a6fa7`（报告与 gate-logs 提交紧随其后，最终 HEAD 以 `git log -1` 为准） |
| 状态 | **READY_FOR_REVIEW** |

**原始问题与复现**：Beta.3 方案 §7.2 要求新增 8 个 AI 组件，其中 A04 需交付三个 P1 消息级辅助组件 `FitAiActions`（复制/重试/反馈/自定义操作）、`FitAiSources`（来源引用/文档信息/安全跳转）、`FitAiAttachments`（图片与文件展示/移除/状态）。任务开始前 `packages/ai/src/` 仅存在既有 6 个 AI 组件，三个新目录、locale 文案、文档页、示例、测试、生成器清单与计数断言均缺失；按 TDD 先行新增 5 个单测文件后运行 `pnpm exec vitest run` 全部失败（`Error: Failed to resolve import "../actions.vue"` 等，5 failed，exit 1，证据 `gate-logs/a04-tdd-red.log`）。

**根因**：A04 契约尚未实现；不存在三个组件的 SFC/类型/样式/示例/元数据、locale 字典与 `FitAiLocaleMessages` 扩展、生成产物与消费侧计数同步。本次按 ADR-012 §3/§4 A04 与 `docs/superpowers/tasks/A04.md` 完整落地并验证。

## 二、交付清单

三个组件目录均遵循既有模板：`<dir>.vue`（`<script setup lang="ts" vapor>`）、`types.ts`、`component.meta.ts`、`index.ts`、`style/index.css`、`examples/*.vue`、`__tests__/`（工具文件按需）。

| 组件 | 目录 | category | docs | 示例 | 单测 |
| --- | --- | --- | --- | --- | --- |
| FitAiActions | `packages/ai/src/actions/` | `feedback` | `ai/actions` | `basic` / `feedback` / `custom` | `actions.test.ts`（17） |
| FitAiSources | `packages/ai/src/sources/` | `data` | `ai/sources` | `basic` / `rich` / `unsafe-url` | `sources.test.ts`（11）+ `safe-url.test.ts`（2） |
| FitAiAttachments | `packages/ai/src/attachments/` | `data` | `ai/attachments` | `basic` / `status` / `removable` | `attachments.test.ts`（12）+ `utils.test.ts`（7） |

配套交付：

- **locale 文案**：`packages/ai/src/locale/messages.ts` 新增 `FitAiActionsLocaleMessages`（label/copy/copied/copyFailed/retry/like/dislike）、`FitAiSourcesLocaleMessages`（label/showMore(count)/showLess）、`FitAiAttachmentsLocaleMessages`（label/remove(name)/status pending|uploading|done|error），并入 `FitAiLocaleMessages` 及 zh-CN / en-US 字典；未改 `locale/index.ts`（不在任务卡允许路径，且 `FitAiLocaleMessages` 结构已包含新字段）。
- **生成与构建产物**：运行 `node internal/generators/bin/generate.mjs ai` 与 `pnpm build:ai` 同步 `packages/ai/src/{index.ts,full.ts,style.ts,generated/{manifest.json,docs-nav.json,examples.json,whitelist.ts}}`、`packages/ai/package.json`（`./actions`、`./actions/style.css`、`./sources`、`./sources/style.css`、`./attachments`、`./attachments/style.css` 等 exports/publishConfig）；resolver/vite 为 manifest 驱动无需手改。AI 组件入口 6 → 9。
- **文档页**：`apps/docs/ai/actions.md`、`apps/docs/ai/sources.md`、`apps/docs/ai/attachments.md`（DemoFrame 示例 + Props/Events/Slots/Exposes 表 + CSS Variables + 无障碍 + Vapor 说明 + 源码链接）。
- **画廊分片**：`tests/fixtures/component-gallery/src/sections/a04.vue`（根 `data-testid="gallery-a04"`，Actions 尺寸/反馈/自定义、Sources 折叠/混合安全降级、Attachments 图片+文件/状态/禁用/空态）；本地确定性缩略图 `tests/fixtures/component-gallery/public/a04-photo.svg`；`app.vue` 接线 2 行（见第十一节，供 Lead 合并前复核）。
- **浏览器验收**：`tests/e2e/components/a04.spec.ts`（12 用例）、`tests/accessibility/components/a04.spec.ts`（21 用例：9 演示 × 明暗 + 语义断言 + 画廊明暗）、`tests/visual/components/a04.spec.ts`（画廊分片明暗基准 `a04-light.png` / `a04-dark.png`）。
- **计数同步**：见第五节。
- **报告与日志**：本报告 + `gate-logs/a04-*.log`（`git add -f` 入库）+ `gate-logs/a04-build-ai-run{1,2}.sha`。

## 三、公开 API 与兼容性影响

### 新增公开组件与类型

- `FitAiActions`（`@geniusmanyxh/fit-ai/actions` 与根入口）：类型 `FitAiActionsSize`、`FitAiFeedback`、`FitAiActionItem`、`FitAiActionsProps`；事件 `copy`（`{ text: string; ok: boolean }`）、`retry`、`feedback`（`FitAiFeedback | null`）、`update:feedback`、`action`（`FitAiActionItem`）；插槽 `default`（作用域 `{ disabled: boolean; size: FitAiActionsSize }`）。
- `FitAiSources`（`@geniusmanyxh/fit-ai/sources` 与根入口）：类型 `FitAiSource`、`FitAiSourcesProps`；事件 `source-click`（`FitAiSource`）；插槽 `item`（作用域 `{ source: FitAiSource; index: number }`）、`empty`。
- `FitAiAttachments`（`@geniusmanyxh/fit-ai/attachments` 与根入口）：类型 `FitAiAttachmentStatus`、`FitAiAttachment`、`FitAiAttachmentsProps`；事件 `select`（`FitAiAttachment`）、`remove`（`FitAiAttachment`）；插槽 `item`（作用域 `{ item: FitAiAttachment; index: number; status: FitAiAttachmentStatus; disabled: boolean }`）、`empty`。

### 新增可选 API 清单（向后兼容）

- 既有 AI 组件（Bubble/BubbleList/Chat/Markdown/Prompts/Sender/ConfigProvider）**公开 API 变更 0 项**：未改名/删除任何 props/events/slots/exposes/类型字段，既有组件源码零改动。
- 新组件内部可选扩展（均已文档化）：
  - `FitAiActions`：`label` 可覆盖根 `aria-label`；默认插槽暴露 `{ disabled, size }`；自定义操作项支持可选 `danger` / `disabled`；`content` 为空/纯空白时隐藏复制按钮。
  - `FitAiSources`：`max` 仅对正数向下取整生效（向下取整为 0 视为不限）；安全 URL 才渲染外链，危险/缺省 URL 降级为 `<button>` 仅触发 `source-click`。
  - `FitAiAttachments`：`removable` 默认 `false`；`size` 可继承 ConfigProvider；`item` 插槽替换主体但保留 `<li>` 与移除按钮；图片项主体按钮由内容提供可访问名称（缩略图存在时 `img alt=name` 且可见文件名 `span` 标记 `aria-hidden`，失败/文件项由可见文件名命名）。
- 类型兼容性：`FitAiAttachmentsProps.size` 采用契约允许的 `FitAiActionsSize | 'sm' | 'md' | 'lg'`；新组件公共类型不引用内部包（`declaration-consumer.ts` 与 `declarations.test.ts` 已验证正负类型断言）。
- 依赖/锁文件/workspace catalog：零变更。

## 四、关键实现决策

1. **FitAiActions 复制与反馈**：复制按钮在 `content` 未提供/空串/纯空白或 `copyable=false` 时**隐藏**（非禁用），其余操作不受影响；复制文本使用原始 `content`（不裁剪）；`navigator.clipboard?.writeText` 缺失/抛错/拒绝均捕获并 emit `copy { text, ok: false }`，不抛错；成功/失败分别以 `已复制` / `复制失败` 经视觉隐藏 `role="status" aria-live="polite"` 播报 1800ms 后复位；重复点击清理旧计时器，`onScopeDispose` 清理计时器并置 `disposed` 丢弃卸载后完成的异步复制结果。反馈为受控 prop（`feedback`）+ 同时 emit `update:feedback` 与 `feedback`，点击当前已选项取消并 emit `null`；不使用 `defineModel()`，规避 Vapor defineModel 陷阱。`disabled` 通过原生 `disabled` 属性、根 `is-disabled` 与处理器守卫三重阻断（含自定义操作与默认插槽透传 `disabled`）。
2. **FitAiSources 安全 URL 与降级**：`isSafeSourceUrl` 裁剪首尾空白后拒绝空串、控制字符（`charCode <= 0x1f || 0x7f`）、反斜杠、`//` 协议相对地址；允许 `/`、`./`、`../`、`?`、`#` 站内相对路径；带协议仅允许 `http:`/`https:` 且要求 `^https?://` + `URL` 解析出非空 hostname（拒绝 `https:example.com`、`javascript:`、`data:`、`vbscript:`、`mailto:`、`blob:`、`file:` 等）；无协议裸相对路径允许但拒绝包含 `:` 的值。安全 URL 渲染 `<a target="_blank" rel="noopener noreferrer">`（外链图标 `aria-hidden`）；危险或缺失 URL 渲染 `<button type="button" class="fit-ai-sources__trigger">`，危险值额外标记 `is-unsafe`，不渲染 `href`/不导航，仅 emit `source-click`。列表使用 `<ol>/<li>`，序号徽标 `aria-hidden`；`sources` 为空且无 `empty` 插槽时隐藏根节点，提供 `empty` 插槽时渲染根与空态；`max` 正数向下取整折叠，切换按钮 `aria-expanded` 与 `showMore(hiddenCount)`/`showLess` 文案（zh-CN/en-US）。
3. **FitAiAttachments 图片、状态与可访问性**：图片判定 `type` 非空时严格按 `image/*`，否则按 URL 扩展名（png/jpg/jpeg/gif/webp/avif/svg，允许 `?`/`#`）回退；仅 `isSafeAttachmentUrl` 通过的值渲染 `<img>`（校验规则与来源一致并复用同套拒绝策略），危险 URL 永不进入 `src`。图片加载 `@error` 以 `${id}|${url}` 为键记录失败并回退 `aria-hidden` 文件图标，URL 变化自动重试。大小格式化仅支持 B/KB/MB（KB/MB 四舍五入至多一位小数，非法/负值/缺省返回空串不渲染）。状态缺省视为 `done`：`uploading` 列表项 `aria-busy="true"` + `aria-hidden` spinner + `role="status"` 文案；`error` danger 描边 + 可访问错误文本；`pending` 提示文本；`done` 不渲染状态文本。移除按钮仅 `removable` 时显示，`aria-label` 使用 locale `remove(name)`（zh-CN「移除 文件名」/ en-US `Remove 文件名`），`disabled` 时原生禁用且处理器守卫阻断 `select`/`remove`。`items` 为空且无 `empty` 插槽隐藏根节点；`item` 插槽替换主体但保留 `<li>`、移除按钮与状态类。
4. **无障碍修正（axe 实测）**：首轮 a11y 失败于 `label-content-name-mismatch(serious)`——主体按钮 `aria-label=文件名` 未包含可见的大小/状态文本。最终改为主体按钮不设 `aria-label`，由内容提供可访问名称；缩略图存在时 `img alt=文件名` 且可见文件名 `span` 标 `aria-hidden` 避免重复播报，失败/文件项由可见文件名命名，满足规则且读屏名称自然。
5. **Vapor/样式/清理**：三组件均 `<script setup lang="ts" vapor>`，无 `h()`/VNode/`getCurrentInstance`/`v-html`；BEM `.fit-ai-<block>`；CSS 仅语义 tokens 与 `color-mix`，含 `prefers-reduced-motion` 过渡/动画关闭块；`component.meta.ts` 分类 feedback/data/data、`docs: 'ai/<dir>'`、`status: 'stable'`；无 `defineExpose` 需求，文档 Exposes 表明确「无」。

## 五、计数同步清单

| 文件 | 同步内容 |
| --- | --- |
| `tests/unit/vite-plugin/vapor-plugin.test.ts` | FitAiResolver 新增三组件解析断言；自动导入插件新增三组件 import 断言；AI full 名称列表 7 → 10（含 `FitAiActions`/`FitAiSources`/`FitAiAttachments`）、`install` 调用次数 7 → 10、新增 defined 断言 |
| `tests/package/style-deps.test.ts` | AI 组件数 6 → 9；新增 `actions`/`sources`/`attachments` direct `[]` 与 styles 仅自身断言 |
| `tests/consumer/styles.test.ts` | 标题与断言 47 → 50（UI 41 + AI 9）；AI 组件数 6 → 9；全量 AI 样式 marker 增加 `.fit-ai-actions` / `.fit-ai-sources` / `.fit-ai-attachments` |
| `tests/treeshake/style-consumption.test.ts` | 两个用例名与断言 47 → 50；AI 组件数 6 → 9 |
| `tests/treeshake/ai-isolation.test.ts` | 场景 B 排除列表 JS/CSS 增加 `fit-ai-actions` / `fit-ai-sources` / `fit-ai-attachments`（及 `.fit-ai-*` 样式） |
| `tests/package/example-source.test.ts` | `AI_DIRS` 从 3 个扩展到全部 9 个 AI 组件目录 |
| `tests/package/declaration-consumer.ts` | `AI_REGRESSION` 新增 13 个公开类型导入/合法用例 + 4 个 `@ts-expect-error` 负向断言（feedback/sources/attachments 状态与必填校验）；`AI_APP` 模板渲染 `FitAiActions`/`FitAiSources`/`FitAiAttachments` |

**经 grep 核实无需改动的计数测试**：`tests/package/tarball.test.ts`（仅 `FitAiChat` 探针，无组件总数）、`tests/package/generator.test.ts`（仅夹具 3 组件计数，与真实 AI 清单无关）、`tests/package/examples.test.ts`（下界 `>=105` 自动发现，实际公开示例 157）、`tests/consumer/browser.test.ts`（仅 AI Chat 场景与 chat 样式 marker，无全量计数）。`tests/package/public-surface.test.ts` 遍历 manifest，自动覆盖新组件；`tests/package/examples.test.ts` 自动纳入新增 9 个示例（公开示例 157）。

## 六、视觉基准更新证据

| 基准 | 更新前（首跑失败） | 更新后结果 | 说明 |
| --- | --- | --- | --- |
| `a04-light.png` / `a04-dark.png` | 不存在（`--update-snapshots=missing` 生成 2 passed） | 新增；裸跑 2 passed | 仅新增本组件基准（`gallery-a04` locator 截图，threshold 0） |
| `gallery-light.png` / `gallery-dark.png` | 首跑：expected 1440×17864，received 1440×19052；dark 1,680,500 像素差异（ratio 0.07） | `--update-snapshots` 重生成后裸跑 2 passed | A04 分片接入 `app.vue` 导致整页增长 1188px |
| `playground-light.png` / `playground-dark.png` | 首跑：expected 1440×4993，received 1440×5281；dark 420,940 像素差异（ratio 0.06） | `--update-snapshots` 重生成后裸跑 2 passed | 9 个新示例链接 ×32px = 288px，符合 ADR-010 先例 |

证据日志：`gate-logs/a04-visual-baseline-diff.log`（首跑像素 diff）、`a04-visual-baseline-update.log`（重生成 4 基准 + 5 passed）、`a04-visual-new.log`（新基准生成）、`a04-visual.log`（最终裸跑 7 passed：a04 2 + gallery 2 + theme-baseline 3，含明暗差异像素 7,604,640 > 0）。未触碰其他任何既有基准。

## 七、门禁命令与结果（实际执行，均在最终源码状态复跑）

| 门禁 | 命令 | 结果 | 退出码 | 日志 |
| --- | --- | --- | --- | --- |
| TDD 红灯 | `pnpm exec vitest run <5 个新测试文件>`（实现前） | 5 failed（缺组件/工具） | 1 | `gate-logs/a04-tdd-red.log` |
| Lint | `pnpm lint` | 0 warnings / 0 errors（1009 文件） | 0 | `a04-lint.log` |
| Format | `pnpm format:check` | 1211 文件全部合规 | 0 | `a04-format-check.log` |
| Typecheck | `pnpm typecheck` | vue-tsc 0 errors | 0 | `a04-typecheck.log` |
| 单测 | `pnpm test:unit` | 131 文件 / 1917 用例全过（65.28s） | 0 | `a04-test-unit.log` |
| 覆盖率 | `pnpm test:coverage` | 131/1917 全过；All files Statements 98.39 / Branches 94.21 / Functions 98.98 / Lines 99.53；新组件 Lines 100%，Branches actions 94.11 / attachments 93.54 / sources 100；公共工具 13/13（100%）PASS | 0 | `a04-test-coverage.log` |
| UI 构建 | `pnpm build:ui` | 41 个组件入口构建完成 | 0 | `a04-build-ui.log` |
| AI 构建 | `pnpm build:ai` ×2 | 9 个组件入口；两次产物 SHA-256 清单（101 文件）diff 为空（幂等） | 0 | `a04-build-ai.log`、`a04-build-ai-run{1,2}.sha` |
| 包测试 | `pnpm test:package` | 11 文件 / 93 用例全过（125.59s；公开示例 157） | 0 | `a04-test-package.log` |
| Tree-shake | `pnpm test:treeshake`（与 package 串行） | 6 文件 / 37 用例全过（138.14s） | 0 | `a04-test-treeshake.log` |
| 消费测试 | `pnpm test:consumer` | 四段全过：types 3 文件/10、styles 4 文件/14、examples 1 文件/4、size-audit 1 文件/8（合计 9 文件/36 用例，441.8s） | 0 | `a04-test-consumer.log` |
| 文档构建 | `pnpm docs:build` | 构建完成 4.72s | 0 | `a04-docs-build.log` |
| 文档 API | `pnpm --filter @fit-apps/docs check:api` | 合计 41 组件，缺页 0，差异 0 条 | 0 | `a04-docs-check-api.log` |
| 文档覆盖 | `pnpm --filter @fit-apps/docs check:coverage` | 35 目录：covered 35 / pending 0 / missing 0 | 0 | `a04-docs-check-coverage.log` |
| 定向 e2e | `FIT_TEST_PORT=5450 FIT_GALLERY_TEST_PORT=5460 pnpm test:e2e:chromium tests/e2e/components/a04.spec.ts` | 12 用例 × 4 Chromium 视口 = 48 passed（43.3s） | 0 | `a04-e2e.log` |
| 文档 e2e | `FIT_TEST_PORT=5450 FIT_GALLERY_TEST_PORT=5460 FIT_DOCS_PREVIEW_PORT=5399 pnpm test:e2e:chromium tests/e2e/docs/docs.spec.ts tests/e2e/docs/d04.spec.ts` | 56 passed（2.0m，含 AI 文档 nav/页面可达与安装页复制） | 0 | `a04-e2e-docs.log` |
| 回归 e2e | `pnpm test:e2e:chromium tests/e2e/components/{a04,gallery,e04-i18n}.spec.ts`（同端口） | 112 passed（1.6m；a04 48 + gallery 32 + e04-i18n 32） | 0 | `a04-e2e-regression.log`（`a04-e2e.log` 为最终 a04 单 spec 48 passed） |
| 无障碍 | `FIT_TEST_PORT=5450 FIT_GALLERY_TEST_PORT=5460 pnpm test:a11y tests/accessibility/components/a04.spec.ts` | 21 passed（17.2s；9 演示 × 明暗 axe 零 serious/critical + 语义断言 + 画廊明暗） | 0 | `a04-a11y.log` |
| 视觉 | `FIT_TEST_PORT=5450 FIT_GALLERY_TEST_PORT=5460 pnpm test:visual tests/visual/components/{a04,gallery}.spec.ts tests/visual/theme-baseline.spec.ts` | 7 passed（13.9s） | 0 | `a04-visual.log` |
| 性能 | `pnpm test:perf` | 6 文件 / 40 用例全过（12.1s；v2 基准跑通，无基线修改） | 0 | `a04-test-perf.log` |
| 性能场景 | `pnpm test:perf:scenarios` | 1 文件 / 3 用例全过（55.0s；既有 AI 场景通过，无基线修改） | 0 | `a04-test-perf-scenarios.log` |

说明：d04 既有 spec 按自身分配端口 5358 启动 docs preview（任务卡端口 5399 用于 `docs.spec.ts` 的 `FIT_DOCS_PREVIEW_PORT` 覆盖），运行前后均 netstat 确认无 LISTENING 残留；最终收工复查 5158/5450/5460/5399/5148/5358 无 LISTENING。`pnpm test:package`/`test:treeshake` 严格串行，未与预览 dev server 并发。

## 八、浏览器验证与截图/视觉证据

- **e2e a04（Chromium desktop-1440 / laptop-1280 / tablet-768 / mobile-390）48 passed**：覆盖 Actions 复制成功/1.8s 状态恢复/剪贴板文本、剪贴板拒绝与不可用 emit `ok=false`、重试键盘 Enter、反馈选中/取消/切换、`v-model:feedback` 预设态、自定义 danger/disabled 操作与默认插槽禁用联动；Sources `<ol>` 列表语义/序号、安全链接 `target`/`rel`、source-click 载荷、rich 站点/摘要与 max 折叠展开键盘可达、危险 `javascript:`/`data:`/无链接降级按钮且无危险 href；Attachments 缩略图 `alt`/大小格式化/选择/尺寸/禁用、图片 404 回退图标不破版、pending/uploading/done/error 状态与 `aria-busy`/spinner/错误文本、危险 URL 不渲染 img、removable 移除与 `aria-label` 含文件名、disabled 阻断；三组件暗色语义色断言与移动端无横向溢出。
- **a11y 21 passed**：9 个演示 × 明暗 axe 零 serious/critical；语义断言覆盖操作组 `role=group`/`aria-label`/`aria-pressed`/`role=status aria-live=polite`/键盘 Enter、来源安全降级无危险 href、附件 `aria-busy`/错误文本/移除命名/键盘操作；画廊 A04 分片明暗 axe 通过。
- **视觉 7 passed**：新增 `a04-light.png` / `a04-dark.png`（画廊分片 locator 截图），更新并复验 `gallery-{light,dark}.png` 与 `playground-{light,dark}.png`；明暗差异像素 7,604,640 > 0。
- **回归**：docs e2e 56 passed（含 AI 文档总览/安装/导航隔离/搜索互斥/主题/复制）；gallery e2e 8 用例 × 4 视口 = 32 通过；e04-i18n 8 用例 × 4 视口 = 32 通过。
- **截图路径**：`tests/visual/__snapshots__/visual-chromium/a04-light.png`、`a04-dark.png`（另见完成摘要 artifacts 中的副本）；整页基准同目录 `gallery-*.png` / `playground-*.png`。

## 九、性能与体积变化

- 未新增任何依赖、未改 `pnpm-lock.yaml` / `pnpm-workspace.yaml` / `tests/perf/*` 基线或门槛。
- `pnpm test:perf` 40 用例全过；`apps/benchmark/run.mjs` 输出 v2 场景：button-mount 10.8ms、button-update 7.8ms、input-update 3.4ms、table-render 46ms、table-sort 64.9ms、bubble-list 34ms、streaming 30.3ms、dialog-cycle 2.5ms（结果写入被 `.gitignore` 忽略的 `apps/benchmark/results`，未入库）。
- `pnpm test:perf:scenarios` 3 用例全过；既有 AI 场景实测：`ai-markdown-streaming` median 5.5ms / min 5.3ms / normalizedMin 1.9286；`ai-bubble-list-100` 7.3 / 6.3 / 2.2759；`ai-bubble-list-500` 30.6 / 28.7 / 10.8889；`ai-bubble-list-1000` 59.9 / 56.3 / 20.8519（均在既有回归断言内，基线未改）。
- 体积/摇树：`tests/treeshake` 37 用例与 `size-audit` 8 用例全过（仅 AI 子路径按需、Core 零 AI 残留、AI Bubble 场景新组件零残留、AI full 场景包含新组件且主题仅一次）；无阈值调整。新组件独立目录、仅引入自身样式与 locale，不耦合既有 AI 组件运行时代码（`FitAiAttachments` 仅类型层引用 `FitAiActionsSize`，编译后无运行时耦合）。

## 十、两轮自检发现与修复

**第一轮（任务卡/ADR-012 逐项核对）**：
- 逐条核对三组件契约：类型/事件载荷/插槽/示例/安全 URL/复制状态与清理/i18n zh+en/无障碍/状态/空态/折叠策略/危险 URL 降级均落地并有单测+e2e 证据；meta category/docs/examples/status 与生成产物、package exports、文档三页、计数断言同步完整。
- 发现并修复：① `unsafe-url.vue` 与画廊 `a04.vue` 字符串中的字面 `</script>` 触发 SFC 解析/oxfmt 错误，改为 `'...<' + '/script>'` 拼接保持运行时 URL 不变；② lint 报控制字符正则（`no-control-regex`）与无用转义（`no-useless-escape`），安全 URL 校验改用 `charCodeAt` 循环，消除 `\/` 转义；③ `actions.test.ts` 未使用 `FitAiFeedback` 导入删除；④ 文档 attachments 无障碍表述同步最终主体按钮命名策略；⑤ `max` 向下取整为 0（如 0.5）边界改为视为不限并补单测。
- 范围核验：`packages/ui`、`internal`、`pnpm-lock.yaml`、`pnpm-workspace.yaml`、`playwright.config.ts`、`tests/perf` diff 均为空；既有 AI 组件文件零改动；未修改 `TASKS.md`；未推送/合并/tag/部署。

**第二轮（门禁与浏览器复验）**：
- e2e 首跑 4 失败（rich 折叠用例在按钮文案由「展开其余 2 条来源」变为「收起来源」后仍用旧 name locator 定位）→ 改为 `button.fit-ai-sources__toggle` 稳定定位并保留首态 name 断言，复跑 48 passed；a11y spec 同源问题一并修复。
- a11y 首跑 8 失败于 `label-content-name-mismatch(serious)`（附件主体按钮 `aria-label` 仅文件名，未包含可见大小/状态）→ 移除主体 `aria-label`、由内容提供可访问名称，缩略图存在时可见文件名 span `aria-hidden` 避免 alt 重复播报，并更新单测与文档；复跑 21 passed。
- 视觉首跑按预期失败并记录像素 diff（尺寸/像素数见第六节）→ 仅更新受影响 4 个整页基准并新增 a04 两基准；最终裸跑 7 passed。
- 最终状态复跑：lint/format/typecheck、test:unit、test:coverage、build:ui、build:ai ×2 哈希幂等、test:package → test:treeshake 串行、test:consumer、docs:build、docs check:api/coverage、e2e a04 + docs + 回归、a11y、visual、test:perf、test:perf:scenarios 全部通过；收工 netstat 无残留监听。

## 十一、剩余风险与偏差

1. **`app.vue` 接线**：按任务卡允许新增 A04 分片并接线，`tests/fixtures/component-gallery/src/app.vue` 精确 diff 为 `+import A04Section from './sections/a04.vue'` 与模板 `+    <A04Section />`（2 行，A03Section 之后）；需 Lead 合并前复核（任务卡要求）。
2. **locale/index.ts 未导出新消息接口类型**：受允许路径限制仅修改 `locale/messages.ts`；`FitAiLocaleMessages` 结构包含新字段，但 `FitAiActionsLocaleMessages` / `FitAiSourcesLocaleMessages` / `FitAiAttachmentsLocaleMessages` 未在 `locale/index.ts` 具名再导出（该模块亦非包 exports 子路径）。如需对外暴露可另行追加。
3. **仅执行 Chromium 定向浏览器门禁**：按任务卡验收执行 Chromium 四视口 e2e/a11y/visual；未在 Firefox/WebKit 跑 A04 新 spec（e2e 中已为非 Chromium 浏览器准备 clipboard stub 分支，供 Lead 全量 `test:e2e` 使用）。
4. **视觉基准为本机 Chromium 生成**：跨平台差异由既有 `maxDiffPixelRatio=0.002` 兜底；a04 基准按 `gallery-a04` 分片 locator 截图，整页顺序变化不影响；gallery/playground 整页基准已按本次实际 diff 更新，后续任务接入分片/示例仍会按先例继续增长。
5. **文档 check:api 覆盖范围**：脚本输出 41 组件（UI 侧）0 差异；AI 三页通过 d04 e2e 数据驱动 nav/可达性验证与 `check:coverage` 35/35 验证。
6. **d04 端口**：d04 既有 spec 硬编码其分配端口 5358；本次按任务卡使用 5399 跑 docs.spec，并在运行前后确认 5358/5399 空闲、无残留（未修改既有 spec）。
7. **性能场景为单次空闲运行**：`test:perf` / `test:perf:scenarios` 通过且未改基线；如需跨机复测由 Lead/Q03 统一进行。

## 十二、提交记录与结论

提交链（`735ac02..HEAD`，Conventional Commits 中文）：

1. `e499c02` `test(ai): 新增 FitAiActions/FitAiSources/FitAiAttachments 单元测试（TDD 先行，含红灯证据）`
2. `303dad5` `feat(ai): 实现 FitAiActions/FitAiSources/FitAiAttachments 纯 Vapor 组件并同步生成产物与计数断言`
3. `1c370df` `docs(ai): 新增 Actions/Sources/Attachments 文档页与画廊 A04 分片`
4. `04ea6b2` `test(ai): 新增 A04 e2e/无障碍/视觉验收与明暗基准，更新受影响整页基准`
5. `9c31ea5` `docs: 归档 A04 交付报告与门禁日志（两轮自检、基准更新证据与计数同步清单）`（本报告 + `gate-logs/a04-*.log` + 幂等哈希清单）

**结论**：A04 契约、示例、文档、生成产物、计数断言、浏览器验收、视觉基准与全量非浏览器门禁均已完成并验证通过，状态 **READY_FOR_REVIEW**；无阻塞项，等待 Lead 复核（重点：`app.vue` 2 行接线 diff 与整页基准更新证据）后集成合并。未执行 push / merge / tag / deploy。
