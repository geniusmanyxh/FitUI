# A08 交付报告 — FitAiBubbleList 长会话优化（Beta.3）

## 一、任务信息与状态

| 项目 | 内容 |
| --- | --- |
| 任务 ID | A08（Beta.3，P1，方案 §7.4 / ADR-012 §4 A08） |
| 分支 | `fit2/a08-bubble-list-history` |
| worktree | `.worktrees/a08`（`F:/CodeSpace/FitUI/.worktrees/a08`） |
| base SHA | `a9c10a61f67c4fe0895cba3f0c1c7547a95dc76a`（`fit2/beta3-integration` tip，含 A07） |
| 最终代码 SHA | `614066d3e87d8aec5390896355e051ec31475658`（实现提交；测试提交 `0c9e93b…`、e2e/基准提交 `0db05f7…`、报告与 gate-logs 提交紧随其后，最终 HEAD 以 `git log -1` 为准） |
| 状态 | **READY_FOR_REVIEW** |

**原始问题与复现**：`FitAiBubbleList` 总是以 `v-for="item in items"` 一次性同步渲染全部消息，且没有内置历史分页协议；在可变高度（1–9 段）长会话基准上，base 源码同步挂载中位数 1000 条 100.3ms、3000 条 284ms、5000 条 476ms（DOM 节点 18995/56985/94983），首屏被阻塞；业务手工在数组头部插入历史消息时，原首条可见消息视口位移 8080px（`anchorPreserved=false`）且错误弹出「新消息」按钮；并发流式更新 + 滚动在 3000 条时平均帧耗时 26.11ms、最大 300.1ms（掉帧）。复现命令（base 源码）：
`node apps/benchmark/run-bubble-list-perf.mjs --label before --suite base`，证据
`gate-logs/a08-perf-before.log`、`gate-logs/a08-perf-before.json.log`。

**根因**：列表无历史加载协议与加载/失败状态机；滚动监听与列表 watcher 只在 DOM 更新后（`flush: 'post'`）执行「跟随落底 / 显示新消息按钮」，缺少 DOM 更新前（`pre`）捕获首条可见消息锚点、更新后补偿 `scrollTop` 的机制，也无法区分「前插历史」与「尾部新消息」；没有分批渲染窗口与调度，DOM 数量随消息数线性增长（约 19 节点/条）；未测量可变高度滚动与并发流式场景，无法为虚拟列表决策提供数据。本轮按任务卡 8 项要求完成可选历史协议、prepend 位置保持、opt-in 分批渲染与可变高度测量，并给出不引入虚拟列表的数据依据。

## 二、交付清单与修改范围

新增/修改实现（`packages/ai/src/bubble-list/`）：

| 文件 | 变更 | 作用 |
| --- | --- | --- |
| `bubble-list.vue` | +263 行 | 新增 5 个可选 props 与 `load-history` 事件；历史加载区（加载按钮 / loading / 失败重试）；滚动接近顶部触发与防重复；pre 捕获锚点 + post 补偿；分批渲染窗口与 rAF/`setTimeout(16)` 调度；卸载清理 |
| `types.ts` | +26 行 | `hasMore` / `loadingHistory` / `historyError` / `historyThreshold=48` / `renderBatchSize=0` 可选 props 与中文 JSDoc |
| `style/index.css` | +58 行 | 历史加载区、loading/error 文案、原生按钮样式与 `prefers-reduced-motion`；使用语义 tokens；**未**设置 `overflow-anchor`，保留浏览器原生滚动锚定兼容 |
| `component.meta.ts` | 更新 | 描述补充历史加载/锚定/分批渲染；`examples` 增加 `history`、`batch` |
| `examples/history.vue` | 新增 175 行 | 历史加载示例：2 页 × 10 条、500ms 模拟加载、失败一次后重试、追加新消息；`data-testid="bubble-list-history*"` |
| `examples/batch.vue` | 新增 114 行 | 分批渲染示例：240 条消息、`renderBatchSize=30`、重挂载按钮、跟随状态；`data-testid="bubble-list-batch*"` |
| `__tests__/bubble-list-history.test.ts` | 新增 388 行 / 12 用例 | 历史协议、防重复、失败重试、prepend 锚定（含不可变数组替换、无几何、同时追加新消息、跟随态）、完整链路 |
| `__tests__/bubble-list-batch.test.ts` | 新增 475 行 / 20 用例 | 默认 0 行为、首批/逐帧补全、锚定保持、节点身份、rAF/超时/卸载清理、动态 props、会话替换、窗口内追加/prepend |

文案、生成物与文档：

- `packages/ai/src/locale/messages.ts`：`bubbleList` 新增 `loadHistory` / `loadingHistory` / `historyError` / `retryHistory`，zh-CN 与 en-US 双语文案；`locale/__tests__/components.test.ts`、`messages.test.ts` 同步断言。
- `packages/ai/src/generated/{examples.json,manifest.json,docs-nav.json}`：由 `node internal/generators/bin/generate.mjs ai` 重新生成。
- `apps/docs/ai/bubble-list.md`：补充历史加载/锚定/分批渲染说明、Props（5 个新可选 props）、Events（`load-history`）、CSS Variables 与虚拟列表决策摘要；`apps/docs/ai/chat.md` 仅 5 行最小说明（`FitAiChat` 默认行为不变，可通过 `messages` 插槽自行组合新 API）。

浏览器测试与基准（`tests/`、`apps/benchmark/`，仅新增或非破坏性扩展）：

- `tests/e2e/components/a03.spec.ts`：新增 5 个 BubbleList 历史/失败重试/键盘回底/分批补全/暗色窄视口用例（+196 行）。
- `tests/accessibility/components/a03.spec.ts`：历史/分批示例加入明暗无障碍矩阵（+4 用例）并新增历史加载区语义用例（+1）；共 +30 行。
- `tests/visual/__snapshots__/visual-chromium/playground-{light,dark}.png`：仅更新 playground 两个基准（因新增两个示例区块，高度 5761→5825，像素 diff 证据见第九节）。
- 新增基准页面/脚本（未改动既有 `apps/benchmark` 脚本行为）：`apps/benchmark/bubble-list-perf.html`、`run-bubble-list-perf.mjs`、`src/bubble-list-perf-data.ts`、`src/bubble-list-perf-entry.ts`；结果写入被忽略的 `apps/benchmark/results/`，关键 JSON 复制为 `gate-logs/a08-perf-*.json.log`。
- 证据日志：`gate-logs/a08-*.log`（TDD 红灯、前后基准、全部非浏览器/浏览器/性能门禁）；本报告 `docs/superpowers/reports/A08-report.md`。

**未改动**：既有公开 API 名称/字段、`FitAiChat` 组件实现、`tests/perf` 既有场景/基线/门槛、既有 `apps/benchmark` 脚本、`pnpm-lock.yaml`/依赖、`TASKS.md`、其他视觉基准。

## 三、公开 API 与兼容性影响

全部为兼容性可选新增（ADR-012）：

| 新增 API | 类型 | 默认 | 语义 |
| --- | --- | --- | --- |
| `hasMore` prop | `boolean` | `false` | 为 true 时顶部渲染历史加载区；滚动距顶 ≤ `historyThreshold` 或点击按钮触发 `load-history`；false 时完全不渲染历史区，既有 DOM/行为不变 |
| `loadingHistory` prop | `boolean` | `false` | 受控加载态：显示 `role="status"` 文案、隐藏按钮、阻止重复触发；优先级高于 `historyError` |
| `historyError` prop | `boolean` | `false` | 受控失败态：显示 `role="alert"` 提示与重试按钮，暂停自动触发；点击重试按钮重新 emit `load-history`（父级需先复位 `historyError`） |
| `historyThreshold` prop | `number` | `48` | 距顶部触发阈值（px） |
| `renderBatchSize` prop | `number` | `0` | > 0 时初始仅渲染末尾该数量，更早消息按帧补全并保持阅读位置；0 一次性渲染全部（保持既有行为） |
| `load-history` event | `[]` | — | 请求加载更早历史消息（滚动接近顶部、点击加载按钮或失败重试） |

兼容性说明：

- 既有 props（`items` / `label` / `followThreshold`）、事件（`follow-change`）、`scrollToBottom()` expose、`role="log"` + `aria-live="polite"` 语义与「新消息」回底按钮均保留；默认值下渲染 DOM 与既有行为不变。
- 新事件为可选监听；新按钮为原生 `<button type="button">`，可键盘 Tab 聚焦/Enter 触发，加载区带 `aria-busy`、loading 为 `role="status"`、失败为 `role="alert"`。
- 语言字典 `FitAiBubbleListLocaleMessages` 新增 4 个文案键（zh-CN / en-US 已内置）；`FitAiLocale` 仅支持内置 `zh-CN` / `en-US`，运行时配置兼容；若外部代码直接构造该导出接口的自定义字典对象，需补齐这 4 个键（类型层面提示）。
- 既有 `FitAiChat` 组合未改动，e2e `tests/e2e/ai/*` 与 `a03.spec.ts` 全部通过；`apps/docs/ai/bubble-list.md` Props/Events 表完整，`check:api` 41 组件缺页 0 / 差异 0。
- 无新增依赖、无锁文件变更；`test:package`、`test:treeshake`、`test:consumer` 类型/样式/示例/体积审计全部通过。

## 四、关键实现决策

1. **历史加载触发与防重**：`handleScroll` 在 `scrollTop ≤ historyThreshold` 且 `hasMore && !loadingHistory && !historyError && !historyRequested` 时 emit `load-history` 并置 `historyRequested=true`；滚动离开阈值（`scrollTop > historyThreshold`）、回底或补偿后离开阈值时复位。失败态下自动触发被抑制，只能点击重试按钮；loading 态隐藏按钮并阻止重复 emit。
2. **prepend 锚定**：`readListSignature` 仅追踪 `length / firstId / lastId / lastContent / lastStatus`（避免深 watch O(n)），同时覆盖可变数组与不可变数组替换。`flush: 'pre'` 在 DOM 更新前判断「长度增长且首条 id 变化」，在 `items` 中定位旧首条 id 的下标；暂停跟随（`!following`）时用二分查找定位当前视口内首个可见 `.fit-ai-bubble-list__item`，记录其相对滚动容器顶部的偏移。`flush: 'post'` 后按 `after - before` 计算残余位移并补偿 `scrollTop += delta`；若纯前插则**不**设置 `hasNew`，仅当末条消息签名同时变化才显示「新消息」。跟随态下保持落底。
3. **跟随与回底兼容**：保留既有 `distance <= followThreshold` 判定与 `follow-change` 触发；上滚暂停后既有「新消息」按钮与 `scrollToBottom()` 行为不变；分批补全与 prepend 均不改变 `following` 状态。
4. **分批渲染窗口**：`renderedStart = length > renderBatchSize ? length - renderBatchSize : 0`，`visibleItems = items.slice(renderedStart)`，`<li :key="item.id">` 保持稳定键。挂载后与每次窗口推进后通过 `requestAnimationFrame` 推进一批（无 rAF 环境回退 `setTimeout(16)`）；暂停跟随状态下推进前捕获锚点、DOM 更新后补偿；跟随状态下持续落底。窗口内前插时同步右移 `renderedStart`，保持已渲染旧消息窗口不变；`renderBatchSize` 动态变更、会话替换、缩短、卸载均正确处理。
5. **清理**：`onScopeDispose` 设置 `disposed=true`、移除 scroll 监听、取消挂起 rAF/超时、清空 `pendingPrepend`/`pendingBatchAnchor`；回调内检查 `disposed`，卸载后不再写入状态。
6. **保留原生锚定兼容**：组件 CSS 不设置 `overflow-anchor: none`；显式 JS 补偿只修正 `after - before` 的残余位移，与浏览器原生滚动锚定可共存。基准中为隔离 JS 补偿效果，仅在基准页 `prepend-anchor-1000` 场景内联设置 `scroller.style.overflowAnchor='none'`。
7. **虚拟列表决策**：本轮**不引入**虚拟列表（数据见第七节）。依据：既有 perf 场景与无障碍/键盘/查找页内文本/稳定键测试依赖完整 DOM；纯滚动 1000–3000 条已达 60fps；首屏阻塞由 `renderBatchSize` 解决；并发流式 + 滚动在 3000 条的残余风险已记录并作为后续显式 opt-in 虚拟化的工作项，不改变默认 DOM/语义。

## 五、需求逐项对照（8 项）

| # | 要求 | 实现 | 测试/证据 | 结果 |
| --- | --- | --- | --- | --- |
| 1 | 向上加载历史消息（可选 props/events，接近顶部/上滚到顶部触发，防重复，loading 与失败可重试） | `hasMore` / `loadingHistory` / `historyError` / `historyThreshold` + `load-history`；滚动接近顶部或点击原生按钮触发；`historyRequested` 防重复；loading 状态文案与按钮隐藏；失败提示 + 重试按钮且暂停自动触发 | `bubble-list-history.test.ts` 12 用例（默认隐藏、按钮触发/loading 替换、滚动触发/离开阈值再触发/loading 抑制、阈值默认 48 与定制、失败重试/loading 优先/失败不自动触发、完整链路）；locale 测试；e2e 历史加载与失败重试用例；a11y 语义用例 | 通过 |
| 2 | 历史 prepend 后保持原有阅读位置（锚定原首条可见消息补偿） | pre 捕获首条可见消息偏移 + post 补偿 `scrollTop`；纯前插不显示「新消息」；稳定 key 复用节点；同时追加新消息时锚定且显示新消息 | `bubble-list-history.test.ts`（锚定/不可变数组替换/无几何/同时追加/跟随态/完整链路）；基准 `prepend-anchor-1000`：anchorDeltaPx 8080→0，anchorPreserved false→true；e2e 锚定用例 | 通过 |
| 3 | 用户主动上滚后暂停自动跟随（保留既有 followThreshold/follow-change 行为） | 既有距离判定与 `follow-change` 保留；暂停后 prepend/分批补全均不强制落底，不误报新消息；e2e 上滚暂停后新消息按钮出现 | 既有 `bubble-list.test.ts` 11 用例全部通过；新增 history/batch 暂停态用例；e2e 上滚暂停/回底恢复用例 | 通过 |
| 4 | 新消息到达时回到底部按钮（保留既有「新消息」按钮，可访问与键盘操作） | 保留既有原生按钮与 `scrollToBottom()`；prepend 不误触发，仅尾部新消息/追加触发；键盘 Enter 可回底并恢复跟随 | 既有 bubble-list 用例；e2e「上滚暂停后新消息按钮出现，键盘 Enter 回底恢复跟随」；a11y 无违规 | 通过 |
| 5 | 大规模消息列表分批渲染（或等价方案），真实测量滚动/更新表现 | `renderBatchSize` opt-in 分批窗口 + rAF/超时逐批补全，暂停时锚定；默认 0 保持同步全部渲染 | `bubble-list-batch.test.ts` 20 用例；e2e 240 条分批补全用例；基准 `mount-batch-first/total` 与 `scroll-*` 数据 | 通过 |
| 6 | 测量可变高度消息滚动表现后决定是否引入虚拟列表（给数据与结论） | 新基准页 `bubble-list-perf`（1–9 段可变高度）测挂载/流式/追加/prepend/滚动/并发流式滚动/分批；`contain` 与 `content-visibility` 对照实验；结论不引入虚拟列表，保留 opt-in 未来工作 | `gate-logs/a08-perf-{before,after,exp-contain,exp-cv}.json.log`；第七节数据与决策；`pnpm test:perf:scenarios` 既有 `ai-bubble-list-*` 通过 | 通过 |
| 7 | 保留消息 ID 稳定键更新机制（流式增量不重建既有节点） | `<li v-for="item in visibleItems" :key="item.id">`；分批/前插窗口变化不重建已有节点；流式只更新末条内容 | `bubble-list-batch.test.ts` 节点身份用例；基准 `stream-update-1000` nodeIdentity true、`append-1000` nodeIdentity true；e2e 流式/历史场景 | 通过 |
| 8 | 既有 props/events/slots 行为不变（只允许新增可选），`FitAiChat` 组合与既有 e2e 通过 | 既有 props/events/expose/slots 未改名未删除；默认值保持既有 DOM/行为；`FitAiChat` 未改；文档 `chat.md` 仅说明组合方式 | `pnpm test:unit`（143 文件/2040 用例）、既有 bubble-list 11 用例、e2e 112 用例（含 `tests/e2e/ai/*`、`a03.spec.ts`）、a11y 21、visual 7、check:api 0 差异 | 通过 |

## 六、测量方法与数据集环境说明

- **运行环境**：Node v24.11.1、win32 10.0.26300、Intel Core i9-14900HX（32 逻辑核）、内存 63.74GB、Chromium 161.0.8219.4、Vue 3.6.0-rc.20。基准在空闲本机运行，未并行其他门禁；端口仅使用分配值（基准 5162、e2e 5454、gallery 5464；docs preview 5403 未启动），未干扰主工作区预览（5100/5385），结束后本任务端口无残留监听。
- **数据集**（`apps/benchmark/src/bubble-list-perf-data.ts`）：确定性可变高度消息，第 `index` 条为 `(index % 9) + 1` 个段落（1–9 段），用户/助手交替，`completed` 状态；列表宿主 560×400px；数据构造不计入耗时。
- **场景口径**（`run-bubble-list-perf.mjs` + `bubble-list-perf-entry.ts`）：预热 3 次 + 正式 10 次，按统一方法计算上中位数（n=10 取第 6 个样本）、nearest-rank P95、最小值；动画禁用、字体就绪。`base` 套件 14 个场景：`mount-sync-{100,500,1000,3000,5000}`（同步挂载到 `nextTick`）、`stream-update-1000`（末条消息连续 100 次内容更新）、`append-1000`（追加 1 条新消息）、`prepend-anchor-1000`（暂停后前插 50 条历史并检查原首条可见消息位移与「新消息」按钮；基准页内联 `overflowAnchor='none'` 以隔离显式 JS 补偿）、`scroll-step-{1000,3000}`（120 次跳转滚动，测每步主线程耗时）、`scroll-frames-{1000,3000}`（60 个 rAF 帧滚动，测帧间隔）、`scroll-stream-{1000,3000}`（30 帧滚动同时持续更新末条消息，测并发帧表现）。`full` 套件在 `base` 之上追加 4 个分批场景：`mount-batch-first-{1000,3000}`（`renderBatchSize=50` 首批挂载耗时与已渲染数量）、`mount-batch-total-{1000,3000}`（逐帧补全到全部消息的总耗时、帧数、最终 DOM 节点数）。
- **对照实验**：在 base 源码上临时给消息项加 `contain: layout style` 与 `content-visibility: auto; contain-intrinsic-size: auto 100px`，仅跑 `--only scroll-stream-3000`，测完即回退（最终 CSS 不含这两条规则）。
- **既有 perf 场景**：`pnpm test:perf:scenarios` 使用仓库既有基线/阈值，未修改 `tests/perf/scenarios-baseline.json` 或任何既有门槛；本轮只读取结果作为回归证据。

## 七、优化前后测量数据与虚拟列表决策

### 7.1 挂载、流式更新、追加与 prepend 锚定（中位数；括号内为 min / p95）

| 场景 | 优化前（base） | 优化后（最终） | 说明 |
| --- | --- | --- | --- |
| mount-sync-100 | 10（9.4 / 12.6） | 10（8.9 / 12.2） | 同步路径未改算法，噪声范围 |
| mount-sync-500 | 47.1（43.9 / 62.4） | 48.6（42.7 / 58.8） | 噪声范围 |
| mount-sync-1000 | 100.3（84.9 / 120.4） | 95.7（88.1 / 113.6） | 噪声范围 |
| mount-sync-3000 | 284（269.5 / 344.3） | 294（282.8 / 371.5） | 噪声范围 |
| mount-sync-5000 | 476（452.4 / 563） | 478（445.3 / 534.5） | 噪声范围 |
| stream-update-1000 | 89.9（87.7 / 143.8），0.886ms/次，nodeIdentity=true | 92.4（84.4 / 132.5），0.844ms/次，nodeIdentity=true | 稳定 key 保留，节点未重建 |
| append-1000 | 2.5（2.2 / 3），nodeIdentity=true | 2.3（1.8 / 2.5），nodeIdentity=true | 稳定 key 保留 |
| prepend-anchor-1000 | 3.1（2.7 / 3.8）；scrollTop 82760→82760，anchorDeltaPx 8080，anchorPreserved=false，hasNewButton=true | 7.6（6.8 / 8.8）；scrollTop 82760→90840，anchorDeltaPx 0，anchorPreserved=true，hasNewButton=false | 增加锚点查找与补偿；位置保持、不再误报新消息 |

DOM 节点数：100/500/1000/3000/5000 条分别为 1895 / 9483 / 18995 / 56985 / 94983（每条约 19 个节点，前后一致）。

### 7.2 可变高度滚动与分批渲染（中位数；帧指标为 avg / max）

| 场景 | 优化前（base） | 优化后（最终） | 结论 |
| --- | --- | --- | --- |
| scroll-step-1000 | 0ms（0.0017ms/步） | 0ms（0.0017ms/步） | 120 步跳转滚动主线程开销可忽略 |
| scroll-step-3000 | 0ms（0.0008ms/步） | 0ms（0.0025ms/步） | 可忽略 |
| scroll-frames-1000 | 16.67ms（avg 16.67 / max 16.8） | 16.67ms（avg 16.67 / max 16.8） | 60fps |
| scroll-frames-3000 | 16.67ms（avg 16.67 / max 16.8） | 16.67ms（avg 16.67 / max 16.8） | 60fps |
| scroll-stream-1000 | 18.89ms（avg 18.89 / max 83.3） | 18.89ms（avg 18.89 / max 83.3） | 30 帧并发流式 + 滚动，1000 条基本稳定 |
| scroll-stream-3000 | 26.11ms（avg 26.11 / max 300.1） | 26.11ms（avg 25.55 / max 283.3） | 3000 条并发流式 + 滚动仍超过 16.7ms 帧预算，记录为残余风险 |
| mount-batch-first-1000 | — | 4.3ms（4.1 / 4.5），首批渲染 50/1000 | 首批仅 50 条，首屏成本从同步 100.3ms 降至 4.3ms |
| mount-batch-first-3000 | — | 4.3ms（4.1 / 6.0），首批渲染 50/3000 | 首屏成本从同步 294ms 降至 4.3ms |
| mount-batch-total-1000 | — | 308.9ms（306 / 320.2），19 帧，最终 18995 节点 | 逐帧补全，不阻塞首批渲染 |
| mount-batch-total-3000 | — | 1357.3ms（1274.6 / 1400.7），59 帧，最终 56985 节点 | 逐帧补全，不阻塞首批渲染 |

### 7.3 对照实验与虚拟列表决策

- **`contain: layout style`（消息项）**：`scroll-stream-3000` 中位数 26.11ms、avg 25.55ms、max 283.4ms，与优化后基线无实质改善（对照 `gate-logs/a08-perf-exp-contain.json.log`），**拒绝并回退**。
- **`content-visibility: auto; contain-intrinsic-size: auto 100px`**：`scroll-stream-3000` 中位数 20ms、avg 19.44ms、max 100ms（对照 `gate-logs/a08-perf-exp-cv.json.log`），帧耗时下降，但依赖固定 100px 内在尺寸估算，对 1–9 段可变高度消息会引入滚动条跳动与 prepend 锚定误差风险，且与查找/无障碍可见性语义存在潜在偏差，**拒绝并回退**（最终 CSS 不含该规则）。
- **虚拟列表决策：本轮不引入**。依据：
  1. 纯滚动场景 1000–3000 条均为 16.67ms/帧（60fps），`scroll-step` 主线程开销可忽略；无需为纯滚动引入虚拟化复杂度。
  2. 既有 perf 场景 `ai-bubble-list-100/500/1000`、无障碍 `role="log"` 完整语义、键盘可达、页内查找与稳定 key 断言均基于完整 DOM；虚拟化会改变默认 DOM 结构与行为，不符合「既有 props/events/slots 行为不变」。
  3. 首屏阻塞（同步挂载 100.3/284/476ms）通过 `hasMore` 历史分页 + `renderBatchSize` opt-in 分批渲染解决：首批 50 条仅 4.3ms，后续 19/59 帧内补全。
  4. 并发流式 + 滚动在 3000 条时平均 25.55ms、最大 283.3ms 仍掉帧，作为已知残余风险记录；建议长会话优先启用 `hasMore` 分页控制 DOM 规模，必要时启用 `renderBatchSize`；虚拟列表留作后续显式 opt-in 能力（需同时解决可变高度测量、prepend 锚定、回底、键盘/屏幕阅读器与既有测试兼容）。
- **既有 perf 场景回归**（最终树）：`ai-bubble-list-100` 中位数 6.4ms / min 6 / normalizedMin 2.48；`ai-bubble-list-500` 24.7ms / 23 / 10.6364；`ai-bubble-list-1000` 50.8ms / 48.7 / 23.5714；均在既有阈值内，基线未改（`gate-logs/a08-test-perf-scenarios.log`）。`pnpm test:perf` 40 用例通过，其中基准脚本 `bubble-list` 中位数 30ms、p95 36.7ms（`gate-logs/a08-test-perf.log`）。

## 八、测试清单与 TDD/等价证据

- **新增单元测试（32 用例）**：
  - `bubble-list-history.test.ts`（12）：默认不渲染历史区；`hasMore` 按钮触发与 loading 状态替换；`hasMore=false` 忽略 loading/error；滚动接近顶部触发、防重复、离开阈值后可再次触发、loading 期间不触发；`historyThreshold` 默认 48 与定制边界；`historyError` 提示与重试、失败时自动触发被抑制、loading 优先于 error；prepend 锚定（含不可变数组替换、无布局几何、同时追加新消息、跟随态）；完整历史加载链路（触发→loading→prepend 锚定→再次滚顶触发下一页）。
  - `bubble-list-batch.test.ts`（20）：默认 `renderBatchSize=0` 一次性渲染且不调度计时器；> 0 时首批仅渲染末尾批量、按帧补全、稳定 key 复用节点；批量 ≥ 消息数同步渲染；暂停后补全锚定且不显示新消息；跟随态持续落底；rAF 可用/不可用回退 `setTimeout(16)`/卸载取消挂起帧与超时/卸载后回调不生效；暂停后关闭/开启分批；窗口内暂停后 prepend；窗口内流式节点身份保持；动态 props 变化（0→正数、正数→0、正数调整）；会话替换/缩短；窗口内追加；窗口内 prepend；空列表追加一批。
  - `locale/__tests__/messages.test.ts`、`components.test.ts`：zh-CN / en-US 历史文案字典与组件渲染文案断言。
- **TDD 红灯证据**：先写 `bubble-list-history.test.ts`、`bubble-list-batch.test.ts` 与 locale 测试，运行
  `pnpm exec vitest run packages/ai/src/bubble-list/__tests__/bubble-list-history.test.ts packages/ai/src/bubble-list/__tests__/bubble-list-batch.test.ts packages/ai/src/locale/__tests__/components.test.ts packages/ai/src/locale/__tests__/messages.test.ts`
  → `Test Files 4 failed (4)`、`Tests 22 failed | 16 passed (38)`、exit 1（`gate-logs/a08-tdd-red.log`）；随后实现转绿。
- **既有单元测试**：`bubble-list.test.ts` 11 用例全部通过；全量 `pnpm test:unit` 143 文件 / 2040 用例通过；`pnpm test:coverage` 全局 98.36% stmts / 94.25% branch / 98.94% funcs / 99.57% lines，`bubble-list.vue` 95.91 / 92.37 / 97.82 / 100，tools 覆盖 13/13 100% PASS（`gate-logs/a08-test-coverage.log`）。
- **示例与文档**：公开示例总数 174，`pnpm test:package` 11 文件 / 93 用例通过（含真实 tarball 生产构建与严格类型检查）；`docs:build`、`check:api`（41 组件缺页 0 差异 0）、`check:coverage`（35/35 covered）通过；新示例 `history`、`batch` 同步至生成物与文档。
- **稳定键/等价证据**：基准 `stream-update-1000` 与 `append-1000` 的 `nodeIdentity=true`；分批测试断言已有 `<li>` 节点引用不变；e2e 历史加载/分批/流式场景通过。

## 九、浏览器验证与视觉基准更新证据

- **e2e**：`FIT_TEST_PORT=5454 FIT_GALLERY_TEST_PORT=5464 pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --project=chromium-* tests/e2e/ai tests/e2e/components/a03.spec.ts` → **112 passed**（2.2m，4 个 Chromium 视口，`gate-logs/a08-e2e.log`）。新增 5 个 `a03.spec.ts` 用例：
  1. BubbleList：向上加载历史 → loading → prepend 锚定原首条可见消息；
  2. BubbleList：历史加载失败提示与键盘重试恢复，加载按钮键盘可达；
  3. BubbleList：上滚暂停后新消息按钮出现，键盘 Enter 回底恢复跟随；
  4. BubbleList：大规模列表分批渲染按帧补全至全部且保持跟随；
  5. BubbleList：历史加载示例暗色主题与窄视口不整体溢出。
- **a11y**：`... --project=a11y-chromium tests/accessibility/components/a03.spec.ts tests/accessibility/ai/ai.spec.ts` → **21 passed**（28.5s，`gate-logs/a08-a11y.log`）。`history` / `batch` 示例加入 light/dark 演示矩阵（+4 用例），新增历史加载区语义用例（role=log、aria-label、aria-busy、loading `role=status`、失败 `role=alert`、重试按钮可聚焦，axe 无 serious/critical 违规）。
- **visual**：`... --project=visual-chromium tests/visual/theme-baseline.spec.ts tests/visual/components/a03.spec.ts tests/visual/components/gallery.spec.ts` → 最终 **7 passed**（13.5s，`gate-logs/a08-visual.log`）。更新依据：
  - 更新前差异（`gate-logs/a08-visual-baseline-diff.log`）：`playground-light.png` / `playground-dark.png` 期望 1440×5761，实际 1440×5825（新增 `history` / `batch` 两个示例区块导致高度 +64px）；暗色差异 105752 像素（占全图像素 ratio 0.02）；`a03.spec.ts` 与 `gallery.spec.ts` 基准均通过、零改动。
  - 仅以 `--update-snapshots` 重新生成 `tests/visual/__snapshots__/visual-chromium/playground-light.png` 与 `playground-dark.png`（`gate-logs/a08-visual-baseline-update.log`），最终视觉门禁 7 用例通过；未改动其他视觉基准。
  - 截图证据即上述两个已提交的视觉基准 PNG 与差异/更新日志；交互行为由 e2e/a11y 断言覆盖。

## 十、门禁命令与结果（实际命令 + exit code，均在最终源码树复跑）

| 门禁 | 实际命令 | 结果 | exit | 日志 |
| --- | --- | --- | --- | --- |
| lint | `pnpm lint` | 0 warnings / 0 errors（1082 文件、96 规则） | 0 | `gate-logs/a08-lint.log` |
| format | `pnpm format:check` | 1298 文件格式正确 | 0 | `gate-logs/a08-format-check.log` |
| typecheck | `pnpm typecheck` | 无类型错误 | 0 | `gate-logs/a08-typecheck.log` |
| unit | `pnpm test:unit` | 143 文件 / 2040 用例通过 | 0 | `gate-logs/a08-test-unit.log` |
| coverage | `pnpm test:coverage` | 全局 98.36% stmts / 94.25% branch / 98.94% funcs / 99.57% lines；`bubble-list.vue` 95.91 / 92.37 / 97.82 / 100；tools 13/13 100% PASS | 0 | `gate-logs/a08-test-coverage.log` |
| build:ui | `pnpm build:ui` | 41 组件构建完成 | 0 | `gate-logs/a08-build-ui.log` |
| build:ai | `pnpm build:ai` | 14 组件构建完成 | 0 | `gate-logs/a08-build-ai.log` |
| package | `pnpm test:package` | 11 文件 / 93 用例通过（示例数 174；与 treeshake 串行） | 0 | `gate-logs/a08-test-package.log` |
| treeshake | `pnpm test:treeshake` | 6 文件 / 37 用例通过 | 0 | `gate-logs/a08-test-treeshake.log` |
| consumer | `pnpm test:consumer` | 类型 3 文件/10 用例、样式 4 文件/14 用例、示例 1 文件/4 用例、体积审计 1 文件/8 用例全部通过 | 0 | `gate-logs/a08-test-consumer.log` |
| docs build | `pnpm docs:build` | 构建完成（4.60s） | 0 | `gate-logs/a08-docs-build.log` |
| docs api | `pnpm --filter @fit-apps/docs check:api` | 41 组件，缺页 0，差异 0 | 0 | `gate-logs/a08-docs-check-api.log` |
| docs coverage | `pnpm --filter @fit-apps/docs check:coverage` | 35 目录：covered 35 / pending 0 / missing 0 | 0 | `gate-logs/a08-docs-check-coverage.log` |
| e2e | `FIT_TEST_PORT=5454 FIT_GALLERY_TEST_PORT=5464 pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --project=chromium-* tests/e2e/ai tests/e2e/components/a03.spec.ts` | 112 用例通过（4 视口） | 0 | `gate-logs/a08-e2e.log` |
| a11y | `FIT_TEST_PORT=5454 FIT_GALLERY_TEST_PORT=5464 pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --project=a11y-chromium tests/accessibility/components/a03.spec.ts tests/accessibility/ai/ai.spec.ts` | 21 用例通过 | 0 | `gate-logs/a08-a11y.log` |
| visual | `FIT_TEST_PORT=5454 FIT_GALLERY_TEST_PORT=5464 pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --project=visual-chromium tests/visual/theme-baseline.spec.ts tests/visual/components/a03.spec.ts tests/visual/components/gallery.spec.ts` | 7 用例通过（仅 playground 明暗基准按证据更新） | 0 | `gate-logs/a08-visual.log` |
| perf | `pnpm test:perf` | 6 文件 / 40 用例通过 | 0 | `gate-logs/a08-test-perf.log` |
| perf scenarios | `pnpm test:perf:scenarios` | 1 文件 / 3 用例通过；`ai-bubble-list-100/500/1000` normalizedMin 2.48 / 10.6364 / 23.5714（基线未改） | 0 | `gate-logs/a08-test-perf-scenarios.log` |
| 基准前后 | `node apps/benchmark/run-bubble-list-perf.mjs --label before --suite base` / `--label after --suite full` | 14 / 18 场景完成，数据见第七节 | 0 | `gate-logs/a08-perf-before.log`、`a08-perf-after.log`、`a08-perf-before.json.log`、`a08-perf-after.json.log` |
| 对照实验 | `node apps/benchmark/run-bubble-list-perf.mjs --label exp-contain --suite base --only scroll-stream-3000` / `--label exp-cv ...` | 2 场景完成（均已回退 CSS） | 0 | `gate-logs/a08-perf-exp-contain.json.log`、`a08-perf-exp-cv.json.log` |
| TDD 红灯 | `pnpm exec vitest run packages/ai/src/bubble-list/__tests__/bubble-list-history.test.ts packages/ai/src/bubble-list/__tests__/bubble-list-batch.test.ts packages/ai/src/locale/__tests__/components.test.ts packages/ai/src/locale/__tests__/messages.test.ts` | 4 文件失败（22 failed / 16 passed，红灯证据） | 1 | `gate-logs/a08-tdd-red.log` |

补充：以上非浏览器/浏览器/性能门禁均在最终源码树（移除 `overflow-anchor` CSS 规则后的最终树）复跑；`test:package` 与 `test:treeshake` 串行执行；浏览器测试仅用 5454/5464，基准仅用 5162；结束后检查 `netstat` 本任务端口无监听，仅主工作区预览 5100/5385 保持原状未被干扰。`git diff --check` 通过。

## 十一、两轮自检发现与修复及剩余风险与偏差

### 第一轮自检（需求覆盖与交互语义）

- 逐项核对 8 项要求，确认每项均有实现、自动化测试与证据日志；补充了历史加载完整链路、暂停态分批锚定、窗口内追加/prepend 等边界用例。
- 发现并修复：**prepend 检测不能依赖数组引用变化**——业务可能以不可变数组替换方式前插，watch 仅追踪长度/首末签名并在 `next.length > prev.length && next.firstId !== prev.firstId` 时定位旧首条 id 下标，同时新增不可变数组替换式 prepend 用例锁定。
- 发现并修复：**纯历史前插误显示「新消息」**——通过比较前末条消息签名计算 `lastChanged`，纯前插不置 `hasNew`，仅前插同时追加新消息时显示；测试与基准 `hasNewButton=false` 验证。
- 发现并修复：**失败态自动重试与 loading 优先级**——`historyError=true` 时 `maybeAutoLoadHistory` 直接返回，只能手动点击重试；模板 `loadingHistory` 分支优先于 `historyError`；`historyRequested` 在滚动离开阈值、回底及补偿后离开阈值时复位，避免重复触发。

### 第二轮自检（兼容性、清理、覆盖率与范围）

- 发现并调整：**移除组件 CSS 中的 `overflow-anchor: none`**——为保留浏览器原生滚动锚定兼容，不在组件层禁用原生锚定；显式 JS 仅补偿残余位移，基准页内联禁用原生锚定仅用于隔离测量；移除后重跑最终树全部门禁（unit/coverage/build/package/treeshake/consumer/docs/e2e/a11y/visual/perf/perf:scenarios）。
- 清理审查：`onScopeDispose` 置 `disposed`、移除 scroll 监听、取消 rAF/超时并清空挂起锚点；`revealNextBatch` 检查 `disposed`；补充卸载取消帧/超时/卸载后回调不生效/无 rAF 回退等测试。
- 兼容与范围审查：确认既有 props/events/expose 未变、`FitAiChat` 未改、无依赖/锁文件改动、无既有 perf 基线/阈值/脚本改动；`bubble-list.vue` 覆盖率 95.91/92.37/97.82/100；文档/生成物/示例计数对齐（`check:api` 0 差异、`check:coverage` 35/35、示例 174）；视觉基准仅以像素差异证据更新 playground 明暗两张。

### 剩余风险与偏差

- **并发流式 + 滚动 3000 条仍掉帧**：平均帧耗时约 25.55ms、最大 283.3ms（中位数 26.11ms）；本轮不引入虚拟列表，建议长会话用 `hasMore` 控制已加载消息量并配合 `renderBatchSize`，虚拟化作为后续显式 opt-in 能力评估。
- **默认同步挂载路径未改**：`renderBatchSize=0` 时 3000/5000 条同步挂载仍约 294/478ms（保持既有行为与测试兼容）；需要低首屏成本的业务需显式开启 `renderBatchSize`（首批 50 条 4.3ms，全量补全总耗时 1000 条 308.9ms / 19 帧、3000 条 1357.3ms / 59 帧）。
- **锚定补偿依赖布局几何**：无布局环境（如 jsdom 未注入 rect）位移为 0 时安全空操作（已有用例）；浏览器中保留原生滚动锚定，显式补偿只处理残余位移，不同浏览器实现差异仍需真实设备观察。
- **视觉基准变更**：因新增 `history` / `batch` 示例，playground 亮/暗基准高度 5761→5825（+64px），暗色差异 105752 像素（ratio 0.02）；已按任务卡仅更新受影响两项并保留差异/更新日志，`a03` 与 `gallery` 基准零改动。
- **语言接口类型提示**：`FitAiBubbleListLocaleMessages` 新增 4 个必需文案键；内置 zh-CN/en-US 与运行时配置完全兼容，外部若直接构造该导出接口的自定义字典对象需补齐键（无自定义文案注入 API）。
- **性能数据口径**：单机微基准（Windows / Chromium 161 / Node 24.11.1），绝对毫秒受机器负载影响；前后同机同口径对比有效。既有 perf 基线/阈值与既有基准脚本未改，新测量仅落在新增 `apps/benchmark` 脚本与 `gate-logs`。

## 十二、提交记录与结论

| 提交 | 说明 | 文件 |
| --- | --- | --- |
| `0c9e93b5298b85f0dc00cb01a01f01ea5fe557fa` | `test(ai): 新增 FitAiBubbleList 历史加载与分批渲染测试（TDD 先行）` | 4 个测试文件（+919/-2） |
| `614066d3e87d8aec5390896355e051ec31475658` | `feat(ai): 实现 FitAiBubbleList 长会话历史加载、位置锚定与分批渲染` | `bubble-list.vue`、`types.ts`、`style/index.css`、`component.meta.ts`、`examples/{history,batch}.vue`、`locale/messages.ts`、生成物、文档（12 文件，+765/-47） |
| `0db05f74726871ee3a21891f5a696a168d953943` | `test(ai): 补充 BubbleList 长会话 e2e、无障碍、视觉基准与性能基准脚本` | e2e/a11y spec、playground 明暗基准、4 个基准文件（8 文件，+739） |
| 本报告提交 | `docs(ai): 归档 A08 交付报告与门禁日志` | `A08-report.md` + `gate-logs/a08-*.log`（`git add -f`） |

**结论**：8 项要求均已完成并有代码、自动化测试、可变高度测量数据与门禁日志证据；新增 API 均为兼容性可选新增，既有行为与 `FitAiChat` 组合保持不变；全部门禁 exit 0（TDD 红灯日志为预期 exit 1 证据），状态 **READY_FOR_REVIEW**。未执行 push、merge、tag、部署或发布。
