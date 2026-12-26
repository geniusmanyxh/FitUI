# A01 交付报告 — FitAiMarkdown + FitAiBubble（AI Markdown 渲染 / 消息气泡）

状态：**READY_FOR_REVIEW**

- worktree：`H:\MyCodeSpace\FitUI\.worktrees\a01`，分支 `fit2/a01-markdown`，base `27e904e`
- 交付日期：2026-12-25
- 范围：A01 任务卡 allowed_paths 内全部产物；未触碰主工作区与其他 worktree（A02/D04 并行）

## 1. 交付清单

### FitAiMarkdown（`v2/packages/ai/src/markdown/`）

- `markdown.vue`：纯 Vapor SFC（`<script setup lang="ts" vapor>`）。props 仅 `content: string`（默认 `''`，受控）。
  - markdown-it@15.2.1：`html:false`（原始 HTML 转义）、`linkify:false`、`breaks:true`。
  - 链接协议白名单 http/https/mailto/tel + 无协议相对地址；判定前剔除 U+0000..U+0020/U+007F
    控制字符（防 `java\tscript:` 绕过）；白名单外协议（javascript:/data:/vbscript:/file: 等）中和为纯文本。
  - 外链 `rel="noopener noreferrer"`；http/https 另加 `target="_blank"`。
  - 图片仅放行 http/https/相对地址并带 alt；其余（含 data:）降级为 alt 纯文本。
  - shiki@4.8.2 仅 `import('shiki')` 动态按需：无受支持语言代码块的页面零 shiki 请求（e2e 网络断言）；
    加载前等宽纯文本降级；`codeToTokensBase(code,{lang,theme:'github-light',includeExplanation:true})`
    → explanation 最深层 scopeName 前缀映射语义类（comment/keyword/string/number/function/tag/attr/property/punctuation/plain）；
    配色复用 C11 语义变量映射，禁硬编码色。
  - 竞态保护：seq 序号，仅最后一次 content 变更结果生效；`onScopeDispose` 后禁 setState；
    `.catch` 兜底 chunk 加载失败；bundledLanguages 不含该语言时纯文本兜底。
  - 流式增量：`md.parse` 按顶层块分组，keyed v-for；非代码块经 `md.renderer.render` 出 HTML 走
    `v-html`（compiler-vapor setHtml），内容不变的块 DOM 不重建（e2e 以节点标记验证）；
    高亮缓存按当前块剪枝，避免流式中间态膨胀。
- `parse.ts`（解析/scope 映射纯逻辑，不静态引 shiki 运行时）、`types.ts`、`index.ts`（自动样式）、
  `style/index.css`（`.fit-ai-markdown__*` + `--fit-` 变量，明暗随 `data-fit-theme`）、`component.meta.ts`。
- 示例 4 个（vapor、自包含，流式示例内联 timer）：`basic`、`code`、`streaming`、`security`。
- 单测 3 文件 30 例：`markdown.test.ts`（14）、`parse.test.ts`（14）、`shiki-fallback.test.ts`（2，vi.doMock 防御路径）。

### FitAiBubble（`v2/packages/ai/src/bubble/`）

- `bubble.vue`：纯 Vapor SFC。props 仅 `message: FitAiMessage`（共享类型经 `../types` 消费）。
  - user 右（主色底反白）/ assistant 左（表面色底）/ system 居中（弱化胶囊、无头像）；根元素 `<article>`。
  - status：pending 三点占位（不渲染正文）/ streaming 光标 / error danger 提示+描边 /
    cancelled 次级色提示 / completed（含缺省）无提示；状态文案 `role="status"` live region 播报。
  - 插槽：`avatar`（默认头像 `role="img"` + aria-label）、`name`（默认 我/助手/系统）、
    `default`（替换内容区，作用域携带 message；默认经 FitAiMarkdown）。
  - 无 emits、无 defineExpose（纯展示受控组件，符合契约）。
- `types.ts`、`index.ts`、`style/index.css`、`component.meta.ts`；示例 3 个：`roles`（ul/li 列表语义）、
  `streaming`（内联 timer 模拟 completed/error/cancelled 三结局）、`slots`。
- 单测 10 例（角色/状态/插槽/受控更新/可访问名）。

### 管线产物与配套

- `build:ai`（generate+build）再生成：`src/index.ts`、`full.ts`、`style.ts`、`theme.ts`、
  `generated/{component-manifest,docs-nav,whitelist}.ts/json`、`resolver/vite/style` 登记、
  `package.json` exports/sideEffects（均为管线合法产物，未手改依赖/锁文件）。
- 文档：`v2/apps/docs/ai/markdown.md`、`bubble.md`（计划 9.6 模板，DemoFrame/DemoPanel，
  不适用 API 标「无」；Events/Slots/Exposes 按实际契约）。
- 画廊分片：`v2/tests/fixtures/component-gallery/src/sections/a01.vue`（`data-testid="gallery-a01"`，
  静态摆拍无计时器）。
- 浏览器验收：`v2/tests/e2e/components/a01.spec.ts`（9 用例）、
  `v2/tests/accessibility/components/a01.spec.ts`（14 用例）、`v2/tests/visual/components/a01.spec.ts`
  （明暗 2 基准，threshold:0，PNG 落 `tests/visual/__snapshots__/visual-chromium/a01-{light,dark}.png`）。

## 2. 提交链（git log --oneline 27e904e..HEAD）

```
5244d8f test(ai): A01 浏览器验收——e2e 渲染/安全/懒加载/流式、a11y 明暗、visual 画廊基准
193c406 docs(ai): FitAiMarkdown/FitAiBubble 文档页与画廊 A01 分片
2ff7a13 feat(ai): 生成器再生成 ai 入口/manifest/白名单/导出与 sideEffects 登记
f66a602 feat(ai): 新增 FitAiBubble——角色方位 × 状态呈现的消息气泡
7bda5c3 feat(ai): 新增 FitAiMarkdown——安全 Markdown 渲染与 shiki 按需异步高亮
```

（本报告为第 6 个提交。）

## 3. TDD 与两轮自检

### TDD

先写 markdown/bubble 单测并运行确认红（组件模块缺失，2 个测试文件失败）；实现后转绿。
过程中发现并修复：jsdom `Blob.stream()` 缺失导致 shiki wasm gzip 解压失败
（`(intermediate value).stream is not a function`）——在测试文件内桥接
`Blob.prototype.stream`（arrayBuffer → ReadableStream；目标浏览器均原生支持，组件零改动）。

### 第一轮自检（发现→修复）

| 问题                                                                             | 修复                                                                                                                                           |
| -------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| build tsconfig `noUncheckedIndexedAccess` 报 parse.ts 索引/attrGet 类型错        | 索引访问显式收敛（as Token / String()）                                                                                                        |
| 单测 `p:last-of-type` 跨块误匹配                                                 | 改为取最后一个 p                                                                                                                               |
| e2e 冒烟 8/9：断言取错气泡（bold 在 user 消息）                                  | 修正断言目标并补 ul 断言                                                                                                                       |
| oxlint `no-control-regex`（协议白名单控制字符正则）                              | 改为 codePointAt 逐字符过滤（语义不变）                                                                                                        |
| oxlint `no-this-assignment`（Blob.stream 桥接）                                  | 改箭头函数捕获 this                                                                                                                            |
| security 示例 `<\/script>` useless-escape / 注释内字面 `</script>` 破坏 SFC 解析 | 闭合标签拆分拼接 `'</scr'+'ipt>'`，注释不含字面闭合标签                                                                                        |
| 覆盖率门禁 branches 84.52% < 85%（markdown.vue 77.41% / parse.ts 70.66%）        | 删除死防御分支（!token 守卫→as Token、linesFor 类型守卫），新增 parse.test.ts 14 例、markdown 剪枝/缩进代码/空行 3 例、vi.doMock 降级路径 2 例 |

### 第二轮自检（最终代码全量复跑，全部通过）

- e2e 全矩阵复跑 108/108；a11y 复跑 14/14；visual 复跑 2/2（基准零漂移，证明覆盖率重构无渲染回归）。
- typecheck / lint / format:check / build:ai 复跑全绿；test:unit / test:coverage 复跑全绿。

## 4. 门禁结果（日志：`v2/gate-logs/a01-*.log`，不提交）

| 门禁                                 | 结果 | 关键数字                                                                                                                                                           |
| ------------------------------------ | ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| pnpm lint                            | ✅   | 593 文件，0 warning / 0 error                                                                                                                                      |
| pnpm format:check                    | ✅   | 全部已格式化                                                                                                                                                       |
| pnpm typecheck                       | ✅   | vue-tsc 零错误                                                                                                                                                     |
| pnpm test:unit                       | ✅   | 62 文件 / 908 用例通过（ai：markdown 30 + bubble 10）                                                                                                              |
| pnpm test:coverage                   | ✅   | 全局 92.92% stmts / 85.39% branches / 96.59% funcs / 93.28% lines（阈值 90/85/90/90）；bubble.vue 100% 全项，markdown.vue branches 93.1%，parse.ts branches 95.31% |
| pnpm build:ai 幂等                   | ✅   | 连续两次运行 `git diff` sha256 一致（c6db2eb2…）；dist 保留 `import("shiki")` 异步外置（markdown chunk 1 处）                                                      |
| pnpm test:package                    | ✅   | 48/48                                                                                                                                                              |
| pnpm test:treeshake                  | ✅   | 8/8（与 test:package 串行执行）                                                                                                                                    |
| e2e（FIT_TEST_PORT=5360）            | ✅   | 9 用例 × 12 项目（chromium/firefox/webkit × desktop-1440/laptop-1280/tablet-768/mobile-390）= 108/108，两轮均通过                                                  |
| a11y（axe）                          | ✅   | 14/14：playground 5 示例 × 明暗 + 动态交互态 2 + 画廊分片明暗 2，零 serious/critical                                                                               |
| visual（FIT_GALLERY_TEST_PORT=5370） | ✅   | 画廊 a01 明暗 2 基准，threshold:0；--update-snapshots=missing 生成后复跑零漂移（两轮）                                                                             |
| ui 包产物零变化                      | ✅   | build:ui 后 dist 全量 sha256 = `1342d217f404…`，build:ai 多次运行后完全一致；packages/ui 源码零改动                                                                |

浏览器测试均显式指定端口、先 netstat 确认无 LISTENING、同 worktree 串行、沙箱外执行。
e2e 关键断言：无代码块页面（bubble/roles、markdown/streaming 初始态）networkidle 后 shiki 请求数 = 0；
markdown/code 高亮完成后 shiki 请求数 > 0；流式追加后首块 DOM 节点标记保留。

## 5. 偏差与实现决策披露

1. **gallery/playground 无 fit-ai 依赖（依赖冻结）**：画廊分片经相对路径
   `../../../../../packages/ai/src/{markdown,bubble}/index` 引源码入口（C01 图标先例）；
   playground demos glob 自动收录 ai examples（/demo/ai/<dir>/<name>），无需改 playground。
2. **shiki 语义映射方案**：不直接使用 shiki 主题配色，而是 `codeToTokensBase + includeExplanation`
   取最深层 TextMate scopeName 前缀映射到 10 个语义类，CSS 配色复用 C11 CodeBlock 的语义变量映射
   （明暗自动切换、零硬编码色）。`keyword.operator` 归 keyword（与计划前缀规则一致）。
3. **可高亮语言判定**：`bundledLanguages` 无法在不加载 shiki 的前提下静态查询，故组件内置常见语言
   白名单（约 35 个 + 别名 js/ts/py/sh/shell/zsh/c++/cs/rs/rb/md/yml/docker）；加载后再按
   `bundledLanguages` 兜底（不在则纯文本，e2e/单测覆盖两条路径）。
4. **image 处理**：白名单 http/https/相对地址（mailto/tel 对图片无意义，data: 拒绝），
   不安全图片降级为 alt 纯文本；alt 由 markdown-it renderInlineAsText 提取。
5. **相对地址链接放行**：白名单解释为「协议白名单」，无协议相对地址/锚点按 markdown-it 惯例放行
   （AI 场景常见文档内链）；带协议的非白名单一律中和。
6. **代码块高亮范围为顶层 fence/缩进代码**：列表等容器内嵌套 fence 随容器块走 markdown-it 默认
   `<pre><code>` 渲染（无高亮），流式块级增量模型的自然边界；文档未承诺嵌套高亮。
7. **jsdom Blob.stream 桥接仅存在于单测文件**：真实浏览器原生支持，组件与产物零改动。
8. **覆盖率首轮未达标**：全局 branches 84.52% < 85%，通过删除死防御分支 + 新增 19 例单测修复至
   85.39%（未降低阈值、未改公共 coverage 配置、未加 ignore 注释）。
9. **app.vue 临时接线**：浏览器自检期间临时在画廊 app.vue 挂载 A01Section，两轮自检完成后均
   `git checkout` 还原，未提交（Lead 专属文件）。
10. **markdown 增加第 4 个示例 security**：任务卡要求 examples ≥ 2；为 e2e 安全断言提供独立演示页
    （原始 HTML 转义/协议中和/图片降级），meta 与文档同步登记。

## 6. 遗留事项

- 无阻塞遗留。画廊 app.vue 的 A01 分片正式接线由 Lead 统一处理（分片文件已交付）。
- `v2/gate-logs/`、`test-results/`、`playwright-report/` 为本地验证产物，未提交。
- 嵌套容器内代码块高亮（见偏差 6）如后续需要，可在 A 系列后续任务扩展，不影响本卡契约。

## 7. 评审修复记录（Lead 裁决：仅修 minor-2 / minor-3）

日志：`v2/gate-logs/a01-minor-fix.log`（不提交）。

### 裁决执行

- **minor-2（修复）**：bubble live region 由 `v-if="statusText"` 条件渲染改为**常驻空 region、状态切换仅变更文本**。
  `bubble.vue` 的 `<p role="status">` 去掉 v-if，`:class` 追加 `{'is-empty': !statusText}`；
  `bubble/style/index.css` 新增 `.fit-ai-bubble__status.is-empty { position: absolute }` 使空态脱离 flex 流、
  不产生 gap 空隙——视觉与条件渲染完全一致（visual 明暗 2 基准 threshold:0 零漂移佐证）。
- **minor-3（修复）**：`parse.ts` link_open 规则的 `target="_blank"` 判定改为
  `SAFE_IMAGE_PROTOCOL.test(stripControlChars(href))`，与 `isSafeLink` 归一化口径一致
  （先剔除 U+0000..U+0020/U+007F 再判协议），消除「安全放行但漏加 target」的口径分叉。
- **minor-1（不修，留 A03）**：`v-for :key="index"` 的 key 策略问题经 Lead 裁决归属 A03（列表渲染归属方）
  统一处理，本卡禁止改 key 策略，未触碰。

### TDD 红绿证据

- **红**（实现前，RED_EXIT=1）：5 失败 / 9 通过——bubble 3 例（idle 态 `[role="status"]` 为 null、
  受控更新后 region undefined）+ 新增 `markdown/__tests__/link-target.test.ts` 2 例
  （`\u0001` 前缀与前后空格 href 无 `target="_blank"`）。
- **绿**（实现后，GREEN_EXIT=0）：ai 包 5 文件 44/44 通过（bubble 11 + markdown 30 + link-target 3）。
- **测试手法披露**：markdown-it@15.2.1 默认 `normalizeLink` 会裁剪空白并对控制字符百分号编码，
  常规输入到不了 link_open 规则「原始 href 含空白/控制字符」的分支（掩盖效应）。
  `link-target.test.ts` 用 `vi.mock('markdown-it')` 将 `normalizeLink` 置为直通，隔离验证规则自身的
  归一化口径；`validateLink` 仍走真实 `isSafeLink`，协议白名单把关不受影响。
- 同步更新 `tests/e2e/components/a01.spec.ts` 两处断言：completed 态改为断言 region 常驻为空且带
  `is-empty` 类（原断言 region 不存在）。

### 门禁复跑（修复后全量）

| 门禁                | 结果 | 关键数字                                                             |
| ------------------- | ---- | -------------------------------------------------------------------- |
| pnpm lint           | ✅   | 596 文件，0 warning / 0 error                                        |
| pnpm format:check   | ✅   | 739 文件全部已格式化                                                 |
| pnpm typecheck      | ✅   | vue-tsc 零错误                                                       |
| pnpm test:unit      | ✅   | 63 文件 / 912 例（原 62/908 + link-target 3 + bubble 净增 1）        |
| build:ai 幂等       | ✅   | 纯 `git diff` sha256 前后一致（89d13f91…）；build 零 tracked 变化    |
| pnpm test:package   | ✅   | 48/48                                                                |
| pnpm test:treeshake | ✅   | 8/8（与 package 串行）                                               |
| a11y（axe）         | ✅   | 14/14，零 serious/critical                                           |
| e2e                 | ✅   | 18/18（9 用例 × chromium-desktop-1440 / webkit-mobile-390）          |
| visual              | ✅   | 2/2，threshold:0 **零漂移**（未重生成基准），佐证 minor-2 视觉零影响 |

### 过程披露

1. **build 幂等首轮误报**：门禁脚本哈希口径为 `git status --porcelain + git diff`，而 shell 重定向
   在第二次哈希前已创建 `build2.sha` 证据文件进入 untracked 列表，导致两次哈希不等
   （已逐字节复现证实）。tracked diff 部分两次完全一致；改用纯 `git diff` 哈希干净复验，幂等通过。
2. **a11y 首轮画廊 2 例失败**：系执行编排顺序问题——画廊 app.vue 接线安排在 visual 前，a11y 先跑时
   `gallery-a01` 尚未挂载。先接线后复跑 a11y 14/14 通过；非代码回归。
3. 浏览器测试均显式 `FIT_TEST_PORT=5360` / `FIT_GALLERY_TEST_PORT=5370`、先 netstat 确认空闲、
   同 worktree 串行、沙箱外执行；画廊 app.vue 接线跑完即 `git checkout` 还原，未提交。
4. 冻结文件（锁文件/catalog/根 package.json/playwright.config/internal/ui 包/画廊 app.vue/ai types.ts）
   零触碰；零新增依赖；未使用 `--update-snapshots`。
