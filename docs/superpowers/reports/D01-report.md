# D01 交付报告 — VitePress 文档壳（导航隔离 / DemoFrame 协议桥 / 分区搜索 / 响应式布局）

- 角色：D01（文档工程师）
- 分支：`fit2/d01-docs-shell`
- 基准 SHA：`beb3c80`
- 实现 tip SHA：`0ec91cb`（本报告提交后为分支 tip，见 `git log`）
- 状态：**READY_FOR_REVIEW**（附 2 项基线既有偏差说明，见「偏差与阻塞」，均非 D01 引入、超出 D01 权限）

---

## 1. 交付范围

允许路径内交付（未触碰公共配置 / 锁文件 / shared / theme / composables / 生成产物 / playwright 配置 / internal/testing）：

- `v2/apps/docs/.vitepress/config.ts` — 站点配置
- `v2/apps/docs/.vitepress/theme/` — `index.ts` / `Layout.vue` / `DemoFrame.vue` / `DemoPanel.vue` / `custom.css` / `demo-bridge.ts` / `__tests__/demo-bridge.test.ts`
- `v2/apps/docs/vitest.config.ts` — 文档侧本地单测配置（见偏差 1）
- `v2/apps/docs/` 页面 — 首页（home 双产品入口）、`guide/{introduction,installation,quick-start,vapor,migration}.md`、`theme/{colors,dark-mode,tokens,editor}.md`、`components/{index,installation}.md`、`ai/{index,installation}.md`、`changelog/index.md`
- `v2/tests/e2e/docs/docs.spec.ts` — 文档壳 e2e（9 项）

未创建 `components/{button,icon,divider}.md`（归 C01）；`theme/editor.md` 与 `changelog/index.md` 为占位（分别归 D05 / 发布流程）。

## 2. 关键实现

### 2.1 导航强制隔离

- 侧边栏四区独立：`/guide/`、`/components/`、`/ai/`、`/theme/`。
- 组件侧边栏由各自 `packages/{ui,ai}/src/generated/docs-nav.json` 驱动（显式 `utf-8` 读取），基础侧栏不含任何 `FitAi*` 项，AI 侧栏不含基础组件项（e2e 断言 href 前缀互斥）。
- 分区搜索：local search + `miniSearch.searchOptions.filter`（自包含函数，经 VitePress `serializeFunctions` 还原），在 `/components/` 页只搜 `/components/` 文档、`/ai/` 页只搜 `/ai/` 文档，其余页面全站。
- 组件 md 尚未落盘的导航链接经计算加入 `ignoreDeadLinks`（遍历两份 nav 的 `docs` 字段，`fs.existsSync` 缺失才容忍），C 系列 / A 系列补页后自动收紧。

### 2.2 DemoFrame ↔ Playground 协议桥（ADR-003）

- 协议唯一事实源 `packages/shared/src/demo-protocol.ts`；docs 包禁新增依赖（frozen lockfile），vitepress `vite.resolve.alias` 将 `@fit-internal/shared` 指向 shared 源码入口。
- `demo-bridge.ts`（纯逻辑，jsdom 可单测）：入站校验顺序 `event.origin → event.source → isFitDemoMessage → 示例 id`；出站 `postMessage` 补齐 `source/version/id` 并限定 `targetOrigin`。
- 模块级注册表 `registerDemoBridge / unregisterDemoBridge / sendDemoCommand`：DemoPanel 按演示 ID 广播命令到页面内全部同名 DemoFrame。

### 2.3 DemoFrame / DemoPanel 组件 API

`DemoFrame`（全局注册，md 内直用）：

| Prop | 类型 | 说明 |
| --- | --- | --- |
| `demo` | `string`（必填） | 演示 ID：基础 `core/<dir>/<name>`，AI `ai/<dir>/<name>` |
| `title` | `string?` | 工具条标题，缺省显示 demo id |
| `base` | `string?` | Playground 基址，优先级 `prop > window.__FIT_DEMO_BASE__ > http://localhost:5100` |

行为：仅客户端挂 iframe；src 携带 `parentOrigin` 与初始 `theme`；`demo:ready/resize` 驱动高度；`demo:error` 或 10s 无 ready 进入错误态（重试按钮重建 iframe 并重启计时）；站点明暗切换只发 `demo:update-theme` 命令不重载 iframe；卸载时 dispose + 注销 + 清计时器。工具条：查看源码 / 复制（`import.meta.glob` raw 内联示例源码）/ 独立打开。测试锚点：`demo-frame-iframe/error/retry/loading`，根节点 `data-demo` / `data-status`。

`DemoPanel`：

| Prop | 类型 | 说明 |
| --- | --- | --- |
| `demo` | `string`（必填） | 目标演示 ID |
| `controls` | `DemoControl[]`（必填） | `{ key, label, type: 'select'\|'switch'\|'text', options?, default? }` |

行为：控件变更广播 `demo:update-props`（全量当前值）；重置按钮恢复默认值并广播 `demo:reset`。锚点：`demo-panel` / `demo-panel-reset`。

### 2.4 布局与主题

- 顶栏 64（默认）、侧栏 248（`--vp-sidebar-width`）、右侧大纲 200、正文 ≤960（`custom.css` 以 `!important` 覆盖 VPDoc scoped 样式）；<1280 隐藏大纲、<960 侧栏抽屉（VitePress 默认断点即符合）。
- `Layout.vue` 将站点明暗同步到 `document.documentElement` 的 `data-fit-theme`（SSR 守卫）。
- 深海青品牌色暂置 `--vp-c-brand-*`（正式色板由 D05 定稿）。
- dev 端口 `FIT_DOCS_PORT ?? 5105` strictPort。

## 3. 验收证据

所有命令在 `H:\MyCodeSpace\FitUI\.worktrees\d01\v2` 执行。

### 3.1 协议桥单测（TDD）

- 先写测试：模块缺失导致失败（红）；实现后全绿。
- 命令：`pnpm exec vitest run --config apps/docs/vitest.config.ts`
- 输出（节选，退出码 0）：

  ```
  Test Files  1 passed (1)
       Tests  17 passed (17)
  ```

- 覆盖：origin / source / 结构 / id 四重入站校验、ready/resize/error 分发、三类命令出站信封与 targetOrigin、注册表多路广播与注销、dispose 后不再响应。

### 3.2 构建

- 命令：`pnpm --filter @fit-apps/docs build`
- 输出：`build complete in 6.81s.`（vitepress 2.0.0-alpha.21 / vite 8.4.5，退出码 0，无死链报错）

### 3.3 e2e（chromium-desktop-1440）

- 命令：`FIT_TEST_PORT=5315 FIT_GALLERY_TEST_PORT=5325 pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --project=chromium-desktop-1440 tests/e2e/docs`
- spec 自管生命周期：beforeAll build + 起 `vitepress preview --port 5335`，afterAll Windows `taskkill /T /F` 杀进程树；Playground 演示以 `page.route('**/demo/**')` 假页面按协议应答。
- 输出（节选，退出码 0）：

  ```
  ok 1 布局尺寸：顶栏 64 / 侧栏 248 / 大纲 200 / 正文 ≤960
  ok 2 响应式：<1280 隐藏大纲，<960 侧栏变抽屉，390 无横向溢出
  ok 3 导航隔离：基础侧栏无 AI 项，AI 侧栏无基础项
  ok 4 分区搜索：基础分区搜不到 AI 独有内容，AI 分区可以
  ok 5 DemoFrame：ready 定高、resize 跟随、源码与独立打开
  ok 6 DemoPanel：属性命令与重置命令按协议下发
  ok 7 主题联动：站点切换暗色同步 data-fit-theme 与 iframe 命令
  ok 8 DemoFrame：demo:error 进入错误态并可重试恢复
  ok 9 DemoFrame：无 ready 超时进入错误态（__FIT_DEMO_BASE__ 注入）
  9 passed (40.5s)
  ```

- 修复过程（真实断言驱动）：①<960 侧栏入口实为 VPLocalNav「菜单」按钮而非 NavBar hamburger；②分区搜索验证词需 CJK 分词后仍为分区独有（改用「单独」）；③复制断言需授予 clipboard 权限。

### 3.4 门禁

- `pnpm lint`：`Found 0 warnings and 0 errors.`（135 文件）
- `pnpm typecheck`（vue-tsc）：退出码 0
- `pnpm exec oxfmt --check apps/docs/.vitepress/config.ts apps/docs/.vitepress/theme apps/docs/vitest.config.ts tests/e2e/docs`：`All matched files use the correct format.`（10 文件）
- `pnpm format:check`：仅剩基线既有 2 文件失败（见偏差 2），D01 全部文件通过。

## 4. 提交清单（Conventional Commits，未 push / merge）

| SHA | 说明 |
| --- | --- |
| `15d3447` | feat(docs): DemoFrame 协议桥接与注册表（TDD，17 项协议校验单测） |
| `3ebdb79` | feat(docs): 文档壳配置、主题与页面（导航隔离/分区搜索/DemoFrame·DemoPanel） |
| `182662e` | test(docs): 文档壳 e2e 验收（布局尺寸/导航隔离/分区搜索/演示协议/响应式，chromium 9 项） |
| `0ec91cb` | style(docs): oxfmt 格式化指南与主题页 Markdown 表格 |

## 5. 偏差与阻塞

1. **本地 vitest 配置**：根 vitest projects 不扫 docs、根 tsconfig exclude apps/docs，且公共配置禁改 → 在允许路径内新增 `apps/docs/vitest.config.ts`（jsdom，alias shared 源码），以 `--config` 显式运行。建议 Lead 后续将 docs 单测并入根 projects。
2. **format:check 基线既有失败**：`packages/ai/src/full.ts` 与 `packages/ai/src/generated/whitelist.ts` 在基准 `beb3c80` 即不合规（非 D01 文件、禁改），全仓 `pnpm format:check` 因此退出码 1。D01 全部文件已单独 `oxfmt --check` 通过。
3. **DemoFrame ↔ 真实 Playground 联调留 Lead**：D01 的 e2e 以协议假页面验证桥接行为；与真实 Playground `/demo/:id` 路由（P 系列 / Lead 接线）的端到端联调不在本任务权限内，待 Playground 演示路由就绪后由 Lead 安排一次联调验收。
4. **新依赖**：无（未申请、未安装）。

## 6. 给后续任务的接口说明

- C 系列组件页：在 `apps/docs/components/<dir>.md` 落盘后死链容忍自动消失；页内直接用 `<DemoFrame demo="core/<dir>/<example>" />` 与 `<DemoPanel demo="..." :controls="[...]" />`。
- A 系列同理：`apps/docs/ai/<dir>.md` + `demo="ai/<dir>/<example>"`；侧边栏与总览列表由生成的 docs-nav.json 自动驱动。
- D05：覆盖 `custom.css` 中 `--vp-c-brand-*` 临时值即可接入正式色板；`theme/editor.md` 为占位。
