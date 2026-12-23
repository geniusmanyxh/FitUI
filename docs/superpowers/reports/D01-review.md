# D01 独立评审报告 — VitePress 文档壳（需求符合性 + 工程质量两轮）

- 评审对象：分支 `fit2/d01-docs-shell`，基准 `beb3c80` → 初审 tip `121e0fa`（5 个提交）→ 复审 tip `e5db07d`（修复提交 `2bbddbc`、`a88d37a` + 报告提交，基于初审报告提交 `54166aa`）
- worktree：`.worktrees/d01`
- 评审日期：2026-12-23（初审与复审同日）
- 评审方式：第一轮需求符合性（任务卡 D01 交付项 1-6 + ADR-003 + 计划第九章逐项比对）；第二轮工程质量（安全 / 清理 / SSR / 类型 / Windows / 编码 / 依赖边界）；并独立复跑 docs e2e（chromium-desktop-1440）与构建产物取证
- 总结论：**ACCEPTED**（初审 NEEDS_FIXES：1 major + 4 minor，见第三/五节；复审逐项核验全部修复通过，见第六节）

第一至五节行号以初审 tip `121e0fa` 的工作区文件为准；第六节行号以复审 tip `e5db07d` 为准；路径省略 worktree 前缀。

## 一、第一轮：需求符合性

### 1.1 交付项 1：VitePress 配置与导航隔离 — PASS（附 minor 问题 4）

- 顶部导航按计划 9.1：PASS。`v2/apps/docs/.vitepress/config.ts:102-108` 提供指南 / 基础组件 / AI 组件 / 主题设计 / Playground / 更新日志六项。Playground 地址硬编码（问题 4，不影响本项结构结论）。
- `/components/` 与 `/ai/` 独立侧边栏、由 docs-nav.json 驱动：PASS。`config.ts:25-31` readNav 仅读本包 `generated/docs-nav.json`（显式 utf-8）；`:48-67` buildComponentSidebar 只消费传入的本包 nav；`:123-124` 两分区分别挂载。
- 基础侧边栏严禁出现 FitAi\*：PASS。e2e `v2/tests/e2e/docs/docs.spec.ts:127-146` 断言两侧边栏文本互斥 + href 前缀互斥；复跑通过。
- 独立安装说明页：PASS。`components/installation.md`、`ai/installation.md`、`guide/installation.md` 均存在，组件分区侧边栏「开始」组直挂（`config.ts:53-54`）。
- 搜索默认范围按所在分区限定：PASS。`config.ts:161-167` miniSearch filter 按 pathname 限定 `result.id` 前缀；e2e `docs.spec.ts:148-162` 用 AI 独有钱词「单独」验证基础分区无结果、AI 分区有结果；复跑通过。
- 首页双产品入口：PASS。`v2/apps/docs/index.md:8-14` hero actions（基础组件 / AI 组件）+ `:20-27` features 双产品卡片。

### 1.2 交付项 2：布局（计划 9.4）— PASS

- 顶栏 64 / 左导航 248 / 右目录 200 / 正文 ≤960：PASS。`v2/apps/docs/.vitepress/theme/custom.css:5`（`--vp-sidebar-width: 248px`）、`:24`（大纲 200px）、`:28`（正文 max-width 960px），顶栏保持 VitePress 默认 64px；e2e `docs.spec.ts:86-103` 在 1440 视口实测 64/248/200/≤960；复跑通过。
- <1280 隐藏右目录、<960 抽屉左导航：PASS。沿用 VitePress 默认断点；e2e `:105-125` 断言 1279 大纲隐藏、959 出现 VPLocalNav「菜单」并打开抽屉（`.VPSidebar.open`）；复跑通过。
- 移动端演示区局部横滚、页面禁整体横溢：PASS。`custom.css:89` 演示区 `overflow-x: auto`；e2e `:105-125` 在 390 视口实测 `scrollWidth - innerWidth ≤ 1`；复跑通过。

### 1.3 交付项 3：DemoFrame + DemoPanel（ADR-003 §1/§3）— 1 项 FAIL，其余 PASS

- 组件 API 与 ADR-003 §3 一致：PASS。DemoFrame props `demo/title/base`（`DemoFrame.vue:18-24`），base 优先级 prop > `window.__FIT_DEMO_BASE__` > `http://localhost:5100`（`:70-74`）；DemoPanel controls `{key,label,type,options,default}`（`DemoPanel.vue:10-16`），重置恢复默认值并发 `demo:reset`（`:40-45`）。
- 全局注册：PASS。`theme/index.ts:12-13` `app.component('DemoFrame'/'DemoPanel')`。
- iframe 附加 parentOrigin 与 theme：PASS。`DemoFrame.vue:84-90`。
- 入站 origin/source/结构/id 校验：PASS。`demo-bridge.ts:35-40` 顺序 `event.origin` → `event.source` → `isFitDemoMessage`（版本与结构校验，协议源 `@fit-internal/shared`）→ 示例 id。
- 出站补全 source/version/id 且 targetOrigin 精确：PASS。`demo-bridge.ts:60-72` postMessage 补 `FIT_DEMO_SOURCE`/`FIT_DEMO_PROTOCOL_VERSION`/id，targetOrigin 为 Playground 基址的精确 origin。
- resize 自动高度 / error 错误态 / 重试 / 超时：PASS。`DemoFrame.vue:132-139` + 模板错误态与重试按钮；e2e `:164-193`（ready 定高 120、resize→240）、`:225-241`（error 态 + 重试恢复）、`:243` 起（无 ready 10s 超时进入错误态）；复跑通过。
- 工具条查看源码 / 复制 / 独立打开：PASS。`DemoFrame.vue:163-181`；e2e `:164-193` 断言源码含 FitConfigProvider、复制→已复制、独立打开 href；复跑通过（复制的异常路径见问题 5）。
- 演示 ID 约定 `core/<dir>/<name>`、`ai/<dir>/<name>`：PASS。`DemoFrame.vue:38-46` sources 键映射与约定一致；e2e 使用 `core/config-provider/basic`。
- 协议单元测试（jsdom 模拟 message）：PASS。`theme/__tests__/demo-bridge.test.ts` 共 17 个 `it()`，覆盖错误 origin/source/id/version/结构拒绝、dispose、注册表广播；Lead 已复跑 17/17 通过（本评审引用该结果，未重复执行）。
- **源码按需读取：FAIL → 问题 1（major）**。`DemoFrame.vue:27-36` 两处 glob `eager: true` 将全部示例源码内联进首屏 theme chunk，违反 ADR-003 / 计划 / 任务卡的明确契约（证据见问题 1）。

### 1.4 交付项 4：页面 — PASS（附 minor 问题 2）

- guide 5 页：PASS。introduction/installation/quick-start/vapor/migration 均在（migration 初版、终稿归 R01，符合任务卡）。quick-start 入口示例与 Vapor 组件不符 → 问题 2（minor）。
- theme 3 页 + editor 占位：PASS。colors/dark-mode/tokens 在，editor.md 占位（归 D05）。
- components/index.md、ai/{index,installation}.md、changelog 占位：PASS。全部存在（14 个 md 页面逐一核对）。
- 站点明暗切换与 data-fit-theme 同步：PASS。`Layout.vue:9-12` watchEffect 同步 documentElement；e2e `:212-223` 断言站点切换 → `html[data-fit-theme=dark]` → iframe 内同步；复跑通过。

### 1.5 交付项 5：浏览器验证 — PASS（附 minor 问题 3）

- spec 自启动 preview 5335 / afterAll 关闭：PASS。`docs.spec.ts:47-69` beforeAll build + preview + 就绪轮询；`:71-80` afterAll Windows `taskkill /PID /T /F`；本次复跑结束后无残留监听。
- 验证覆盖导航隔离 / 布局断点 / 主题切换 / 搜索范围 / DemoFrame 错误态：PASS。9 项全部通过（见第四节）。
- 端口约定 `FIT_TEST_PORT=5315 FIT_GALLERY_TEST_PORT=5325`：PASS。本次复跑按此执行。
- 协议假页面（page.route）：任务卡明示允许（真实 Playground 联调归 Lead 合并后验收，D02 并行开发），不构成缺口。
- beforeAll 构建失败静默：问题 3（minor）。

### 1.6 交付项 6：构建 — PASS

- docs build 通过：PASS。Lead 已验证（7.1s）；本次 e2e beforeAll 再次完整构建成功。
- C01 未合并页面缺省容忍：PASS。`config.ts:70-82` 仅把导航中缺 md 的链接加入 `ignoreDeadLinks`（`:88`）；VitePress 死链容忍为精确字符串匹配（`v2/node_modules/.pnpm/vitepress@2.0.0-alpha.21_*/node_modules/vitepress/dist/node/chunk-BjrVv9r8.js:20094` `url === ignore`），不会掩盖其他死链；C01 页面落盘后容忍列表自动收紧。

第一轮小结：除「源码按需读取」（FAIL，问题 1）外，任务卡全部验收点 PASS。

## 二、第二轮：工程质量

- 消息安全：PASS。入站校验序 origin→source→结构(version)→id（`demo-bridge.ts:35-40`）；出站 targetOrigin 为精确 origin 而非 `'*'`（`:60-72`）；无 eval / new Function / 动态代码执行（全文检查）。
- 资源清理：PASS。`DemoFrame.vue:150-158` onBeforeUnmount 清 readyTimer/copiedTimer、注销注册表并 dispose 桥；复制计时器重复点击时重置（`:115-118`）。copySource 异常路径未覆盖 → 问题 5。
- SSR 安全：PASS。iframe 以 mounted 守卫（`DemoFrame.vue:184` `v-if="mounted && status !== 'error'"`），桥在 onMounted 创建（`:121-143`）；`Layout.vue:10` document 守卫；搜索 filter window 守卫（`config.ts:162`）。
- 类型纪律：PASS。新增代码无 any / @ts-ignore / @ts-expect-error / eslint-disable / test.skip（全文 grep 证实）；Lead 已验证 lint 0 错、typecheck 通过。
- Windows 兼容：PASS。`docs.spec.ts:71-80` taskkill /T /F 处理 `shell: true` 进程树；路径统一 `fileURLToPath(new URL(...))`（`config.ts:7-8`、`docs.spec.ts:8`）。
- 编码规范：PASS。`config.ts:27` readFileSync 显式 `'utf-8'`。
- 依赖与运行时边界：PASS。docs 无新增依赖（frozen lockfile），协议源以 alias 指向 shared 源码（`config.ts:94-98`）；docs 使用 VitePress 自带独立 vue 3.5（ADR-001 边界，任务卡允许）；无 Vapor 运行时耦合——对 packages 的引用仅 `?raw` 文本 glob 与 docs-nav.json，shared 协议入口无 vue 导入。
- 死链容忍语义：PASS（见 1.6，精确匹配，非 glob / 非 true）。
- e2e 健壮性：beforeAll 构建不查退出码 → 问题 3。

第二轮小结：除问题 3/5 两处健壮性缺口外，工程质量各项 PASS。

## 三、问题清单

### 问题 1 [major] 示例源码 eager 全量内联，违反「按需读取」契约

- 位置：`v2/apps/docs/.vitepress/theme/DemoFrame.vue:27-36`
- 证据：两处 `import.meta.glob(..., { query: '?raw', eager: true })`。本次 e2e 重新构建后，`v2/apps/docs/.vitepress/dist/assets/chunks/theme.-ZxJlfS3.js` 含 `script setup lang=` ×2、`FitConfigProvider` ×10（示例模板文本）；`dist/index.html:16` 与 `dist/guide/introduction.html:16` 均 modulepreload 该 chunk——即任意页面首屏都会加载全部示例源码。
- 违反条款：`docs/superpowers/decisions/ADR-003-stage2-contracts.md:23`「示例源码展示：文档侧 import.meta.glob + ?raw 按需读取，禁止首屏加载全部示例源码」；计划《FitUI 2.0 全面重构与多智能体协同开发计划.md》第 1092 行「示例使用 import.meta.glob 动态加载，源码按示例读取，禁止首次进入文档站时加载全部组件示例源码」；任务卡 `docs/superpowers/tasks/D01.md:43`。
- 影响：现仅 2 个示例，绝对体积影响小；但 theme chunk 是全站共享首屏资源，随 C/A 系列组件补齐（计划目标 34 个组件目录）线性膨胀，属明确契约违规，须在合并前修复。
- 建议修复：两处 glob 改 `eager: false`（返回 `() => Promise<string>`），在「查看源码」展开或「复制」点击时动态 import 并按演示 ID 缓存；sourceCode 由同步 computed 改为异步加载状态。

### 问题 2 [minor] quick-start 入口示例与 Vapor 组件库不符

- 位置：`v2/apps/docs/guide/quick-start.md:11-18`
- 证据：示例用 `createApp(App).mount('#app')`（VDOM 入口）；而 FitConfigProvider 为 vapor SFC（`v2/packages/ui/src/config-provider/config-provider.vue:1` `<script setup lang="ts" vapor>`）；`AGENTS.md:31` 约定「应用一律 createVaporApp()」。照文档接入需额外挂 vaporInteropPlugin（文档未提及），首个上手示例即与组件库渲染模式脱节。
- 建议修复：入口示例改为 `createVaporApp`；如需保留 VDOM 混合用法，显式给出 vaporInteropPlugin 说明。

### 问题 3 [minor] e2e beforeAll 构建不检查退出码

- 位置：`v2/tests/e2e/docs/docs.spec.ts:47-52`
- 证据：`spawnSync('pnpm', [..., 'build'], { stdio: 'ignore' })` 丢弃返回值。构建失败时：若 5335 无服务，表现为 60s「docs preview 启动超时」（误导排障方向）；若 5335 恰有残留旧服务，就绪轮询直接命中旧 dist，测试在旧产物上静默运行。
- 建议修复：检查 spawnSync 返回 `status`，非 0 立即抛错并附带输出；启动前探测 5335 被占用时直接失败。

### 问题 4 [minor] 顶栏 Playground 地址硬编码

- 位置：`v2/apps/docs/.vitepress/config.ts:107`
- 证据：`{ text: 'Playground', link: 'http://localhost:5100' }`。DemoFrame 侧已支持 base prop / `window.__FIT_DEMO_BASE__` 注入（`DemoFrame.vue:70-74`），导航无对应配置机制；部署后该链接指向访问者本机。
- 建议修复：读取构建期环境变量（如 `FIT_PLAYGROUND_URL`），默认 `http://localhost:5100`。

### 问题 5 [minor] copySource 未处理 clipboard 拒绝

- 位置：`v2/apps/docs/.vitepress/theme/DemoFrame.vue:112-119`
- 证据：`await navigator.clipboard.writeText(...)` 无 try/catch。clipboard API 不可用（非安全上下文）或权限被拒时产生未处理的 Promise rejection，用户无任何反馈。e2e 因授予 clipboard 权限（`docs.spec.ts:12`）而通过，未覆盖拒绝路径。
- 建议修复：try/catch 包裹 writeText，失败时给出用户可见反馈（如按钮短暂显示「复制失败」）。

## 四、复跑与验证记录

本评审独立复跑（2026-12-23，worktree d01，沙箱外执行）：

- 命令（v2/ 目录）：`FIT_TEST_PORT=5315 FIT_GALLERY_TEST_PORT=5325 pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --project=chromium-desktop-1440 tests/e2e/docs`
- 结果：**9 passed（51.5s）**，0 失败 0 跳过。逐项：布局尺寸 855ms / 响应式 1.0s / 导航隔离 702ms / 分区搜索 1.4s / DemoFrame 源码与独立打开 809ms / DemoPanel 命令 694ms / 主题联动 661ms / error 重试 712ms / 超时错误态 10.7s。
- 跑后端口检查：5335/5315/5325 无 LISTENING 残留（仅 TIME_WAIT，PID 0），afterAll taskkill 清理有效；工作区 `git status` 干净。
- 构建产物复核：e2e beforeAll 重新构建后，问题 1 的产物证据在最新 dist 中仍成立。

Lead 已验证（引用，未重复执行）：

- diff 26 文件 +1862 行全部位于 allowed_paths；协议单测 17/17；lint 0 错；typecheck 通过；docs build 7.1s。
- 基线 format:check 2 文件偏差（`packages/ai/src/full.ts`、`packages/ai/src/generated/whitelist.ts`）为基线既有、非 D01 责任，不计入本评审问题。

## 五、初审总结论（tip 121e0fa，已被第六节复审结论取代）

**NEEDS_FIXES** — 1 major + 4 minor。

- 问题 1（major）违反 ADR-003 / 计划 1092 行 / 任务卡交付项 3 的明确契约，须修复并复核（含构建产物确认源码不再进入首屏 chunk）后再合并。
- 问题 2-5（minor）建议随问题 1 一并修复，均在 D01 allowed_paths 内、改动面小；其中问题 2 影响用户首次接入的正确性，优先处理。
- 其余验收点全部 PASS，e2e 复跑 9/9 通过；修复完成后可转 ACCEPTED。

## 六、复审记录（2026-12-23，tip e5db07d）

复审方式：查看实际 diff `54166aa..e5db07d`（6 文件 +221/-39，与 Lead 核对一致：DemoFrame.vue / config.ts / custom.css / quick-start.md / docs.spec.ts / D01-report.md，全在 allowed_paths）；在 v2/ 内重新构建 docs 并亲自检查 dist；复跑全部 e2e；抽查此前 PASS 项无回归。未采信修复报告结论，以下均为本次实测。

### 6.1 逐项修复核验

- **问题 1（major）：已修复，PASS**。`DemoFrame.vue:32-40` 两处 glob 移除 `eager: true`（默认懒加载），类型改为 `Record<string, () => Promise<string>>`；`:3` 模块级 `sourceCache = new Map<string, string>()` 按演示 ID 缓存、跨实例复用；`:67` `sourceStatus`（idle/loading/ready/error）；`:114-139` `loadSource` 缓存命中直返、无 loader 置 error、加载失败置 error，await 后校验 `props.demo` 未变才写状态；`:141-144` 展开源码时按需触发加载；模板提供「源码加载中…」「源码加载失败 + 重试」（`demo-frame-source-loading/error/retry` testid）与 ready 三态；`custom.css:141-152` 配套加载/失败态样式。dist 证据见 6.2。
- **问题 2（minor）：已修复，PASS**。`quick-start.md:13/17` 改为 `createVaporApp`，并新增说明：组件全部 Vapor 编译、根组件须 `<script setup lang="ts" vapor>`、VDOM 互操作指向 /guide/vapor。与 AGENTS.md:31 一致。
- **问题 3（minor）：已修复，PASS**。`docs.spec.ts:49-55` beforeAll 先 fetch 探测 5335，被占用直接抛错（防旧产物静默运行）；`:56-65` build 改 `encoding: 'utf-8'` 并检查 `build.status !== 0`，抛错附 stdout/stderr。
- **问题 4（minor）：已修复，PASS**。`config.ts:108` `process.env.FIT_PLAYGROUND_URL ?? 'http://localhost:5100'`，与建议方案一致。
- **问题 5（minor）：已修复，PASS**。`DemoFrame.vue:156-170` copySource 先确保源码已加载（未加载则 `loadSource`，失败同样反馈），`writeText` 以 try/catch 包裹；`:146-154` `flashCopyResult` 统一成功/失败反馈，1.5s 后复位 copied 与 copyFailed；按钮文案「复制失败」（`:220`）。新增 e2e 拒绝路径用例 `docs.spec.ts:256-274`：addInitScript 注入 `writeText` 拒绝 → 断言「复制失败」出现 → 1.5s 后恢复「复制」；本次复跑通过（2.5s）。

### 6.2 dist 取证（问题 1 重点复核）

在 v2/ 内重新执行 `pnpm --filter @fit-apps/docs build`：**build complete in 9.98s**。对最新 `v2/apps/docs/.vitepress/dist` 实测：

- theme chunk 更名为 `assets/chunks/theme.DGa_smw7.js`：`script setup lang=` **0 次**、`FitConfigProvider` **0 次**、示例模板标记 `theme="light" size="md"` **0 次**（初审时分别为 2/10/存在）。
- 示例源码移入独立懒加载 chunk：`assets/chunks/basic.BU4rcLp4.js`（core/config-provider/basic）与 `assets/chunks/dark.C6NPwCf2.js`（AI 示例），均含 `script setup lang=` 源码文本。
- 全部 dist HTML 对 `basic.BU4rcLp4` / `dark.C6NPwCf2` 的引用 **0 处**（grep 全量 html 无匹配）；`index.html` 与 `guide/introduction.html` 的 modulepreload 仅 framework + theme + 各自页面 lean chunk。示例 chunk 仅被 theme chunk 动态 import 引用。
- 说明：`guide_quick-start.md.*.js` / `guide_vapor.md.*.js` 中的 `script setup lang=` 为文档页自身代码围栏内容，属正常页面产物，非示例源码内联。

结论：ADR-003:23 / 计划 1092 行 / 任务卡交付项 3 的「按需读取、禁首屏加载全部示例源码」契约已满足。

### 6.3 e2e 复跑

- 命令（v2/ 目录，沙箱外）：`FIT_TEST_PORT=5315 FIT_GALLERY_TEST_PORT=5325 pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --project=chromium-desktop-1440 tests/e2e/docs`
- 结果：**10 passed（1.0m）**，0 失败 0 跳过。原 9 项全部通过（布局 761ms / 响应式 916ms / 导航隔离 617ms / 分区搜索 1.3s / DemoFrame 源码与独立打开 783ms / DemoPanel 命令 711ms / 主题联动 651ms / error 重试 617ms / 超时错误态 10.6s）+ 新增 clipboard 拒绝用例 2.5s。源码展开/复制/重试功能路径在懒加载改造后完整可用（用例 5 实测含源码展开断言 FitConfigProvider 与复制→已复制）。
- 跑后端口检查：5335/5315/5325 无 LISTENING 残留；`git status` 干净。

### 6.4 回归抽查（此前 PASS 项）

- 协议桥零改动：`git diff 54166aa..e5db07d` 对 `demo-bridge.ts` / `Layout.vue` / `__tests__/demo-bridge.test.ts` 无任何变更 → 入站校验序 origin→source→结构(version)→id、出站精确 targetOrigin、主题同步均维持原状。
- 资源清理：`DemoFrame.vue:200-207` onBeforeUnmount 仍清 readyTimer/copiedTimer、注销注册表并 dispose 桥；新增 `flashCopyResult` 复用同一 copiedTimer（`:149-153` 重复触发先 clearTimeout），`loadSource` 无计时器/监听器，无新增未清理资源。模块级 sourceCache 为有意的按需缓存，非泄漏。
- SSR 守卫：iframe `v-if="mounted && status !== 'error'"`（`:234`）保留；源码加载仅由用户点击触发，SSR 阶段不执行。
- 布局/导航/搜索：config.ts 仅改 Playground 一行，custom.css 仅追加源码状态样式；e2e 原 9 项复跑通过佐证无回归。

### 6.5 复审结论

**ACCEPTED**。初审 5 项问题（1 major + 4 minor）全部按建议方案修复并经实际 diff、dist 取证与 e2e 复跑（10/10）核验；未发现新问题，此前 PASS 项无回归。D01 可进入 Lead 合并流程（真实 Playground 联调按任务卡归 Lead 合并后验收）。
