# Beta.3 阶段验收报告 — AI 组件体系升级（A04–A09）

- 验收人：Lead（Captain FitUI）
- 验收日期：2026-12-31
- 阶段：Beta.3（方案第七章 §7.1–7.5）
- 集成分支：`fit2/beta3-integration`（从 `dev-vite8` @ `cbd07f3` 创建），验收 tip `24d5464`（代码验证状态 `64243f8`，`24d5464` 仅追加评审文档与门禁日志）
- 结论：**Beta.3 验收通过（ACCEPTED）** — A04–A09 全部 ACCEPTED 并合并；下一步合并入 `fit2/rc-integration`、刷新公开 API 冻结基线后继续 RC.1。

## 一、任务完成情况

| 任务 | 内容 | 分支 | 合并提交 | 评审 | 结论 |
| --- | --- | --- | --- | --- | --- |
| A04 | FitAiActions / FitAiSources / FitAiAttachments | fit2/a04-ai-actions-sources-attachments | `fba1685` | `reports/A04-review.md` | ACCEPTED |
| A05 | FitAiConversations / FitAiWelcome / FitAiSuggestion | fit2/a05-ai-conversations-welcome-suggestion | `0a349cb` | `reports/A05-review.md` | ACCEPTED |
| A06 | FitAiThinking / FitAiToolCall | fit2/a06-ai-thinking-toolcall | `8b601c8` | `reports/A06-review.md` | ACCEPTED |
| A07 | Markdown 性能优化（§7.3） | fit2/a07-markdown-perf | `d4e070c` | `reports/A07-review.md` | ACCEPTED |
| A08 | BubbleList 长会话优化（§7.4） | fit2/a08-bubble-list-history | `3c76cc3` | `reports/A08-review.md` | ACCEPTED |
| A09 | AI 工作台参考应用 `apps/ai-workspace-example/`（§7.5） | fit2/a09-ai-workspace-example | `64243f8` | `reports/A09-review.md` | ACCEPTED |

全部任务 worktree 与分支已清理（保留集成分支 `fit2/beta3-integration` 与 RC 分支 `fit2/rc-integration`）；crew 线程 FITU-28..FITU-33 已归档。

## 二、交付规模

| 指标 | Beta.2 结束（`cbd07f3`） | Beta.3 结束（`24d5464`） | 变化 |
| --- | ---: | ---: | ---: |
| AI 组件（manifest 目录） | 6 | 14 | +8（actions/sources/attachments/conversations/welcome/suggestion/thinking/tool-call） |
| Core 组件（manifest 目录） | 41 | 41 | 0 |
| 公开示例 | 148 | 174 | +26（A04 +9、A05 +7、A06 +8、A08 +2） |
| AI 文档页 | 8（含安装/总览） | 17（+8 组件页 + workspace-example） | +9 |
| 视觉套件用例 | 157 | 166 | +9（a04/a05/a06 各 2 + ai-workspace-example 3；并更新 gallery/playground 整页基准） |
| 应用 | playground、docs、admin-example | + `apps/ai-workspace-example` | +1 |
| 依赖 / 锁文件 | — | 无新依赖；`pnpm-lock.yaml` 仅新增 `apps/ai-workspace-example` importer（19 行） | — |

新组件公开 API 摘要（全部进入 RC.1 冻结基线）：
- FitAiActions：`content`/`copyable`/`retryable`/`feedbackable`/`feedback`/`actions`/`disabled`/`size`/`label` + `copy`/`retry`/`feedback`/`update:feedback`/`action` + `default` 插槽。
- FitAiSources：`sources`/`label`/`max` + `source-click` + `item`/`empty` 插槽；安全 URL 校验（仅 http/https 或站内相对路径）。
- FitAiAttachments：`items`/`removable`（默认 `false`，ADR-012 已勘误）/`disabled`/`label`/`size` + `select`/`remove` + `item`/`empty` 插槽。
- FitAiConversations：`items`/`modelValue`/`label`/`renameable`/`disabled` + `update:modelValue`/`select`/`rename`/`group-toggle` + `header`/`item`/`empty`/`footer` 插槽。
- FitAiWelcome：`title`/`description` + `icon`/`title`/`description`/`default` 插槽。
- FitAiSuggestion：`items`/`label`/`size` + `select` + `item`/`empty` 插槽。
- FitAiThinking：`title`/`content`/`steps`/`status`/`open`/`duration` + `update:open`/`toggle` + `title`/`default`/`status` 插槽。
- FitAiToolCall：`name`/`title`/`status`/`arguments`/`result`/`error`/`open` + `update:open`/`toggle`/`retry` + `icon`/`arguments`/`result`/`actions` 插槽。
- FitAiBubbleList 兼容扩展：`hasMore`/`loadingHistory`/`historyError`/`historyThreshold=48`/`renderBatchSize=0` + `load-history`。
- FitAiMarkdown：公开 API 无变更。

## 三、方案第七章要求逐项验收

### 3.1 新增 AI 组件（§7.2，8/8 交付）

| 组件 | 优先级 | 交付证据 |
| --- | --- | --- |
| FitAiActions（复制、重试、反馈、自定义操作） | P1 | A04：单测 17、e2e/a11y/visual 通过；复制成功/失败、反馈切换取消、计时器清理、`aria-pressed`、locale zh/en |
| FitAiSources（来源引用、文档信息、引用跳转） | P1 | A04：`safe-url.ts` 安全校验 + 单测 13、e2e 危险 URL 降级断言 |
| FitAiAttachments（图片和文件展示、移除、状态） | P1 | A04：单测 19、图片失败回退、状态/移除/禁用、e2e/a11y |
| FitAiConversations（历史会话、分组、切换、重命名） | P1 | A05：单测 11、行内重命名（Enter/Esc/失焦/空标题）、分组折叠/置顶、e2e/a11y |
| FitAiWelcome（空会话欢迎区域） | P2 | A05：单测 4、4 插槽、e2e/a11y |
| FitAiSuggestion（后续问题与推荐操作） | P2 | A05：单测 6、原生禁用语义、e2e/a11y |
| FitAiThinking（公开进度与摘要） | P2 | A06：单测 10、可折叠/aria/aria-live/reduced-motion、e2e/a11y |
| FitAiToolCall（工具调用状态及结果展示） | P2 | A06：单测 10、四状态/纯文本安全渲染/retry、e2e/a11y |

所有新增组件通过可选属性、事件和插槽组合，`FitAiMessage` 字段保持兼容（未改必填字段）；既有 7 个 AI 组件公开 API 变更 0 项。

### 3.2 Markdown 性能优化（§7.3，8/8 + 三类指标）

- 测量：四数据集（plain 16690 / code 34107 / table 10972 / mixed 15289 字符）优化前后对比；`stream-plain` 47→8.3ms（-82.3%）、`stream-mixed` 70.3→42.6ms（-39.4%）、`update-*` -75%～-87.5%；`parse-*`/`mount-*` 噪声范围内。
- 同帧合并（`scheduler.ts` rAF + `setTimeout(16)` 回退，按需调度）、稳定块缓存（LRU 128 条 / 128KiB）、尾部增量 + 回退完整解析、未变代码块不重复高亮 + 同批去重、Shiki 动态加载（纯文本页 0 请求）、竞态/卸载/纯文本降级保留。
- 等价验证：`incremental.test.ts` 24 + `incremental-fuzz.test.ts` 3（固定种子随机编辑/逐字符追加每步 `toEqual(parseMarkdownBlocks)`）+ `run-markdown-cache.mjs` 四数据集逐步 `equivalent=true`（plain 解析字符 1.3%、mixed 14.8%）。
- 三类资源指标：首屏 JS 67077→68828 gzip（+1751B，+2.6%，Captain 接受）；首次高亮 4 文件不变（+9B gzip）；全部异步 329 JS/0 CSS 不变（+23B gzip 噪声）。
- 既有 `ai-markdown-streaming` 场景通过且显著改善（Lead 复跑 normalizedMin 1.17 vs 基线 1.96；基线未改）。

### 3.3 BubbleList 长会话优化（§7.4，7/7）

- 向上加载历史（`hasMore`/`loadingHistory`/`historyError`/`historyThreshold`/`load-history`，防重复、失败重试、loading 优先）；prepend 锚定（`anchorDeltaPx` 8080→0、`anchorPreserved=true`，纯前插不误报新消息）；上滚暂停跟随与键盘回底保留；opt-in `renderBatchSize` 分批渲染（首批 50 条 4.3ms vs 同步 1000/3000 条 95.7/294ms；补全 1000 条 19 帧 / 3000 条 59 帧）；可变高度测量（纯滚动 1000/3000 条 16.67ms/帧 60fps；并发流式+滚动 3000 条 25.55ms avg / 283.3ms max 记录为残余风险）；虚拟列表本轮不引入（含 `contain`/`content-visibility` 对照实验与理由）；消息 ID 稳定键保留（`nodeIdentity=true`）。
- 既有 `ai-bubble-list-100/500/1000` 场景通过（Lead 复跑 normalizedMin 2.32 / 10.83 / 20.65，基线未改）。

### 3.4 AI 工作台参考应用（§7.5，8 项流程全覆盖）

- `apps/ai-workspace-example/`（`@fit-apps/ai-workspace-example`）：Vapor + Vite，无新依赖，本地模拟流无网络/密钥/外部 URL；使用 13 个 AI 组件 + 核心组件。
- 流程覆盖（e2e 11 用例 × 4 视口 = 44 passed）：新建/切换/重命名/删除或清空会话；欢迎区 + 提示词；附件上传状态与失败门禁；模拟流式（Thinking/ToolCall/分片）；停止保留内容；失败重试/重新生成/Actions；Markdown/代码块/来源引用；Suggestion；24 条历史分页 + 阅读位置保持（`|ΔoffsetTop|≤2px`）+ 回底；会话切换取消旧请求并丢弃乱序/迟到分片；输入区状态；明暗 + 四视口无横向溢出。
- 门禁接入：根脚本 `ai-workspace-example:dev|build`、`test:consumer:types` 追加 tarball 消费测试、verify 15→16、verify-release 20→21、ci integration、Playwright webServer（`FIT_AI_WORKSPACE_TEST_PORT` 默认 5163）、vitest 登记应用单测、计数/顺序断言同步；文档 `apps/docs/ai/workspace-example.md` + AI 侧栏「参考应用」+ 指南交叉链接。

## 四、集成验证证据（Lead 复跑）

各任务评审时已在对应集成 tip 复跑全量非浏览器门禁 + 定向 Chromium 四视口 e2e/visual/a11y + 性能门禁（日志 `gate-logs/a0{4..9}-lead-verify.log`，均已归档）。最终代码状态 `64243f8`（= `24d5464` 除评审文档外无差异）的复跑结果（`gate-logs/a09-lead-verify.log`）：

| 门禁 | 结果 | 退出码 |
| --- | --- | ---: |
| `pnpm install --frozen-lockfile` | Lockfile is up to date | 0 |
| `pnpm lint` / `format:check` / `typecheck` | 通过（1106 文件 0 警告 0 错误；1328 文件格式合规） | 0 |
| `pnpm test:unit` | 147 files / 2103 tests passed | 0 |
| `pnpm test:coverage` | 98.37 / 94.25 / 98.98 / 99.57；公共工具 13/13 = 100% PASS | 0 |
| `pnpm build:ui` / `build:ai` / `ai-workspace-example:build` | 通过（41 / 14 组件 / 应用构建） | 0 |
| `pnpm test:package` | 11 files / 93 tests passed（公开示例 174） | 0 |
| `pnpm test:treeshake` | 6 files / 37 tests passed（与 package 串行） | 0 |
| `pnpm test:consumer` | types 11、styles 14、examples 4、size-audit 8 全过（含 ai-workspace-example tarball 独立消费） | 0 |
| `pnpm docs:build`、docs `check:api`、`check:coverage` | 通过；41 组件缺页 0 差异 0；35/35 | 0 |
| 定向 e2e（chromium-* 四视口：`ai-workspace-example` + `docs/{d03,d04,docs}`） | 116 passed（44 + 72） | 0 |
| `pnpm test:visual`（全量 visual-chromium） | 166 passed | 0 |
| 定向 a11y（`tests/accessibility/ai-workspace-example`） | 7 passed | 0 |
| `pnpm test:perf` | 40 passed | 0 |
| `pnpm test:perf:scenarios` | 3 passed；controlMedian 2.2–2.4ms；`ai-markdown-streaming` 1.17、`ai-bubble-list-100/500/1000` 2.32 / 10.83 / 20.65 | 0 |

分任务 Lead 复跑（均已记录于各评审报告）：A04 e2e 96 / visual 159 / a11y 21；A05 e2e 120 / visual 161 / a11y 17；A06 e2e 88 / visual 163 / a11y 19；A07 e2e 88 / visual 163 / a11y 19 / perf 40 / scenarios 3；A08 e2e 112 / visual 163 / a11y 21 / perf 40 / scenarios 3。

### 4.1 A09 性能门禁失败归因（环境偏差）

A09 线程运行期间机器高负载（Trae CN 86–95%、MsMpEng 约 228%），其 `test:perf`（1 failed | 39 passed，两次）与 `test:perf:scenarios`（1 failed | 2 passed）失败，`controlMedian` 9.7–10.6ms（正常 2.0–2.4ms），失败场景含未改动组件。A09 未修改组件库源码、`tests/perf/*` 与任何基线；Lead 在集成 tip 空闲复跑 `test:perf` 40/40、`test:perf:scenarios` 3/3 全过（controlMedian 2.2–2.4ms）。按先例判定为环境偏差，不刷新基线。

## 五、Captain 决策记录

1. A04：`FitAiAttachments.removable` 默认 `false`（ADR-012 已加勘误）；接受 `app.vue` 2 行 A04 接线。
2. A04/A05/A06：`locale/index.ts` 未具名再导出新消息接口类型（允许路径限制；`FitAiLocaleMessages` 结构已包含）；接受。
3. A05/A06：仅 Chromium 定向浏览器门禁（Firefox/WebKit 留待 RC.1 R07）；接受。
4. A07：接受首屏 JS gzip +1751B（+2.6%）；不新增 `tests/perf` 场景（既有完整性测试固定 20 场景，独立 benchmark 脚本取证）；单个持续增长的大代码块/大表格尾部整块重解析记录为已知限制。
5. A08：本轮不引入虚拟列表（数据依据）；默认同步挂载路径不变；接受 `FitAiBubbleListLocaleMessages` +4 文案键与 playground 整页基准 +64px。
6. A09：接受性能门禁失败为环境偏差；接受 `pnpm-lock.yaml` 新 importer；接受 AI 侧栏「参考应用」分组（不改 `ai/index.md`）。
7. 所有整页视觉基准（gallery/playground）仅按像素 diff 证据更新，其余既有基准零改动。

## 六、遗留项与 RC.1 衔接

1. **合并入 RC 分支与冻结基线刷新**：`fit2/beta3-integration`（`24d5464`）`--no-ff` 合并入 `fit2/rc-integration`；解决 R02（`check:api-freeze`、verify 16 步 / verify-release 21 步 / ci integration 18 步）与 A09（`ai-workspace-example:build`、verify 16 步 / verify-release 21 步 / ci 18 步）的接线合并 → 合并后 verify 17 步、verify-release 22 步、ci integration 19 步，并同步计数断言；随后 Lead 执行 `pnpm check:api-freeze --write` 刷新 `docs/superpowers/api/public-api-freeze.json` 纳入 8 个新 AI 组件与新增 API，作为 RC.1 冻结基线。
2. **RC.1 剩余任务**：R03（公开包声明与 exports 审计，按 14 个 AI 组件实际值）、R04（43 导出/332 旧测试迁移核对，纳入 Beta.3 新组件）、R05（1.x→2.0 迁移参考项目 `apps/migration-example/`）、R07（工具链与浏览器兼容矩阵，覆盖新组件与新参考应用，尝试 Firefox/WebKit）、R08（升级指南/FAQ/版本变更说明/已知限制，纳入 Beta.3 新组件、Markdown/BubbleList 优化、虚拟列表未引入、性能测量环境等）、R09（本地候选 2.0.0-rc.1 / 1.0.0-rc.1 + `rc1-acceptance.md`）。原 R06 已由 A09 完成，R09 复验 AI 工作台流程。
3. **已知限制（交 R08 记录）**：Beta.3 单块超大代码块/表格尾部整块重解析（99.9% parsedChars）；BubbleList 3000 条并发流式+滚动掉帧（25.55ms avg / 283.3ms max），未引入虚拟列表；`FitAiBubbleListLocaleMessages` 新增 4 键对直接构造字典的外部代码为类型级提示；`FitAiAttachments.removable` 默认 `false`；首屏 JS gzip +1751B；性能基线环境依赖（AMD Ryzen AI 9 365 / Node 24.12.0）与本机差异；Firefox/WebKit 未在本机全量验证（CI nightly 覆盖）；B07–B10 仍 BACKLOG。
4. **交付边界**：Beta.3 交付停留本地 `fit2/beta3-integration` → 合并入 `fit2/rc-integration`；不推送、不合并 `dev-vite8`、不发布、不打 tag（除非负责人指示）。

## 七、结论

**Beta.3 验收通过（ACCEPTED）**：方案第七章 §7.2–7.5 全部交付（8 个新 AI 组件、Markdown 性能优化、BubbleList 长会话优化、AI 工作台参考应用），A04–A09 全部 ACCEPTED；集成 tip 复跑全量非浏览器门禁 + Chromium 浏览器门禁 + 性能门禁全绿；遗留项与已知限制已明确交接 RC.1。
