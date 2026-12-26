# D01 交付报告 — VitePress 文档壳（导航隔离 / DemoFrame 协议桥 / 分区搜索 / 响应式布局）

- 角色：D01（文档工程师）
- 分支：`fit2/d01-docs-shell`
- 基准 SHA：`beb3c80`
- 实现 tip SHA：评审修复后见「7. 评审修复」提交清单（本报告提交后为分支 tip，见 `git log`）
- 状态：**READY_FOR_REVIEW**（独立评审 NEEDS_FIXES 的 1 major + 4 minor 已全部修复并复跑验证，见「7. 评审修复」；另附 2 项基线既有偏差说明，见「偏差与阻塞」，均非 D01 引入、超出 D01 权限）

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

| Prop    | 类型             | 说明                                                                              |
| ------- | ---------------- | --------------------------------------------------------------------------------- |
| `demo`  | `string`（必填） | 演示 ID：基础 `core/<dir>/<name>`，AI `ai/<dir>/<name>`                           |
| `title` | `string?`        | 工具条标题，缺省显示 demo id                                                      |
| `base`  | `string?`        | Playground 基址，优先级 `prop > window.__FIT_DEMO_BASE__ > http://localhost:5100` |

行为：仅客户端挂 iframe；src 携带 `parentOrigin` 与初始 `theme`；`demo:ready/resize` 驱动高度；`demo:error` 或 10s 无 ready 进入错误态（重试按钮重建 iframe 并重启计时）；站点明暗切换只发 `demo:update-theme` 命令不重载 iframe；卸载时 dispose + 注销 + 清计时器。工具条：查看源码 / 复制（`import.meta.glob` raw **按需动态加载**示例源码，见「7. 评审修复」问题 1）/ 独立打开。测试锚点：`demo-frame-iframe/error/retry/loading`，根节点 `data-demo` / `data-status`。

`DemoPanel`：

| Prop       | 类型                    | 说明                                                                   |
| ---------- | ----------------------- | ---------------------------------------------------------------------- |
| `demo`     | `string`（必填）        | 目标演示 ID                                                            |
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

| SHA       | 说明                                                                                     |
| --------- | ---------------------------------------------------------------------------------------- |
| `15d3447` | feat(docs): DemoFrame 协议桥接与注册表（TDD，17 项协议校验单测）                         |
| `3ebdb79` | feat(docs): 文档壳配置、主题与页面（导航隔离/分区搜索/DemoFrame·DemoPanel）              |
| `182662e` | test(docs): 文档壳 e2e 验收（布局尺寸/导航隔离/分区搜索/演示协议/响应式，chromium 9 项） |
| `0ec91cb` | style(docs): oxfmt 格式化指南与主题页 Markdown 表格                                      |

## 5. 偏差与阻塞

1. **本地 vitest 配置**：根 vitest projects 不扫 docs、根 tsconfig exclude apps/docs，且公共配置禁改 → 在允许路径内新增 `apps/docs/vitest.config.ts`（jsdom，alias shared 源码），以 `--config` 显式运行。建议 Lead 后续将 docs 单测并入根 projects。
2. **format:check 基线既有失败**：`packages/ai/src/full.ts` 与 `packages/ai/src/generated/whitelist.ts` 在基准 `beb3c80` 即不合规（非 D01 文件、禁改），全仓 `pnpm format:check` 因此退出码 1。D01 全部文件已单独 `oxfmt --check` 通过。
3. **DemoFrame ↔ 真实 Playground 联调留 Lead**：D01 的 e2e 以协议假页面验证桥接行为；与真实 Playground `/demo/:id` 路由（P 系列 / Lead 接线）的端到端联调不在本任务权限内，待 Playground 演示路由就绪后由 Lead 安排一次联调验收。
4. **新依赖**：无（未申请、未安装）。

## 6. 给后续任务的接口说明

- C 系列组件页：在 `apps/docs/components/<dir>.md` 落盘后死链容忍自动消失；页内直接用 `<DemoFrame demo="core/<dir>/<example>" />` 与 `<DemoPanel demo="..." :controls="[...]" />`。
- A 系列同理：`apps/docs/ai/<dir>.md` + `demo="ai/<dir>/<example>"`；侧边栏与总览列表由生成的 docs-nav.json 自动驱动。
- D05：覆盖 `custom.css` 中 `--vp-c-brand-*` 临时值即可接入正式色板；`theme/editor.md` 为占位。

## 7. 评审修复（2026-12-23，针对 D01-review.md 第三节 1 major + 4 minor）

评审报告：`docs/superpowers/reports/D01-review.md`（tip `54166aa` 提交）。以下逐项：问题 → 修复方式 → 验证证据。所有命令在 `H:\MyCodeSpace\FitUI\.worktrees\d01\v2` 实际执行。

### 7.1 问题 1 [major] 示例源码 eager 全量内联 → 按需动态加载

- 修复（`DemoFrame.vue`）：两处 `import.meta.glob` 去掉 `eager: true`，映射为 `Record<string, () => Promise<string>>` 加载器表；新增模块级 `sourceCache = new Map<string, string>()`（普通 `<script>` 块，跨实例按演示 ID 缓存，同一示例只加载一次）。「查看源码」展开或「复制」点击时才调用 `loadSource()`；`sourceCode` 由同步 computed 改为 `ref` + `sourceStatus: 'idle'|'loading'|'ready'|'error'` 异步状态，模板新增加载中（`demo-frame-source-loading`）/ 失败 + 重试（`demo-frame-source-error` / `demo-frame-source-retry`）分支，样式补 `.fit-demo-frame__source-status`（`custom.css`）。
- dist 产物证据（修复后重新 `pnpm --filter @fit-apps/docs build`，`build complete in 10.01s.`，退出码 0）：
  - `grep -c 'script setup lang=' dist/assets/chunks/theme.DGa_smw7.js` → **0**；`grep -c 'FitConfigProvider' 同文件` → **0**（评审时旧 theme chunk 分别为 ×2 / ×10）。
  - 示例源码移入独立懒加载 chunk：`grep -rl 'script setup lang=' dist/assets/` 命中 `assets/chunks/basic.BU4rcLp4.js`（ui 示例，含 `FitConfigProvider` ×5）、`assets/chunks/dark.C6NPwCf2.js`（ai 示例）及 guide 两个页面自身 chunk（文档正文代码块，按页加载，非共享资源）。
  - `index.html` / `guide/introduction.html` / `components/index.html` 的 modulepreload 均仅 `framework.*.js` + `theme.*.js` + 本页 md chunk，**不含** basic/dark 示例 chunk；全 dist HTML 无任何对 basic chunk 的引用（grep 空结果）。
  - 行为证据：e2e「DemoFrame：ready 定高、resize 跟随、源码与独立打开」通过——点击「查看源码」后动态加载并展示含 `FitConfigProvider` 的源码，复制成功。

### 7.2 问题 2 [minor] quick-start 入口 createApp → createVaporApp

- 修复（`guide/quick-start.md`）：入口示例改 `import { createVaporApp } from 'vue'` + `createVaporApp(App).mount('#app')`，并补充说明：根组件 `App.vue` 须 `<script setup lang="ts" vapor>`，VDOM 互操作指向 /guide/vapor。
- 证据：docs build 通过；e2e 全绿（页面正常渲染）。

### 7.3 问题 3 [minor] e2e beforeAll 构建不查退出码

- 修复（`tests/e2e/docs/docs.spec.ts` beforeAll）：①启动前 `fetch(DOCS_URL)` 探测，5335 已被占用直接抛错「端口已被占用，请先清理残留服务」；②`spawnSync` 改 `encoding: 'utf-8'` 捕获输出，`status !== 0` 立即抛错并附 stdout/stderr。
- 证据：本次 e2e 复跑 beforeAll 在端口空闲 + 构建成功路径下正常通过（10/10）；跑前/跑后 netstat 均确认 5335/5315/5325 无 LISTENING。

### 7.4 问题 4 [minor] Playground 链接硬编码 → 构建期环境变量

- 修复（`.vitepress/config.ts`）：顶栏 Playground `link: process.env.FIT_PLAYGROUND_URL ?? 'http://localhost:5100'`。
- 证据：缺省路径下 docs build 通过、e2e 全绿；typecheck 通过。

### 7.5 问题 5 [minor] copySource 无 try/catch → 失败反馈 + 失败路径测试

- 修复（`DemoFrame.vue`）：`copySource` 以 try/catch 包裹 `navigator.clipboard.writeText`；源码加载失败或 clipboard 拒绝时经 `flashCopyResult(true)` 令按钮短暂（1.5s）显示「复制失败」后恢复，计时器复用 `copiedTimer` 并在卸载时清理。
- 测试（`docs.spec.ts` 新增第 9 项）：`page.addInitScript` 注入 `writeText: () => Promise.reject(...)` 模拟拒绝，断言点击后按钮显示「复制失败」（exact 匹配）且 1.5s 后恢复「复制」。
- 证据：`ok 9 DemoFrame：clipboard 拒绝时复制按钮短暂显示「复制失败」 (2.4s)`；成功路径 `ok 5` 仍通过（已复制）。

### 7.6 修复后全量复跑记录

| 命令（v2/ 内）                                                                                                                                                                                        | 结果                                                                                                                                                                            |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm exec vitest run --config apps/docs/vitest.config.ts`                                                                                                                                            | **17 passed (17)**，退出码 0                                                                                                                                                    |
| `pnpm lint`                                                                                                                                                                                           | `Found 0 warnings and 0 errors.`（135 文件）                                                                                                                                    |
| `pnpm format:check`                                                                                                                                                                                   | 仅剩基线既有 2 文件（`packages/ai/src/full.ts`、`packages/ai/src/generated/whitelist.ts`，禁改，见偏差 2）；本次 5 个改动文件先经 `pnpm exec oxfmt <绝对路径>` 格式化后全部合规 |
| `pnpm typecheck`（vue-tsc）                                                                                                                                                                           | 退出码 0                                                                                                                                                                        |
| `pnpm --filter @fit-apps/docs build`                                                                                                                                                                  | `build complete in 10.01s.`，退出码 0                                                                                                                                           |
| `FIT_TEST_PORT=5315 FIT_GALLERY_TEST_PORT=5325 pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --project=chromium-desktop-1440 tests/e2e/docs`（沙箱外） | **10 passed (59.8s)**，0 失败 0 跳过（原 9 项 + 新增复制失败项）                                                                                                                |
| 跑后 `netstat -ano` 过滤 5335/5315/5325                                                                                                                                                               | 无 LISTENING 残留                                                                                                                                                               |

改动文件（5 个，均在 allowed_paths 内）：`v2/apps/docs/.vitepress/theme/DemoFrame.vue`、`v2/apps/docs/.vitepress/theme/custom.css`、`v2/apps/docs/.vitepress/config.ts`、`v2/apps/docs/guide/quick-start.md`、`v2/tests/e2e/docs/docs.spec.ts`；另本报告。未触碰公共配置 / 锁文件 / shared / playwright 配置。

### 7.7 修复提交清单

| SHA            | 说明                                                                           |
| -------------- | ------------------------------------------------------------------------------ |
| `2bbddbc`      | fix(docs): DemoFrame 示例源码按需动态加载与 clipboard 拒绝反馈                 |
| `a88d37a`      | fix(docs): quick-start Vapor 入口、Playground 环境变量与 e2e 健壮性            |
| （本报告提交） | docs(reports): D01 评审修复章节（逐项修复与验证证据，状态回 READY_FOR_REVIEW） |
