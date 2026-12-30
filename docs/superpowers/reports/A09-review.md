# A09 评审报告 — AI 工作台参考应用 `apps/ai-workspace-example/`（Beta.3，方案 §7.5；原 RC.1 R06）

- 评审人：Lead（Captain FitUI）
- 评审日期：2026-12-31
- 被评审分支：`fit2/a09-ai-workspace-example`（tip `ce94aa9`，代码 SHA `fa724ac` / `56144ed`，基准 `a1d39dc`）
- 合并提交：`64243f8`（`--no-ff` 合并入 `fit2/beta3-integration`）
- 结论：**ACCEPTED**

## 一、需求符合性评审

| 任务卡 A09 / ADR-012 §4 A09 / 方案 §7.5 要求 | 判定 | 证据 |
| --- | --- | --- |
| 新增 workspace 应用 `apps/ai-workspace-example/`（`@fit-apps/ai-workspace-example`，Vapor + Vite，无新依赖） | ✅ | `apps/ai-workspace-example/**` 26 文件；`createVaporApp()`、`<script setup lang="ts" vapor>`；依赖仅 catalog 既有包 + `@geniusmanyxh/fit-ui` / `@geniusmanyxh/fit-ai` workspace 引用；`pnpm-lock.yaml` 仅新增本应用 importer（19 行），`pnpm install --frozen-lockfile` 通过 |
| 使用 13 个 AI 组件（Beta.3 新 8 个 + 既有 6 个 − 重复计数 = 14 组件中的 13 个 + ConfigProvider 按需）与核心组件 | ✅ | `FitAiConversations`/`FitAiWelcome`/`FitAiPrompts`/`FitAiSender`/`FitAiBubbleList`（`hasMore`/`loadingHistory`/`historyError`/`load-history`/`renderBatchSize`）/`FitAiBubble`/`FitAiMarkdown`/`FitAiActions`/`FitAiSources`/`FitAiAttachments`/`FitAiThinking`/`FitAiToolCall`/`FitAiSuggestion` + 核心组件；`app-source.test.ts` 静态断言覆盖 13 个 AI 组件、公开子路径导入、无网络请求、无 `@fit-internal` 依赖 |
| 本地模拟流（无网络/密钥/外部 URL），计时器/异步任务可取消并清理 | ✅ | `src/api/mock-stream.ts`（思考进度、工具调用、分片、失败、AbortSignal 停止、乱序/迟到分片、`dispose`）；`src/data/attachments.ts` + `public/mock-files/*` 本地资源；`store.ts` `dispose` 取消生成/历史/附件计时器；单测 4 文件 63 用例 |
| 12 项流程（e2e 覆盖） | ✅ | `tests/e2e/ai-workspace-example/ai-workspace-example.spec.ts` 11 用例 × 4 视口 = 44 passed：会话新建/切换/重命名/删除或清空；欢迎区 + 提示词；附件上传状态与失败门禁/移除；发送 → 流式（Thinking/ToolCall）；停止保留内容；失败重试/重新生成/Actions 复制与反馈；Markdown/代码块/来源引用；Suggestion；24 条历史分页 + prepend 阅读位置保持（`|ΔoffsetTop|≤2px`）+ 上滚暂停 + 回底按钮；会话切换/新建取消旧请求并丢弃乱序/迟到分片；输入区禁用/加载态；明暗主题 + 四视口无横向溢出 |
| 门禁接入（根脚本、verify 15→16、verify-release 20→21、ci.mjs、test:consumer:types、Playwright webServer、vitest 登记、计数断言同步） | ✅ | `package.json`（`ai-workspace-example:dev`/`build`、`test:consumer:types` 追加）；`scripts/verify.mjs` 16 步、`scripts/verify-release.mjs` 21 步、`scripts/ci.mjs` integration 流程（均在 `admin-example:build` 之后、`docs:build` 之前）；`internal/testing/src/playwright/config.ts` webServer（`FIT_AI_WORKSPACE_TEST_PORT` 默认 5163）；`vitest.config.ts` unit 项目登记应用单测；`ci-workflows`/`ci-flows`/`fixture` 断言含步骤计数与顺序断言（增强性修改） |
| tarball 独立消费测试 | ✅ | `tests/consumer/ai-workspace-example.test.ts`：仓库外夹具安装真实 `fit-ui` + `fit-ai` tarball，严格 `vue-tsc`（strict + skipLibCheck:false + noUncheckedIndexedAccess）+ `vite build` + CSS/JS/资源断言；`test:consumer:types` 4 文件/11 用例通过（Lead 复跑 consumer 全量通过） |
| 文档与导航、搜索分区约束 | ✅ | `apps/docs/ai/workspace-example.md`；`apps/docs/.vitepress/config.ts` `/ai/` 侧栏新增「参考应用」分组；`apps/docs/guide/reference-app.md` 交叉链接；未改 `apps/docs/ai/index.md`（保持 D04 链接集合）；Lead 复跑 docs e2e d03/d04/docs 四视口 72 passed（116 = 44 a09 + 72 docs） |
| 视觉/无障碍（仅新增本应用基准与用例） | ✅ | `tests/visual/ai-workspace-example/` 3 用例 + `ai-workspace-example-{light,dark}.png`（既有基准零改动，Lead 复跑全量 visual 166 passed）；`tests/accessibility/ai-workspace-example/` 7 用例（Lead 复跑 7 passed） |
| 组件库源码/公开 API/既有基线/依赖不变 | ✅ | `packages/ui/src`、`packages/ai/src`、`packages/*/package.json`、`tests/perf/*`、既有视觉基准零改动；无新依赖；锁文件仅新 importer（Lead 复核） |
| TDD 红→绿、两轮自检、12 节报告 | ✅ | `gate-logs/a09-tdd-red.log`（6 文件 11 failed / 16 passed）；两轮自检（失败附件可发送守卫、lint、阅读位置口径、工具调用状态采样、源码导入扫描误报、e2e 时序、Vapor 类型检查）；`docs/superpowers/reports/A09-report.md` 12 节 + 流程覆盖矩阵 |

## 二、Lead 在集成分支 tip `64243f8` 复跑证据

日志 `gate-logs/a09-lead-verify.log`（隔离 `FIT_CONSUMER_CACHE_DIR`；浏览器门禁 `FIT_TEST_PORT=5180`、`FIT_GALLERY_TEST_PORT=5480`、`FIT_ADMIN_TEST_PORT=5181`、`FIT_AI_WORKSPACE_TEST_PORT=5182`；性能门禁空闲机器运行）。

| 步骤 | 结果 | 退出码 |
| --- | --- | ---: |
| `pnpm install --frozen-lockfile` | Lockfile is up to date（合并后复跑） | 0 |
| `pnpm lint` / `format:check` / `typecheck` | 通过 | 0 |
| `pnpm test:unit` | 147 files / 2103 tests passed（应用 63 用例） | 0 |
| `pnpm test:coverage` | 98.37 / 94.25 / 98.98 / 99.57；公共工具 13/13 = 100% PASS | 0 |
| `pnpm build:ui` / `build:ai` / `ai-workspace-example:build` | 通过（41 / 14 组件 / 应用构建通过） | 0 |
| `pnpm test:package` | 11 files / 93 tests passed（公开示例 174） | 0 |
| `pnpm test:treeshake` | 6 files / 37 tests passed（与 package 串行） | 0 |
| `pnpm test:consumer` | types 11、styles 14、examples 4、size-audit 8 全过 | 0 |
| `pnpm docs:build`、docs `check:api`、`check:coverage` | 通过；41 组件缺页 0 差异 0；35/35 | 0 |
| 定向 e2e（chromium-* 四视口：`ai-workspace-example` + `docs/{d03,d04,docs}`） | 116 passed（44 + 72） | 0 |
| `pnpm test:visual`（全量 visual-chromium） | 166 passed（含新应用 3 项，既有基准零改动） | 0 |
| 定向 a11y（`tests/accessibility/ai-workspace-example`） | 7 passed | 0 |
| `pnpm test:perf` | 40 passed | 0 |
| `pnpm test:perf:scenarios` | 3 passed；`ai-markdown-streaming` normalizedMin 1.17、`ai-bubble-list-100/500/1000` normalizedMin 2.32 / 10.83 / 20.65；**controlMedian 2.2–2.4ms**（基线未改） | 0 |

## 三、性能门禁失败归因（环境偏差，非 A09 回归）

A09 线程报告 `test:perf`（1 failed | 39 passed，两次）与 `test:perf:scenarios`（1 failed | 2 passed）失败。复核结论：**机器负载导致的测量环境偏差**，非 A09 引入的回归：

- A09 运行期间机器高负载（Trae CN 86–95%、MsMpEng 约 228%），其 `a09-test-perf-scenarios.log` 中 `controlMedian` 为 9.7–10.6ms（正常空闲约 2.0–2.4ms，整体慢约 4–5 倍），且失败场景包含未改动的组件（Table/Select/Form）；A09 未修改 `packages/ui/src`、`packages/ai/src`、`tests/perf/*` 与任何基线。
- Lead 在集成分支 tip `64243f8` 空闲复跑：`test:perf` 40/40、`test:perf:scenarios` 3/3 全过，`controlMedian` 2.2–2.4ms，AI 场景 normalizedMin 与 A08 验收时同量级（1.17 / 2.32 / 10.83 / 20.65）。
- 按 ADR-010/ADR-012 先例：不修改基线/阈值，记录并空闲复跑通过即视为门禁通过。

## 四、工程质量评审

- 应用结构清晰：`src/components/*`（6 个视图组件）、`src/store.ts`（响应式工作台状态机）、`src/api/mock-stream.ts`（可取消本地模拟流）、`src/data/*`（确定性种子/回答/附件）、`src/__tests__/*`（63 用例）；`app-source.test.ts` 用静态约束锁定 Vapor 规范、公开子路径导入、无网络请求与 13 个 AI 组件覆盖。
- 会话隔离与竞态：切换/新建/删除/清空会话取消旧请求，乱序与 abort 后迟到分片不写入当前会话；`dispose` 清理全部计时器并调用模拟流 `dispose`。
- 可访问性与响应式：a11y 7 用例通过；四视口 e2e 断言无横向溢出；明暗主题持久化。
- 门禁接线为最小增量（仅新增步骤与计数/顺序断言），未删除或弱化既有断言；`pnpm-lock.yaml` 仅新增 importer。

## 五、Captain 决策

1. **接受 A09 的性能门禁失败为环境偏差**：依据 §三；不刷新基线，不要求 A09 改动；Lead 空闲复跑通过作为最终证据。
2. **接受 `pnpm-lock.yaml` 新增 `apps/ai-workspace-example` importer（19 行）**：仅 workspace link 与既有 catalog 版本，`--frozen-lockfile` 通过，与 C15 先例一致。
3. **接受文档导航方式**：`/ai/` 侧栏新增「参考应用」分组而非改 `apps/docs/ai/index.md`，保持 D04 组件链接集合与生成 nav 一致。

## 六、遗留与后续

1. 任务 worktree `.worktrees/a09` 与分支 `fit2/a09-ai-workspace-example` 在合并后清理。
2. Beta.3 全部任务（A04–A09）完成，下一步：Beta.3 阶段验收（Lead）：写 `docs/superpowers/reports/beta3-acceptance.md`、更新 PROGRESS/HANDOFF，然后 `fit2/beta3-integration` `--no-ff` 合并入 `fit2/rc-integration`，Lead 执行 `pnpm check:api-freeze --write` 刷新公开 API 冻结基线，继续 RC.1（R03 → R04 → R05 → R07 → R08 → R09）。
3. 跨浏览器（Firefox/WebKit）全量 e2e 留待 RC.1 R07 兼容矩阵。

## 七、结论

**ACCEPTED** — A09 AI 工作台参考应用完成方案 §7.5 全部流程、tarball 独立消费与门禁接入，Lead 在集成 tip `64243f8` 复跑全绿（含空闲环境 perf 40/40 与 scenarios 3/3），合并入 `fit2/beta3-integration`。
