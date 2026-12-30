# A09 交付报告 — AI 工作台参考应用（Beta.3）

## 一、任务信息与状态

| 项目 | 内容 |
| --- | --- |
| 任务 ID | A09（Beta.3，P0，方案 §7.5 / ADR-012 §4 A09） |
| 分支 | `fit2/a09-ai-workspace-example` |
| worktree | `.worktrees/a09`（`F:/CodeSpace/FitUI/.worktrees/a09`） |
| base SHA | `a1d39dcd2be52fa045ea82391dfb02c7c9d685a7`（`fit2/beta3-integration` tip，含 A04–A08） |
| 最终代码 SHA | `fa724ac5f2f8d7557dea64c1a67c92bfbf5dfd74`（实现/门禁/文档）、`56144ed53a42be9e1ee958c74515489a10e9994d`（e2e/视觉/无障碍/消费验收）；报告与 gate-logs 提交紧随其后，最终 HEAD 以 `git log -1` 为准 |
| 状态 | **READY_FOR_REVIEW**（`test:perf` / `test:perf:scenarios` 存在硬件环境偏差，详见第八、十一节；未改基线） |

**原始问题与复现**：Beta.3 的 AI 组件（A01–A08 交付）只有组件级示例、文档与画廊，缺少一个使用全部 13 个 AI 组件、覆盖完整业务流程的参考应用，也没有对应根脚本、门禁步骤、tarball 独立消费、e2e/视觉/无障碍与文档入口。TDD 红灯证据（`gate-logs/a09-tdd-red.log`，exit 1）：新增应用逻辑测试、CI 计数断言与消费断言后，`pnpm exec vitest run apps/ai-workspace-example/src/__tests__ tests/unit/ci/ci-workflows.test.ts tests/unit/ci/ci-flows.test.ts` → 6 文件失败 / 11 failed | 16 passed；`pnpm exec vitest run --config tests/consumer/vitest.config.ts tests/consumer/fixture.test.ts` → 1 failed | 5 passed。

**根因**：工作区缺少 `apps/ai-workspace-example/` 应用与配套测试/文档/门禁接线；`package.json` 无 `ai-workspace-example:*` 脚本，`scripts/verify.mjs` / `verify-release.mjs` / `ci.mjs` 未包含该应用构建，Playwright 配置无对应 dev webServer，`vitest.config.ts` 未登记应用单测目录，消费类型检查未包含应用 tarball 验收。

## 二、交付清单与修改范围

新增应用 `apps/ai-workspace-example/`（26 个文件，约 4435 行源码，包名 `@fit-apps/ai-workspace-example`）：

| 文件 | 作用 |
| --- | --- |
| `package.json` / `tsconfig.json` / `vite.config.ts` / `index.html` | workspace 包与脚本；独立严格 tsconfig（`strict` + `noUncheckedIndexedAccess` + `skipLibCheck:false`，lib 含 `ESNext.Disposable` 以通过 shiki 类型检查）；Vite 8.4.5 + `@vitejs/plugin-vue`，端口 `FIT_AI_WORKSPACE_PORT` 默认 5163 strictPort；主题防闪烁内联脚本 |
| `src/main.ts` / `src/app.vue` / `src/styles.css` | `createVaporApp()` 入口；`FitConfigProvider` 明暗主题 + 三栏响应式布局（1440/1280/768/390）；应用层布局覆盖不修改组件源码 |
| `src/components/{app-header,conversation-sidebar,chat-panel,composer-panel,answer-inspector,simulation-panel}.vue` | 头部主题切换、`FitAiConversations` 会话侧栏（新建/重命名/分组/计数）、聊天区（欢迎区/提示词/气泡列表/历史/清空删除确认弹窗与消息提示）、输入区（附件/发送/停止）、回答检查器（思考/工具/来源/已发送附件/操作/后续问题）、模拟控制面板（分片间隔/失败/乱序/历史失败/附件失败/统计/操作日志） |
| `src/store.ts` | 响应式工作台 store：会话管理、本地模拟流状态机、停止/失败重试、乱序/迟到分片丢弃、会话切换隔离、历史分页（8 条/页、归档共 24 条）、附件上传状态机（pending→uploading→done/error，失败附件阻止发送）、提示词/后续问题/反馈/复制/来源/模拟开关与卸载清理 |
| `src/api/mock-stream.ts` | 本地模拟流服务（无网络/密钥）：思考进度、工具调用、顺序分片、失败（2 分片后报错）、停止（AbortSignal）、乱序旧序号迟到分片、abort 后迟到分片、全部计时器可取消与 `dispose` |
| `src/data/{seed,answers,attachments}.ts` | 种子会话（规划/长会话/空会话）与 4 类确定性 Markdown 模板（标题/列表/加粗/行内代码/围栏代码块）、来源（仅 `https://fitui.example.com/...` 与本地无链接来源）、后续问题、本地示例附件（站内相对路径） |
| `public/mock-files/{architecture.svg,release-checklist.md}` | 本地示例图片/文件资源，不请求外部 URL |
| `src/__tests__/{mock-stream,builders,workspace-store,app-source}.test.ts` | 应用纯逻辑单测（4 文件 / 63 用例）：模拟流时间线/失败/停止/乱序/清理、模板与数据构造、store 全状态机、源码静态约束（Vapor、公开子路径、无网络请求、13 个 AI 组件覆盖、严格 tsconfig） |

新增/修改测试与文档：

- `tests/e2e/ai-workspace-example/ai-workspace-example.spec.ts`：11 个流程用例 × Chromium 四档视口 = 44 用例。
- `tests/visual/ai-workspace-example/ai-workspace-example.spec.ts` + 新基准 `tests/visual/__snapshots__/visual-chromium/ai-workspace-example-{light,dark}.png`（3 用例）。
- `tests/accessibility/ai-workspace-example/ai-workspace-example.spec.ts`（7 用例）。
- `tests/consumer/ai-workspace-example.test.ts`：仓库外夹具安装真实 `fit-ui` + `fit-ai` tarball，严格 `vue-tsc --noEmit` + `vite build` + CSS/JS/资源断言。
- `apps/docs/ai/workspace-example.md`：应用说明、运行命令、12 项流程、组件对应关系、本地模拟流、验证方式与限制；`apps/docs/.vitepress/config.ts` AI 侧栏新增「参考应用」分组（`/ai/workspace-example`）；`apps/docs/guide/reference-app.md` 追加交叉链接。未修改 `apps/docs/ai/index.md`，保持 D04 组件链接集合与生成 nav 完全一致。
- 门禁接线：`package.json`（`ai-workspace-example:dev` / `ai-workspace-example:build`、`test:consumer:types` 追加新测试）；`scripts/verify.mjs`（15→16 步，`admin-example:build` 之后、`docs:build` 之前）；`scripts/verify-release.mjs`（20→21 步，同位置）；`scripts/ci.mjs` integration 流程；`internal/testing/src/playwright/config.ts` 新增 ai-workspace-example dev webServer（`FIT_AI_WORKSPACE_TEST_PORT` 默认 5163）；`vitest.config.ts` unit 项目登记应用单测目录；同步 `tests/unit/ci/ci-workflows.test.ts`、`ci-flows.test.ts`、`tests/consumer/fixture.test.ts` 计数/顺序断言；`pnpm-lock.yaml` 仅新增 `apps/ai-workspace-example` importer 段（19 行）。
- 证据日志：`gate-logs/a09-*.log`（24 个文件，`git add -f` 提交）。

**未改动**：`packages/ui/src/**`、`packages/ai/src/**` 组件实现与公开 API；`packages/*/package.json` 与 workspace catalog；`tests/treeshake/real-consumer.ts`（`ensurePacked()` 已同时返回 `{ uiTgz, aiTgz }`，无需改动）；既有视觉/性能基线、`tests/perf/*`、`TASKS.md`；未新增依赖。

## 三、公开 API 与兼容性影响

- **组件库公开 API**：零改动。`@geniusmanyxh/fit-ui` 与 `@geniusmanyxh/fit-ai` 的导出、props、events、样式与文档生成物均未修改；`check:api` 41 组件 0 差异、`check:coverage` 35/35、`test:package` / `test:treeshake` / `test:consumer` 既有断言全部通过。
- **新增应用**：私有 workspace 包 `@fit-apps/ai-workspace-example`，仅导入 `@geniusmanyxh/fit-ui` 与 `@geniusmanyxh/fit-ai` 的公开子路径及 `/style`、`/style` 入口，不依赖 `@fit-internal/*` 或仓库源码；全部 `.vue` 为 `<script setup lang="ts" vapor>`，入口 `createVaporApp()`。
- **根脚本/门禁**：新增 `ai-workspace-example:dev`、`ai-workspace-example:build`；`test:consumer:types` 追加 `tests/consumer/ai-workspace-example.test.ts`；`verify` / `verify-release` / `ci` integration 按任务卡位置加入构建步骤；Playwright webServer 新增 `FIT_AI_WORKSPACE_TEST_PORT`（默认 5163，可用环境变量覆盖避免并行 worktree 冲突）。
- **锁文件**：`pnpm-lock.yaml` 仅新增 `apps/ai-workspace-example` importer（`fit-ui` / `fit-ai` workspace link + 既有 catalog 版本）；`pnpm install --frozen-lockfile` 通过，需 Lead 复核。

## 四、关键实现决策

1. **本地模拟流而非真实请求**：`createMockStreamService` 以确定性时间线产出 thinking → tool → chunk → done/error，支持失败（前 2 分片后报错）、乱序（分片 1 后插入旧序号迟到分片）、abort 后迟到分片；所有计时器在停止、切换/新建/删除/清空会话、卸载与 `dispose` 时取消。store 以请求 token + 会话 id + 消息序号三重校验丢弃迟到分片并计数/记日志。
2. **历史分页与位置保持**：长会话共 24 条消息（初始 8 条 + 归档 16 条），每页 8 条；`FitAiBubbleList` `hasMore` / `loadingHistory` / `historyError` / `renderBatchSize=16` 全量使用；上滚到顶自动加载或点击按钮加载，失败态可重试；prepend 后由组件锚点补偿保持阅读位置；上滚暂停跟随、新消息到达显示回底按钮、点击恢复跟随。
3. **附件与发送门禁**：本地示例图片/文件（`/mock-files/architecture.svg`、`/mock-files/release-checklist.md`），状态 pending→uploading→done/error；上传中与存在失败附件时禁用输入区并提示，失败附件需移除后才能发送；发送后待发送附件清空、已发送附件在回答检查器展示。
4. **会话切换隔离**：切换/新建/删除/清空会话时取消当前生成与历史加载；`FitAiBubbleList` 以 `activeConversationId` 为 key 重挂载；旧请求迟到分片因 token/activeRequest 失效被丢弃，不写入任何会话内容。
5. **Vapor 与依赖约束**：不引入路由、状态库、Markdown 库；应用层组合 `FitConfigProvider`、`FitMessageHost`、Button/Tag/Dialog/Select/Switch/Card；13 个 AI 组件全部直接使用（`FitAiBubble` 用于欢迎区系统提示气泡，`FitAiMarkdown` 用于模拟面板说明）。
6. **主题与视口**：`?theme=light|dark` > `localStorage(fit-theme)` > light，`index.html` 内联脚本防闪烁；三栏 grid（264px / 1fr / 348px），≤1199 两栏两行、≤767 单列且聊天区 420px；四档视口无横向溢出。
7. **文档搜索分区**：新 AI 文档不出现 `FitButton`（D04 在 `/ai/` 搜索期望无结果）；不在 `ai/index.md` 加链接（保持 D04 链接集合等于 nav 组件页）；核心文档交叉链接不出现 AI 专属词「单独」；AI 侧栏仅 `/ai/` 链接且不含 `FitConfigProvider`。
8. **测试稳定性**：e2e 使用 200/400ms 分片间隔观察流式态；工具调用 `is-running` 瞬时窗口用 `expect.poll(..., { intervals: [50] })`；历史阅读位置用锚点消息相对滚动容器偏移 `|Δ|≤2px` 断言；视觉基准等待 shiki 关键字 token 与列表落底；非 Chromium 浏览器在 `beforeEach` 注入 clipboard stub（Chromium 授予权限）。

## 五、需求逐项对照（12 项流程）

| # | 流程项 | e2e 用例（`tests/e2e/ai-workspace-example/ai-workspace-example.spec.ts`） | 单测/其他证据 | 结果 |
| --- | --- | --- | --- | --- |
| 1 | 新建/切换/重命名/删除或清空会话 | `完整流程…`（L93）、`清空与删除会话…`（L281） | `store：会话管理`（新建/切换/重命名/删除/清空 5 用例）、`builders.test.ts` 种子用例 | 通过 |
| 2 | 空会话欢迎区与快捷提示词填入/发送 | `完整流程…`（L93，新建会话欢迎区 + 提示词填入并发送） | `store：提示词 / 后续问题…`、`app-source` 组件覆盖断言 | 通过 |
| 3 | 附件图片/文件、上传中/完成/失败、移除并随消息发送 | `附件：上传失败移除、图片与文件上传完成并随消息发送`（L498）、`停止生成…`（L347 上传中禁用态） | `store：附件上传状态机`（4 用例，含 pending→uploading→done 与失败门禁） | 通过 |
| 4 | 发送消息 → 用户/助手气泡 streaming→completed，展示思考与工具调用 | `完整流程…`（L93）、`停止生成…`（L347 工具 running/思考 running/streaming） | `store：发送消息与流式状态机`（4 用例）、`mock-stream：正常流式时间线`（2 用例） | 通过 |
| 5 | 停止生成 → cancelled 且保留已有内容 | `停止生成保留已有内容…`（L347） | `store：停止生成保留已生成内容`（2 用例）、`mock-stream：停止与清理`（abort 用例） | 通过 |
| 6 | 失败与重试/重新生成；复制成功/失败、赞/踩、操作条重试 | `失败与重试…`（L429）、`复制失败态…`（L481）、`完整流程…`（L93 复制成功/反馈/重新生成） | `store：失败、重试与重新生成`（3 用例）、`mock-stream：失败路径`（2 用例）、`store：反馈…` | 通过 |
| 7 | Markdown 标题/列表/加粗/行内代码/围栏代码块与来源引用点击 | `完整流程…`（L93，含 shiki 关键字 token、展开来源、外链安全域名 popup、本地来源点击） | `builders.test.ts` 模板结构断言、`app-source` 外链仅样例域名断言 | 通过 |
| 8 | 后续问题点击填入 | `完整流程…`（L93） | `store：提示词 / 后续问题…` | 通过 |
| 9 | 历史消息上翻分页、prepend 阅读位置保持、暂停跟随、新消息回底、失败重试 | `历史消息分页、阅读位置保持、暂停跟随与新消息回底`（L576）、`历史加载失败与重试恢复`（L651） | `store：历史消息加载`（3 用例）、`builders.test.ts` 长会话种子 | 通过 |
| 10 | 会话切换/新建取消旧请求，乱序/迟到分片不写入当前会话 | `会话切换与新建会话取消旧请求，乱序/迟到分片被丢弃`（L679） | `store：乱序/迟到分片与会话切换隔离`（4 用例）、`mock-stream` 乱序/迟到/abort 用例 | 通过 |
| 11 | 输入区加载/禁用态与停止按钮切换 | `停止生成…`（L347）、`清空与删除会话…`（L281 无会话禁用）、`附件…`（L498 失败附件禁用） | `store：上传中…`、`store：删除会话…` 禁用态断言 | 通过 |
| 12 | 明暗主题切换与持久化；四档视口无横向溢出、布局可用 | `亮暗主题切换与持久化`（L753）、`当前视口无横向溢出且布局可用`（L772，四视口运行） | 视觉明暗基准（3 用例）、a11y 明暗/移动端（7 用例）、`app-source` 主题防闪烁断言 | 通过 |

## 六、测试清单与 TDD 证据

- **TDD 红灯**（实现前，`gate-logs/a09-tdd-red.log`，exit 1）：应用单测 + CI 断言 `6 failed / 11 failed | 16 passed`；消费夹具断言 `1 failed | 5 passed`。
- **应用单测**：`apps/ai-workspace-example/src/__tests__/` 4 文件 / 63 用例（`mock-stream.test.ts` 9、`builders.test.ts` 12、`workspace-store.test.ts` 32、`app-source.test.ts` 10），随 `pnpm test:unit` 纳入 unit 项目。
- **全量单测（最终树）**：147 文件 / 2103 用例通过（`gate-logs/a09-test-unit.log`）。
- **覆盖率**（`gate-logs/a09-test-coverage.log`）：147 文件 / 2103 用例通过；全局 98.36% statements / 94.25% branches / 98.94% functions / 99.57% lines；`coverage:tools` 13/13（100%）PASS。覆盖率统计范围仅 `packages/*/src` 与 `internal/testing/src`，不含 `apps/`；应用逻辑由 63 个专用单测覆盖。
- **tarball 独立消费**（`gate-logs/a09-consumer-ai-workspace.log`，最终树）：仓库外夹具 `ai-workspace-example` 安装真实 `fit-ui` + `fit-ai` tarball，复制应用源码（排除 `__tests__`）与 `public` 资源，严格 `vue-tsc --noEmit`（`skipLibCheck:false`）与 `vite build` 通过；断言 CSS 含全部 AI 与核心组件类、JS 含中文文案、无 `@fit-internal`、`dist/mock-files` 资源存在。
- **全量消费门禁**（`gate-logs/a09-test-consumer.log`，在最终 app-only 修复前运行；相关包源码未变）：`types` 4 文件/11 用例、`styles` 4 文件/14 用例、`examples` 1 文件/4 用例、`size-audit` 1 文件/8 用例全部通过；其中 `ai-workspace-example.test.ts` 已在最终树单独复跑通过。
- **包与摇树**：`test:package` 11 文件/93 用例（`gate-logs/a09-test-package.log`）、`test:treeshake` 6 文件/37 用例（`gate-logs/a09-test-treeshake.log`），串行执行通过（在最终 app-only 修复前运行，包源码未变）。
- **源码静态约束**：`app-source.test.ts` 断言全部 `.vue` 使用 `<script setup lang="ts" vapor>`、无 VDOM/JSX/h()/v-html/getCurrentInstance/defineModel、仅公开子路径、无 `fetch`/XHR/WebSocket/axios/EventSource/sendBeacon、源码外链仅 `https://fitui.example.com/`、13 个 AI 组件与核心组件覆盖、独立严格 tsconfig、本地资源齐全。

## 七、浏览器验证与视觉基准

- **e2e（Chromium 四档视口）**：`gate-logs/a09-e2e.log` → **44 passed**（11 用例 × desktop-1440 / laptop-1280 / tablet-768 / mobile-390，4.4m），exit 0；全部 12 项流程通过。
- **视觉基准**：`gate-logs/a09-visual.log` → **3 passed**（23.3s），exit 0；新增 `tests/visual/__snapshots__/visual-chromium/ai-workspace-example-light.png` 与 `ai-workspace-example-dark.png`（1440×900 整页，等字体、关动画、等待 shiki 高亮与列表落底），明暗差异像素 1,296,000 > 0；首次生成基准后复跑稳定通过；已人工查看两张基准确认三栏布局、代码高亮、检查器与模拟面板渲染正常。
- **无障碍**：`gate-logs/a09-a11y.log` → **7 passed**（37.6s），exit 0；覆盖明/暗主视图、空会话欢迎区、历史会话与检查器、失败错误态、清空确认弹窗与 mobile-390。
- **文档 e2e 回归**：`gate-logs/a09-docs-e2e.log` → **18 passed**（1.8m），exit 0；`d03` / `d04` / `docs.spec` 全部通过（含 AI 侧栏、链接集合与搜索分区互斥、无 `FitButton` 泄漏、无「单独」泄漏）。
- **admin-example 回归**：`gate-logs/a09-admin-regression.log` → **55 passed**（2.3m），exit 0；4 视口 e2e 52 用例 + 既有明暗视觉基准 3 用例零改动通过。
- **主题与视口**：`亮暗主题切换与持久化` 验证 `data-fit-theme`、`localStorage(fit-theme)` 与重载保持；`当前视口无横向溢出且布局可用` 在四档视口断言 `scrollWidth - clientWidth ≤ 1` 与三栏/侧栏/主区/检查器边界，并在长会话与流式回答后复检无溢出。

## 八、性能与体积影响

- **组件库性能/体积**：未修改 `packages/ui`、`packages/ai`、`tests/perf/*` 与任何既有基线/阈值；`test:consumer` 体积审计 8 用例通过，包产物与摇树行为无变化。
- **应用构建产物体积**（`pnpm ai-workspace-example:build`）：主入口 JS 315,892 B（gzip 约 114.8 KB），CSS 231,463 B（含所使用 AI/核心组件子路径样式）；`dist` 总计 12 MB，主要为 `FitAiMarkdown` 既有 shiki 按需语言 chunk（异步加载，不进入首屏主包）；`dist/mock-files/` 复制本地示例资源。
- **性能门禁（环境偏差，未改基线）**：
  - `pnpm test:perf` 在空闲复跑两次均失败（`gate-logs/a09-test-perf.log`、`gate-logs/a09-test-perf-rerun.log`，exit 1）：1 failed | 39 passed（40），8 个场景中位数全部高于基线：button-mount 47.2ms/基线 14ms（+237.1%）、button-update 30.6/15.3（+100%）、input-update 14.7/7.9（+86.1%）、table-render 228.6/68.5（+233.7%）、table-sort 265/110.7（+139.4%）、bubble-list 140.6/46.9（+199.8%）、streaming 173.1/42.5（+307.3%）、dialog-cycle 12.9/4.4（+193.2%）。
  - `pnpm test:perf:scenarios` 失败（`gate-logs/a09-test-perf-scenarios.log`，exit 1）：1 failed | 2 passed（3）；5 个归一化场景超门槛（table-large-render-5000 +49.5%、table-large-render-10000 +47.2%、table-batch-select-all +39.4%、table-batch-cross-page +58.5%、ai-bubble-list-500 +35.8%），局部对照因子 3.32–3.92。
  - **环境证据**：入库基线 `tests/perf/baseline.json` 记录环境为 AMD Ryzen AI 9 365 / 20 核 / 31.12 GB / Node v24.12.0；本机实际为 Intel Core i9-14900HX / 32 核 / 63.74 GB / Node v24.11.1，且运行期间观测到 Trae CN（86–95% 单核）与 MsMpEng（约 228%）等高 CPU 占用；8 个场景（含未触及的 button/table/dialog）整体慢 1.86–4.07 倍，归一化对照因子同步偏慢，与 A09 仅新增应用、未改组件库源码的事实一致。按任务卡未修改基线/阈值/测试，建议 Captain 在基线同机或空闲环境复跑，或另行决定是否更新基线。

## 九、门禁命令与结果（实际命令 + exit code）

| 门禁 | 实际命令 | 结果 | exit | 日志 |
| --- | --- | --- | --- | --- |
| 锁文件 | `pnpm install --frozen-lockfile` | Lockfile is up to date，18 workspace projects | 0 | — |
| lint | `pnpm lint` | 0 warnings / 0 errors，1106 文件 | 0 | `gate-logs/a09-lint.log` |
| format | `pnpm format:check` | 1328 文件全部符合格式 | 0 | `gate-logs/a09-format.log` |
| typecheck | `pnpm typecheck` | vue-tsc 通过；另 `pnpm exec vue-tsc --noEmit -p apps/ai-workspace-example/tsconfig.json` exit 0 | 0 | `gate-logs/a09-typecheck.log` |
| 单测 | `pnpm test:unit` | 147 文件 / 2103 用例通过 | 0 | `gate-logs/a09-test-unit.log` |
| 覆盖率 | `pnpm test:coverage` | 全局 98.36/94.25/98.94/99.57；tools 13/13 PASS | 0 | `gate-logs/a09-test-coverage.log` |
| 构建 UI | `pnpm build:ui` | 41 个组件入口构建完成 | 0 | `gate-logs/a09-build-ui.log` |
| 构建 AI | `pnpm build:ai` | 14 个组件入口构建完成 | 0 | `gate-logs/a09-build-ai.log` |
| 应用构建 | `pnpm ai-workspace-example:build` | vite build 通过 | 0 | `gate-logs/a09-build-app.log` |
| 包验收 | `pnpm test:package` | 11 文件 / 93 用例通过 | 0 | `gate-logs/a09-test-package.log` |
| 摇树 | `pnpm test:treeshake` | 6 文件 / 37 用例通过（与 package 串行） | 0 | `gate-logs/a09-test-treeshake.log` |
| 消费全量 | `pnpm test:consumer` | types 4/11 + styles 4/14 + examples 1/4 + size-audit 1/8 通过 | 0 | `gate-logs/a09-test-consumer.log` |
| 消费应用 | `pnpm exec vitest run --config tests/consumer/vitest.config.ts tests/consumer/ai-workspace-example.test.ts` | 1 文件 / 1 用例通过（最终树） | 0 | `gate-logs/a09-consumer-ai-workspace.log` |
| 文档构建 | `pnpm docs:build` | build complete | 0 | `gate-logs/a09-docs-build.log` |
| API 检查 | `pnpm --filter @fit-apps/docs check:api` | 41 组件，缺页 0，差异 0 | 0 | `gate-logs/a09-docs-check-api.log` |
| 文档覆盖 | `pnpm --filter @fit-apps/docs check:coverage` | 35 目录 covered 35 / pending 0 / missing 0 | 0 | `gate-logs/a09-docs-check-coverage.log` |
| e2e | `FIT_TEST_PORT=5455 FIT_GALLERY_TEST_PORT=5465 pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --project=chromium-* tests/e2e/ai-workspace-example/ai-workspace-example.spec.ts` | 44 passed（4 视口） | 0 | `gate-logs/a09-e2e.log` |
| visual | `FIT_TEST_PORT=5455 FIT_GALLERY_TEST_PORT=5465 pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --project=visual-chromium tests/visual/ai-workspace-example/ai-workspace-example.spec.ts` | 3 passed（仅新增本应用基准） | 0 | `gate-logs/a09-visual.log` |
| a11y | `FIT_TEST_PORT=5455 FIT_GALLERY_TEST_PORT=5465 pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --project=a11y-chromium tests/accessibility/ai-workspace-example/ai-workspace-example.spec.ts` | 7 passed | 0 | `gate-logs/a09-a11y.log` |
| 文档 e2e | `FIT_TEST_PORT=5455 FIT_GALLERY_TEST_PORT=5465 FIT_DOCS_PREVIEW_PORT=5404 pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --project=chromium-desktop-1440 tests/e2e/docs/d03.spec.ts tests/e2e/docs/d04.spec.ts tests/e2e/docs/docs.spec.ts` | 18 passed | 0 | `gate-logs/a09-docs-e2e.log` |
| 应用回归 | `FIT_TEST_PORT=5455 FIT_GALLERY_TEST_PORT=5465 pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --project=chromium-* --project=visual-chromium tests/e2e/admin-example/admin-example.spec.ts tests/visual/admin-example/admin-example.spec.ts` | 55 passed | 0 | `gate-logs/a09-admin-regression.log` |
| perf | `pnpm test:perf`（两次） | 1 failed \| 39 passed；8 场景全部超基线（环境偏差） | 1 | `gate-logs/a09-test-perf.log`、`a09-test-perf-rerun.log` |
| perf 场景 | `pnpm test:perf:scenarios` | 1 failed \| 2 passed；5 场景归一化超门槛（环境偏差） | 1 | `gate-logs/a09-test-perf-scenarios.log` |
| TDD 红灯 | 见第六节 | 预期红灯 | 1 | `gate-logs/a09-tdd-red.log` |

说明：最终树复跑覆盖 lint、format、typecheck、单测、UI/AI/应用构建、消费应用测试、e2e、visual、a11y、docs 构建/检查/e2e；`test:coverage`、`test:package`、`test:treeshake`、`test:consumer` 全量与 `admin-example` 回归在应用最后一次仅涉及 store/测试/文档的修复前通过，期间 `packages/*` 源码与门禁配置未再改动，受影响的 `ai-workspace-example.test.ts` 与 e2e 已按最终树复跑通过。

## 十、两轮自审发现与修复

### 第一轮自审（需求覆盖与交互语义）

- **失败附件可被静默发送**：初版 `sendMessage` 仅阻止 pending/uploading 附件，上传失败（`error`）附件仍会随消息发出且输入区可用。修复：store 新增 `hasFailedAttachments`，纳入 `senderDisabled`、`composerHint`（「存在上传失败的附件，请移除后发送」）与 `sendMessage` 守卫；补充 `workspace-store.test.ts` 断言、e2e 附件用例断言与文档说明。
- **lint 规则错误**：`oxlint` 报 2 处 `unicorn(no-useless-spread)`（`store.ts` 清理上传计时器、`mock-stream.ts` dispose 遍历 active）；修复为安全实时遍历 Map/Set 键（删除当前项合法），lint 0/0。
- **阅读位置测试口径偏差**：初版 e2e 以「bottom 边进入视口的第一项」判断首条可见消息，prepend 后上一页最后一条消息底边仍会出现在锚点上方，误报位置未保持；改为测量锚点消息相对滚动容器 `offsetTop` 前后差 `|Δ|≤2px`（两次历史加载分别验证第 17、9 条），更直接验证组件锚点补偿。
- **瞬时工具调用状态漏采样**：Playwright 断言退避间隔在 400ms running 窗口内可能从 380ms 跳到 880ms 而错过 `is-running`；改用 `expect.poll(..., { intervals: [50] })` 并以类名轮询捕获，保留 running → success 验证。
- **源码导入扫描误报**：回答模板示例代码块中的 `import vue from '@vitejs/plugin-vue'` 等被 `app-source.test.ts` 行级导入扫描判为应用源码导入；重写示例为 `export default defineConfig(...)` 片段并调整行内类型导入示例措辞，既保留 Markdown 代码块高亮演示，又满足静态约束。

### 第二轮自审（时序稳定性、类型与范围清理）

- **e2e 状态可观测时序**：默认上传 60+240ms、历史 300ms 在负载下可能错过 pending/uploading/loading 断言；将应用默认调整为上传 pending 120ms + step 480ms、历史 400ms（单测显式注入自有计时器不受影响），文档同步说明；四视口 e2e 稳定通过。
- **Vapor 类型检查修复**：`chat-panel.vue` 删除确认调用 `deleteConversation()` 缺少 id → 先捕获 `activeConversationId` 再删除；应用 tsconfig 的 `lib` 增加 `ESNext.Disposable` 以通过 shiki 类型声明（`skipLibCheck:false`），应用 `vue-tsc` 与消费夹具严格 `vue-tsc` 均通过。
- **清理与隔离复查**：确认 `dispose` 取消生成/历史/附件计时器并调用模拟流 `dispose`；切换/新建/删除/清空会话取消旧请求；乱序与 abort 后迟到分片不写入当前会话；`pnpm-lock.yaml` 仅新增 importer（frozen install 通过）；未触碰 `packages/ui/src`、`packages/ai/src`、既有基线/阈值与 `tests/perf`；AI 文档无 `FitButton`、未在 `ai/index.md` 加链接、核心文档无「单独」；D03/D04/docs.spec 通过。

## 十一、剩余风险与偏差

- **性能门禁环境偏差（未解决，需 Captain 决策）**：`test:perf` 与 `test:perf:scenarios` 在本机失败；基线环境（AMD Ryzen AI 9 365 / 20 核 / 31.12 GB / Node v24.12.0）与本机（Intel i9-14900HX / 32 核 / 63.74 GB / Node v24.11.1）不同且运行期间存在高 CPU 占用（Trae CN、MsMpEng 等）；所有场景（含未改动组件）整体变慢且归一化对照同步偏慢。按任务卡未改基线/阈值/测试；建议在基线同机或空闲环境复跑，或由 Captain 决定是否另行刷新基线。A09 未改动组件库源码，任务范围内无性能回归来源。
- **跨浏览器全量 e2e 未执行**：本任务按验收要求执行 Chromium 四档视口（44 用例）与定向 visual/a11y/docs/admin 回归；Firefox/WebKit 全量 `test:e2e` 未在本地运行（spec 已为非 Chromium 提供 clipboard stub，避免仅 Chromium 可运行）。
- **全量浏览器套件未全跑**：仅运行本应用、docs 与 admin-example 相关 e2e/visual/a11y；其他既有视觉/无障碍基准未全量复跑（本次未改 playground/gallery 示例与组件样式，admin 既有基准零改动通过）。
- **消费测试依赖网络缓存**：`ai-workspace-example.test.ts` 在仓库外安装真实 tarball 及其依赖（markdown-it/shiki），首次需可用 npm registry/缓存；使用独立 `cacheKey: 'ai-workspace-example'` 避免与既有夹具互相覆盖。
- **锁文件需 Lead 复核**：`pnpm-lock.yaml` 仅新增 `apps/ai-workspace-example` importer（workspace link + 既有 catalog 版本），`pnpm install --frozen-lockfile` 已通过。
- **覆盖率范围**：仓库覆盖率配置仅统计 `packages/*/src` 与 `internal/testing/src`，不含 `apps/`；应用逻辑由 63 个专用单测保障，不改变仓库覆盖率阈值。
- **视觉基准平台**：新增两张应用基准按仓库既有 `snapshotPathTemplate`（无平台后缀）提交，由本机 Chromium 161 生成并复跑通过；跨平台/不同字体环境如出现差异需按既有流程评估。

## 十二、提交记录与结论

| 提交 | 说明 | 主要文件 |
| --- | --- | --- |
| `fa724ac5f2f8d7557dea64c1a67c92bfbf5dfd74` | `feat(ai-workspace-example): 新增 AI 工作台参考应用与门禁接入` | `apps/ai-workspace-example/**`（26 文件）、`package.json`、`pnpm-lock.yaml`、`scripts/{verify,verify-release,ci}.mjs`、`internal/testing/src/playwright/config.ts`、`vitest.config.ts`、`tests/unit/ci/{ci-workflows,ci-flows}.test.ts`、`tests/consumer/fixture.test.ts`、`apps/docs/ai/workspace-example.md`、`apps/docs/.vitepress/config.ts`、`apps/docs/guide/reference-app.md` |
| `56144ed53a42be9e1ee958c74515489a10e9994d` | `test(ai-workspace-example): 补充 e2e、视觉基准、无障碍与 tarball 消费验收` | `tests/e2e/ai-workspace-example/**`、`tests/visual/ai-workspace-example/**`、2 张视觉基准、`tests/accessibility/ai-workspace-example/**`、`tests/consumer/ai-workspace-example.test.ts` |
| 本报告提交 | `docs(ai-workspace-example): 归档 A09 交付报告与门禁日志` | `docs/superpowers/reports/A09-report.md` + `gate-logs/a09-*.log`（`git add -f`） |

**结论**：AI 工作台参考应用、13 个 AI 组件完整流程、门禁接入、tarball 独立消费、e2e/视觉/无障碍与文档均已完成，任务范围内全部门禁（lint、format、typecheck、单测、覆盖率、构建、包/摇树/消费、文档构建与检查、e2e/visual/a11y/docs/admin 回归）exit 0；TDD 红灯日志为预期证据；`test:perf` / `test:perf:scenarios` 因基线硬件环境与当前设备不同且机器负载偏高而失败，已记录两次复跑并保持基线未改。状态 **READY_FOR_REVIEW**。未执行 push、merge、tag、部署或发布。
