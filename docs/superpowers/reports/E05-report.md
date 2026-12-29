# E05 交付报告 — 设计系统完善

## 1. 任务信息

| 项 | 值 |
| --- | --- |
| 任务编号 | E05（Alpha.3） |
| 分支 | `fit2/e05-design-system` |
| Worktree | `F:/CodeSpace/FitUI/.worktrees/e05` |
| Base SHA | `b05188e287837d790be78c6f88a6dd5187109f60`（`fit2/e00-integration` 验收 tip） |
| 最终代码 SHA | `bdc73af69ab9d591d460ccff7e51fbbb22bacbd6`（实现 + 文档 + 测试；报告提交紧随其后） |
| 状态 | `READY_FOR_REVIEW` |

## 2. 原始问题与复现

设计系统在 Alpha.2 已具备 primitive / semantic 两层令牌与深海青色板，但一致性仍不足：

- 组件 CSS 直接引用 primitive 字号 / 行高 / 时长 / 缓动，阴影、透明度、字重、胶囊圆角大量硬编码；
  缺少排版、动效、状态层、阴影与遮罩的语义令牌层。
- 暗色阴影 / 遮罩仅在 Dialog / Drawer 内用 `[data-fit-theme='dark']` 局部覆盖；Message / Notification /
  Card / Menu 的阴影固定为亮色 `text-primary` 混合，暗色下出现亮色光晕。
- 交互状态不完整：Input / InputNumber / Textarea 无 readonly 视觉与状态焦点环；Select / Dropdown
  选项悬停底色写死为亮色混合，浅色下白底不可见；Pagination / Tabs / Menu / Table / Alert / Message /
  Notification / CodeBlock / Breadcrumb / Tag / Progress / AI Sender / Prompts / BubbleList 等缺少
  active / focus-visible / disabled / loading / reduced-motion 规则。
- 输入类控件 hover 规则特异性高于 focus / error 规则：鼠标点击聚焦或悬停错误控件时，边框显示
  hover 色而非 focus / danger 色。
- 无共享的组件状态矩阵数据源；docs 无状态矩阵页，主题编辑器无状态预览，视觉回归无状态矩阵基准。
- 主题编辑器状态预览若用 opacity 表达 disabled / loading，会低于 WCAG AA 对比度。

**复现**：暗色下打开 Message / Notification / Card / Menu 可见亮色阴影；Input readonly 与常态无区别；
Select / Dropdown 浅色 hover 选项白底不可见；Input 聚焦且悬停时边框为 hover 色；docs 无状态矩阵页；
主题编辑器无状态预览。

**TDD 红证据**：先写 4 个新测试文件（语义令牌、状态矩阵数据源、组件 CSS 令牌纪律与状态、主题编辑器
状态预览），执行
`pnpm exec vitest run tests/unit/theme/semantic-tokens.test.ts tests/unit/theme/state-matrix.test.ts tests/unit/theme/component-states.test.ts tests/unit/theme-editor-states.test.ts`
→ `Test Files 4 failed (4)`、`Tests 36 failed | 4 passed (40)`、`EXIT: 1`。日志归档：
`gate-logs/e05-tdd-red.log`。

## 3. 根因

- 令牌层缺少第三级补充语义层（排版 / 动效 / 状态 / 阴影 / 遮罩），组件各自硬编码数值与颜色混合。
- 暗色阴影 / 遮罩用组件级 `[data-fit-theme='dark']` 覆盖，只有 Dialog / Drawer 覆盖到，其余组件遗漏；
  且组件覆盖无法随嵌套 Provider 局部主题传递。
- 状态规则缺失或选择器优先级倒挂：hover 规则特异性高于 focus-within / 状态类规则。
- 状态矩阵没有单一事实源，文档、编辑器、视觉回归无法共享状态清单与单元格标识。
- 主题编辑器状态预览缺少数据源与可读的 disabled / loading 视觉方案。

## 4. 改动范围

### 主题令牌层（`packages/theme/src`）

- `styles/primitive.css` 新增 13 个令牌：`--fit-radius-pill` / `--fit-radius-circle`；
  `--fit-duration-spin` / `-pulse` / `-bounce` / `-indeterminate` / `-progress`；
  `--fit-ease-standard` / `-linear` / `-in-out`；`--fit-font-weight-regular` / `-medium` / `-semibold`。
- 新增 `styles/semantic-tokens.css`：
  - 排版语义别名 `--fit-text-{aux,body,title,page-title}-{size,line-height}`（8 个）；
  - 动效语义别名 `--fit-motion-duration-*`（fast / base / overlay / spin / pulse / bounce /
    indeterminate / progress / shimmer）与 `--fit-motion-ease-*`（standard / linear / in-out）；
  - 状态层 `--fit-opacity-disabled`（0.5）/ `--fit-opacity-loading`（0.7）；
  - 明暗两套 `--fit-shadow-xs/sm/md/lg`、`--fit-color-overlay-mask`、`--fit-state-hover-bg`（6%）、
    `--fit-state-active-bg`（10%），并同步 `@media (prefers-color-scheme: dark) :root:not([data-fit-theme])`
    无 JS 兜底。
- `styles/index.css` 聚合顺序改为 primitive → semantic → semantic-tokens → base。
- 新增 `state-matrix.ts`：`FitStateKey`（default / hover / active / focus / disabled / loading / readonly /
  error）、`FIT_STATE_MATRIX_STATES`（8 状态中文标签与说明）、`FIT_STATE_MATRIX_COMPONENTS`
  （25 个组件：button / input / input-number / textarea / select / checkbox / radio / switch / form /
  table / pagination / tabs / menu / dialog / drawer / tooltip / popover / dropdown / alert / message /
  notification / ai-sender / ai-prompts / ai-bubble / ai-chat）、`getStateMatrixComponent`、
  `getStateMatrixStatesFor`、`getStateMatrixCellId`（`state-matrix-<id>-<state>`）；从
  `packages/theme/src/index.ts` 导出。

### 组件样式（`packages/ui/src` 33 个 CSS + `packages/ai/src` 6 个 CSS）

- 全部组件 CSS 迁移到语义令牌：字号 / 行高 → `--fit-text-*`；时长 / 缓动 → `--fit-motion-*`；
  阴影 → `--fit-shadow-*`；禁用 / 加载透明度 → `--fit-opacity-*`；字重 → `--fit-font-weight-*`；
  胶囊 / 圆形圆角 → `--fit-radius-pill/circle`；组件专属尺寸改为 `--_fit-*` 组件变量
  （dialog width、dropdown min-width、tooltip max-width、select 尺寸、progress height、skeleton rect、
  badge height、avatar icon ratio、bubble 尺寸、loading delay、tabs indicator、card hover lift、
  code-block line-number width、switch thumb inset、popover arrow、message/notification 位移等）。
- 删除组件内 `[data-fit-theme='dark']` 覆盖：Dialog / Drawer / Dropdown / Select / Popover / Tooltip
  改用语义阴影与遮罩；Message / Notification / Card / Menu 阴影改用明暗两套语义令牌（修复暗色光晕）。
- 状态补齐：
  - Input / InputNumber / Textarea：readonly 视觉（页面底色 + 弱边框）、error / success / warning
    焦点环色、InputNumber hover / active / readonly 按钮、reduced-motion；
  - Select：wrapper active、error / success / warning 焦点环、选项 `.is-active` 状态层（修复浅色白底）、
    `.is-selected` 主色 8% 底与 `.is-selected.is-active` 14%、disabled 透明度、reduced-motion；
  - Dropdown：菜单项 hover / focus 状态层（修复浅色不可见）、active、disabled 透明度、reduced-motion；
  - Switch：未选中 active、loading / disabled 透明度、reduced-motion；
  - Pagination：prev / next / item active、当前页 hover、背景 active、输入 / 选择 hover、整体禁用透明度、
    reduced-motion；
  - Tabs：tab active、关闭按钮 active + focus-visible、新增按钮 active / disabled、卡片 hover、
    reduced-motion；
  - Menu：item active、disabled 透明度、reduced-motion；
  - Dialog / Drawer：遮罩与阴影语义令牌、关闭按钮 hover / active、reduced-motion；
  - Alert / Message / Notification：关闭按钮 active、reduced-motion；
  - Form：错误标签 danger 色（禁用经上下文传导到控件，不降低标签对比度）；
  - Table：行 active、可排序表头 hover 状态层、排序按钮 hover / active、reduced-motion；
  - CodeBlock：复制按钮 focus-visible + active + transition + reduced-motion；
  - Breadcrumb：链接 active、disabled 透明度、reduced-motion；
  - Tag：关闭按钮 active、disabled 透明度、reduced-motion；
  - Progress：reduced-motion（关闭 striped-flow / indeterminate / rotate 与过渡）；
  - AI Sender：loading 主色边框、disabled 页面底色与弱边框、error 焦点环 danger、透明度令牌、
    reduced-motion；
  - AI Prompts：disabled 透明度、reduced-motion；
  - AI Bubble：reduced-motion（关闭 dot / cursor 动画）；
  - AI BubbleList：新消息按钮 hover / active / disabled + transition + reduced-motion、图标尺寸令牌；
  - AI Markdown：链接 active；
  - Button / Card / Checkbox / Radio / Loading / Skeleton 等补 reduced-motion；Loading / Skeleton
    动效令牌化。
- 修复 hover 与 focus / 状态规则优先级：Input / Textarea / InputNumber / Select / AI Sender / Checkbox /
  Radio 的 hover 规则改用 `:where(...)` 排除 `:focus-within` 与 error / success / warning 状态，
  保证聚焦与校验状态边框不被 hover 覆盖。

### 示例与生成物

- 新增 `packages/ui/src/config-provider/examples/state-matrix.vue`（7 个 section：buttons / inputs /
  choices / selection / feedback / overlays / table-form；单元格 testid 为 `state-matrix-<组件>-<状态>`）。
- 新增 `packages/ai/src/chat/examples/state-matrix.vue`（4 个 section：sender / prompts / bubble / chat）。
- 更新 `packages/ui/src/config-provider/component.meta.ts`、`packages/ai/src/chat/component.meta.ts`
  的 examples 清单，运行生成器更新 `packages/{ui,ai}/src/generated/{examples,docs-nav,manifest}.json`。

### 文档与主题编辑器（`apps/docs`）

- 新增 `apps/docs/.vitepress/theme/StateMatrix.vue`（消费共享数据源渲染状态覆盖矩阵表，单元格 testid
  由 `getStateMatrixCellId` 生成）。
- 新增 `apps/docs/theme/states.md`（状态定义与覆盖矩阵 + 基础组件 / AI 组件状态演示 DemoFrame +
  状态规范）；侧边栏 `/theme/` 增加「组件状态矩阵」；全局注册 `StateMatrix`。
- 重写 `apps/docs/theme/tokens.md`（完整令牌清单）、更新 `colors.md`、`dark-mode.md`、`editor.md`。
- 主题编辑器：`theme-model.ts` 新增 `StatePreviewItem`、`STATE_PREVIEW_ITEMS`、`buildStatePreviewVars`
  （品牌四变量 + 高度 / 圆角变量，随明暗 / 品牌 / 尺寸 / 圆角联动）；`ThemeEditor.vue` 渲染状态预览条
  （`data-testid="theme-editor-state-preview"` / `theme-editor-state-<state>`）；`theme-editor.css`
  增加状态预览样式（disabled / loading 使用可读对比度方案，不使用 opacity）。

### 测试

- 新增单测：`tests/unit/theme/semantic-tokens.test.ts`、`tests/unit/theme/state-matrix.test.ts`、
  `tests/unit/theme/component-states.test.ts`、`tests/unit/theme-editor-states.test.ts`。
- 新增视觉回归：`tests/visual/components/e05-state-matrix.spec.ts`（7 个 UI section × 明暗、4 个 AI
  section × 明暗、6 个交互单元格 × 明暗、数据源覆盖断言；新增 34 张基准）。
- 新增 e2e：`tests/e2e/components/e05-design-system.spec.ts`（暗色 / 亮色语义令牌与阴影遮罩、明暗对比度、
  品牌色传递与动态切换、reduced-motion、组件状态计算样式）；新增集成场景
  `tests/e2e/fixtures/integration/scenes/brand-teleport.vue` 并在 `host.ts` 注册。
- 新增无障碍：`tests/accessibility/components/e05-state-matrix.spec.ts`（两个矩阵示例页明暗 axe）；
  `tests/accessibility/docs/q04-docs.spec.ts` 页面清单增加 `/theme/states.html`。
- 视觉基准更新（均有 diff 证据，见第 7 节）：`a02-{light,dark}.png`、`q04-state-input-*.png`（8 张）、
  `playground-{light,dark}.png`。

## 5. 公共 API 与兼容影响

### 新增公开 API

- `@fit-internal/theme` 根入口新增导出：
  - `FIT_STATE_MATRIX_STATES`、`FIT_STATE_MATRIX_COMPONENTS`、`getStateMatrixComponent`、
    `getStateMatrixStatesFor`、`getStateMatrixCellId`；
  - 类型 `FitStateKey`、`FitStateDefinition`、`FitStateMatrixComponent`。
- 新增 CSS 令牌（`@fit-internal/theme/styles` 聚合输出）：
  - primitive：`--fit-radius-pill`、`--fit-radius-circle`、`--fit-duration-spin` / `-pulse` / `-bounce` /
    `-indeterminate` / `-progress`、`--fit-ease-standard` / `-linear` / `-in-out`、
    `--fit-font-weight-regular` / `-medium` / `-semibold`；
  - semantic-tokens：`--fit-text-*`（8）、`--fit-motion-duration-*`（9）、`--fit-motion-ease-*`（3）、
    `--fit-opacity-disabled` / `--fit-opacity-loading`、`--fit-shadow-xs/sm/md/lg`、
    `--fit-color-overlay-mask`、`--fit-state-hover-bg`、`--fit-state-active-bg`（明暗两套 + 无 JS 兜底）。
- 组件内部变量统一 `--_fit-<组件>-` 前缀（私有，不构成公共 API）。

### 兼容性

- 保留深海青色板与既有 15 组语义色不变；既有 `tests/unit/theme/tokens.test.ts`、
  `tests/unit/theme-editor.test.ts` 精确断言全部保持通过（未修改既有断言）。
- 移除组件内未文档化的内部变量 `--fit-dialog-mask` / `--fit-drawer-mask` / `--fit-drawer-shadow`
  与 `[data-fit-theme='dark']` 组件覆盖，统一改由语义令牌驱动；嵌套 Provider 局部主题可传递到浮层。
- 视觉变化均为预期改进：暗色阴影 / 遮罩统一（无亮色光晕）、Input / InputNumber / Textarea readonly
  视觉、Select / Dropdown 浅色 hover 可见、AI Sender disabled / loading 视觉、Form 禁用标签保持可读对比度。
- 无新增依赖、无锁文件改动、无跳过 / 删除既有测试。

## 6. 测试命令、结果与退出码

| 命令 | 结果 | 退出码 |
| --- | --- | --- |
| `pnpm exec vitest run tests/unit/theme/semantic-tokens.test.ts tests/unit/theme/state-matrix.test.ts tests/unit/theme/component-states.test.ts tests/unit/theme-editor-states.test.ts`（TDD 红） | 4 files failed；36 failed / 4 passed（40） | 1（红证据，归档 `gate-logs/e05-tdd-red.log`） |
| `pnpm test:unit` | 95 files / 1326 tests passed | 0 |
| `pnpm test:coverage` | All files 99.21% stmts / 95.45% branch / 99.36% funcs / 99.85% lines；公共工具 13/13（100%） | 0 |
| `pnpm test:package` | 11 files / 93 tests passed | 0 |
| `pnpm test:treeshake` | 6 files / 37 tests passed | 0 |
| `pnpm test:consumer` | 8 files / 35 tests passed（types 9、styles 14、examples 4、size-audit 8） | 0 |
| `pnpm docs:build` | build complete | 0 |
| `pnpm --filter @fit-apps/docs check:api` | 35 组件，缺页 0，差异 0 条 | 0 |
| `pnpm --filter @fit-apps/docs check:coverage` | 35 目录 covered 35 / pending 0 / missing 0 | 0 |
| `pnpm build` | UI / AI 构建完成 | 0 |
| `pnpm lint` | 0 warnings / 0 errors（804 files） | 0 |
| `pnpm format:check` | 全部匹配（983 files） | 0 |
| `pnpm typecheck` | vue-tsc 通过 | 0 |
| `pnpm test:visual` | 94 passed（含新增 35 个矩阵用例） | 0 |
| `pnpm test:a11y` | 300 passed（含新增矩阵 4 + docs states 2） | 0 |
| `FIT_TEST_PORT=5390 FIT_GALLERY_TEST_PORT=5400 pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --project=chromium-desktop-1440 tests/e2e/components/e05-design-system.spec.ts` | 8 passed | 0 |
| 既有 e2e 回归（chromium-desktop-1440）：`tests/e2e/integration`（16）、`tests/e2e/components`（163）、`tests/e2e/ai`（13）、`tests/e2e/docs/d05.spec.ts`（9） | 201 passed（d05 首次因残留 docs preview 占用 5359 失败，清理后 9 passed） | 0 |

说明：本机仅安装 Chromium（Playwright 1.66.1），Firefox / WebKit 未在本地运行；e2e 断言对
`color-mix` 计算值使用正则匹配（兼容 `rgba(...)` 与 `color(srgb ... / a)` 序列化差异）。

## 7. 浏览器验证与截图

真实浏览器（Chromium，1440×900）验证：

- **暗色语义令牌**：`state-matrix?theme=dark` 下 `--fit-color-bg-page` / `surface` / `elevated` /
  `text-primary` / `border` / `border-control` / `primary` / `on-primary` 计算值；Dialog / Drawer /
  Message / Notification / Tooltip / Popover / Dropdown 的暗色表面、暗色阴影（`bg-page 60%`）与遮罩
  （`bg-page 72%`）；亮色对应阴影与遮罩（`text-primary` 8% / 12% / 14% / 16%，遮罩 45%）。
- **对比度**：明暗两套正文 / 次要文字 / 主色 / 主色前景 / 控件边界，以及实际渲染的按钮、对话框标题、
  输入文本、消息文本均满足 WCAG AA（`meetsContrast`）。
- **品牌色传递**：`brand-teleport` 场景验证 `#0369a1` → 动态切换 `#b91c1c` 后，Dialog / Drawer /
  Select 下拉 / Tooltip / Popover / Dropdown / MessageHost / NotificationHost / 全屏 Loading 全部
  Teleport 浮层继承 `data-fit-theme` 与品牌四变量；暗色切换后浮层继承暗色语义令牌与品牌色。
- **减少动效**：`page.emulateMedia({ reducedMotion: 'reduce' })` 下按钮过渡关闭、spinner 动画关闭、
  AI 气泡 dot / cursor 动画关闭；恢复 `no-preference` 后动画恢复。
- **组件状态**：Button default / hover / active / focus / disabled / loading；Input default / hover /
  focus / readonly / error / disabled；Select 选中项与悬停项状态层（明暗两套）；Dropdown 菜单项 hover /
  disabled；Form 禁用控件透明度与错误标签 danger 色；AI Sender default / hover / focus / disabled /
  loading / error；AI Prompts hover / disabled；AI Bubble error 边框。
- **无障碍**：两个状态矩阵示例页明暗 axe 零 serious/critical；docs `/theme/states.html` 与
  `/theme/editor.html` 明暗 axe 零 serious/critical。

截图（`~/.capy/work/e05/shots/`）：

- `matrix-light.png` / `matrix-dark.png`：基础组件状态矩阵整页；
- `ai-matrix-light.png` / `ai-matrix-dark.png`：AI 组件状态矩阵整页；
- `brand-dialog-light.png` / `brand-drawer-switched.png` / `brand-dialog-dark.png`：品牌色传递与暗色浮层；
- `docs-states-light-top.png` / `docs-states-light-demo.png` / `docs-states-dark-top.png`：docs 状态矩阵页
  （矩阵表 + 真实示例 iframe ready）；
- `docs-editor-light.png` / `docs-editor-dark.png`：主题编辑器状态预览条。

视觉基准更新 diff 证据（`~/.capy/work/e05/diffs/`）：

- `a02-{light,dark}-diff.png`：AI Sender disabled 底色 / 弱边框与 loading 主色边框（预期状态补齐）；
- `q04-state-input-{hover,focus,disabled}-{light,dark}-diff.png`、
  `q04-state-textarea-focus-{light,dark}-diff.png`：Input / InputNumber / Textarea readonly 视觉
  （预期状态补齐；焦点环与 hover 区域未变化）；
- `playground-{light,dark}-diff.png`：playground 首页新增两个状态矩阵示例链接导致的列表位移（预期）。

## 8. 性能与体积变化

- 无新增运行时依赖；`packages/theme` 新增 `state-matrix.ts` 为纯数据与纯函数，可被 tree-shake。
- 组件 CSS 仅做令牌替换与状态规则补齐；构建产物 `packages/ui/dist/style.css` 约 138.7 KB、
  `packages/ai/dist/style.css` 约 31.4 KB（未压缩），`pnpm test:treeshake` 与 consumer `size-audit`
  全部通过，未触发体积预算回归。
- 主题样式新增 `semantic-tokens.css`（约 3 KB 未压缩），随 `@fit-internal/theme/styles` 一次性引入。

## 9. 两轮评审发现与修复

### 第一轮（功能与实现自查）

1. **状态矩阵示例与品牌场景的 Dropdown 菜单未渲染**：`FitDropdownMenu` 放在默认插槽，而
   `FitDropdown` 只暴露 `trigger` / `menu` 具名插槽，菜单被丢弃。修复：两处示例改为
   `<template #menu>`，并重新生成 examples.json；视觉基准中下拉菜单恢复可见。
2. **hover 规则覆盖 focus / 校验状态边框**：Input / Textarea / InputNumber / Select / AI Sender /
   Checkbox / Radio 的 hover 选择器特异性高于 focus-within 与 error / success / warning 规则。
   修复：hover 规则改用 `:where(...)` 排除 `:focus-within` 与状态类，e2e 验证聚焦输入边框为
   `rgb(15, 118, 110)`、错误输入焦点环为 danger 色。
3. **Form 禁用标签 opacity 导致 axe 对比度失败**：`.fit-form.is-disabled .fit-form-item__label`
   0.5 透明度使标签对比度降至 2.12:1。修复：移除标签降透明度（禁用经表单上下文传导到控件本身），
   同步更新单测与 e2e 断言（改为断言禁用输入控件 opacity 0.5）。
4. **状态矩阵 Switch 缺少可访问名**：axe `button-name` critical。修复：示例为每个 Switch 增加
   `aria-label`。
5. **主题编辑器状态预览 disabled / loading 使用 opacity 导致 axe 对比度失败**：改为可读的
   disabled（页面底色 + 次要文字）与 loading（主色底 + 虚线 on-primary 边框）方案。
6. **Tooltip 默认单元格被 stage 裁剪**：默认 placement=top 在 `overflow: hidden` 的舞台内不可见。
   修复：矩阵示例 Tooltip 改为 `placement="bottom"`，重新生成基准。
7. **Popover 断言目标错误**：`.fit-popover` 为透明定位容器，背景与阴影在 `.fit-popover__content`；
   修正 e2e 选择器。
8. **未使用代码与格式**：移除未使用的 `hasRule` 辅助函数（lint error）；对新增 / 修改文件执行
   oxfmt；修正 oxfmt 换行后 input-number / select 单测正则（压缩空白后匹配）。

### 第二轮（需求符合性与边界复核）

1. **验收项逐条核对**：semantic-variables（primitive + semantic-tokens + 文档令牌清单）、states
   （7 类状态 + 组件规则 + 单测 / 视觉 / e2e 证据）、dark-mode（边框 / 文本 / 浮层 / 禁用真实浏览器
   计算样式与对比度）、brand-propagation（全部 Teleport 浮层 + 动态切换）、reduced-motion（全局 +
   组件级 + e2e 媒体模拟）、state-matrix（共享数据源 + docs + 编辑器 + 视觉回归）均满足。
2. **死令牌清理**：`--fit-state-focus-ring-width/offset` 别名无任何消费方（组件与 base.css 均使用
   primitive 焦点环令牌且既有测试断言 primitive 引用），移除该别名并同步文档与单测，避免无效 API。
3. **文档准确性**：核对 `colors.md` 对比度数值（浅主按钮白字 5.47:1、深主按钮深字 8.70:1）、
   `dark-mode.md` 对比度声明与令牌清单，均与实现 / 单测一致；更新 `packages/theme/src/index.ts`
   样式入口注释为四段聚合顺序。
4. **边界与约束**：未修改 `tests/fixtures/`、`EDITOR_DEMOS` 既有 5 项、既有 token / 主题编辑器精确
   断言；未新增依赖 / 锁文件；未跳过 / 删除测试；`git diff --check` 通过；仅提交任务范围内文件。

## 10. 剩余风险

- 本机仅安装 Chromium，Firefox / WebKit 未在本地运行 e2e / 视觉 / 无障碍；e2e 颜色断言已用正则
  兼容 `color-mix` 跨浏览器序列化差异，视觉基准按仓库约定仅 Chromium。
- 组件 hover 规则使用 `:where()` 降低特异性，要求现代浏览器（Chrome 88+ / Firefox 78+ / Safari 14+），
  与 Vue 3.6 / Vite 8 目标环境一致。
- 12 张既有视觉基准已按 diff 证据更新（AI Sender 状态、Input / InputNumber / Textarea readonly、
  playground 首页新增示例链接），需评审时确认 diff 图符合预期。
- 状态矩阵示例页为静态摆拍（hover / active / focus 单元格由视觉回归与 e2e 驱动真实交互），
  不替代组件交互测试；docs 状态页的示例 iframe 依赖 playground 服务可用。
- 主题编辑器状态预览为静态视觉样本，不承载交互逻辑；其变量随编辑器状态实时联动。

## 11. 提交列表

| 提交 | 说明 |
| --- | --- |
| `51a761f` | feat(theme): 补齐语义令牌层与组件状态矩阵数据源 |
| `868d2d2` | style(ui): 组件样式迁移语义令牌并补齐交互状态 |
| `f89163c` | style(ai): 迁移 ai 组件样式至语义令牌并补齐交互状态 |
| `5cc2b68` | feat(docs): 新增组件状态矩阵文档页与主题编辑器状态预览 |
| `8fe8f3e` | test(visual): 新增状态矩阵视觉基准并更新受影响基线 |
| `bdc73af` | test(e2e): 新增设计系统真实浏览器验收与状态矩阵无障碍测试 |
| 报告提交 | docs(reports): 归档 E05 设计系统完善交付报告（本文件） |

## 12. 状态

`READY_FOR_REVIEW`
