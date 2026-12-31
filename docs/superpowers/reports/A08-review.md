# A08 评审报告 — FitAiBubbleList 长会话优化（Beta.3，方案 §7.4）

- 评审人：Lead（Captain FitUI）
- 评审日期：2026-12-30
- 被评审分支：`fit2/a08-bubble-list-history`（tip `02ff318`，代码 SHA `614066d`，基准 `a9c10a6`）
- 合并提交：`3c76cc3`（`--no-ff` 合并入 `fit2/beta3-integration`）
- 结论：**ACCEPTED**

## 一、需求符合性评审（方案 §7.4 七项 + ADR-012 §4 A08）

| 要求 | 判定 | 证据 |
| --- | --- | --- |
| 1. 向上加载历史消息 | ✅ | 新增可选 props `hasMore`/`loadingHistory`/`historyError`/`historyThreshold=48` 与 `load-history` 事件；滚动接近顶部或点击按钮触发、防重复、loading `role="status"`/失败 `role="alert"` + 重试按钮（失败时抑制自动触发）；`bubble-list-history.test.ts` 12 项 + e2e 历史加载/失败重试/键盘用例 |
| 2. 历史消息插入后保持原有阅读位置 | ✅ | pre 捕获首条可见消息锚点 + post 补偿 `scrollTop`（不依赖数组引用变化，兼容不可变替换式 prepend）；基准 `prepend-anchor-1000`：`anchorDeltaPx` 8080 → 0、`anchorPreserved` true、`hasNewButton` false；单测覆盖无几何/同时追加/跟随态；e2e 断言 prepend 锚定 |
| 3. 用户主动上滚后暂停自动跟随 | ✅ | 保留既有 `followThreshold`/`follow-change` 行为与「新消息」回底按钮；纯前插不误报新消息（比较首末消息签名），仅前插同时追加新消息时显示 |
| 4. 新消息到达时回到底部按钮（可访问与键盘） | ✅ | 既有按钮保留 + e2e 键盘 Enter 回底恢复跟随；a11y 语义断言通过 |
| 5. 大规模消息列表分批渲染并真实测量 | ✅ | opt-in `renderBatchSize`（默认 0 保持既有同步行为）：首批 50 条 4.3ms（同步 1000/3000 条 95.7/294ms），逐帧补全 1000 条 308.9ms/19 帧、3000 条 1357.3ms/59 帧；`bubble-list-batch.test.ts` 20 项（rAF/`setTimeout(16)` 回退、卸载取消、动态 props、窗口内追加/prepend、暂停锚定） |
| 6. 测量可变高度滚动表现后决定是否引入虚拟列表 | ✅ | 可变高度（1–9 段）测量：纯滚动 1000/3000 条 16.67ms/帧（60fps）；并发流式+滚动 3000 条 25.55ms avg / 283.3ms max 仍掉帧；`contain` 无改善、`content-visibility` 因可变高度/锚定风险拒绝并回退；**本轮不引入虚拟列表**（依据：纯滚动已 60fps、首屏由 `hasMore`+`renderBatchSize` 解决、完整 DOM 语义/无障碍/既有测试依赖），残余风险记录在报告 §十一 |
| 7. 保留以消息 ID 为稳定键的更新机制 | ✅ | 基准 `stream-update-1000`/`append-1000` `nodeIdentity=true`；分批测试断言既有 `<li>` 节点引用不变；既有 `bubble-list.test.ts` 11 项通过 |
| 8. 既有 props/events/slots 行为不变；`FitAiChat` 组合与既有 e2e 通过 | ✅ | 默认值下渲染 DOM 与既有行为不变；`FitAiChat` 实现未改；e2e `tests/e2e/ai` + `a03.spec.ts` 112 passed（四视口）；`tests/accessibility/components/a03.spec.ts` + `ai/ai.spec.ts` 21 passed |
| 公开 API / 基线 / 依赖 / 范围 | ✅ | 仅新增兼容可选 API（报告 §三）；`FitAiBubbleListLocaleMessages` 新增 4 个文案键（内置 zh-CN/en-US 已补齐，外部直接构造该接口字典需补齐，见 §四）；既有 perf 基线/阈值与既有 benchmark 脚本零改动；`pnpm-lock.yaml` 零改动；仅按像素 diff 证据更新 `playground-{light,dark}.png`（高度 5761→5825，+64px = 2 新示例 ×32px），`a03`/`gallery` 基准零改动 |
| TDD 红→绿、两轮自检、12 节报告 | ✅ | `gate-logs/a08-tdd-red.log`（4 文件 22 failed / 16 passed）；两轮自检（prepend 检测不依赖数组引用、纯前插不误报新消息、失败态自动重试与 loading 优先级、移除 `overflow-anchor: none` 保留原生锚定）；`docs/superpowers/reports/A08-report.md` 12 节 |

## 二、Lead 在集成分支 tip `3c76cc3` 复跑证据

日志 `gate-logs/a08-lead-verify.log`（隔离 `FIT_CONSUMER_CACHE_DIR`；浏览器门禁 `FIT_TEST_PORT=5178`、`FIT_GALLERY_TEST_PORT=5478`、`FIT_ADMIN_TEST_PORT=5179`；性能门禁空闲机器运行）。

| 步骤 | 结果 | 退出码 |
| --- | --- | ---: |
| `pnpm lint` / `format:check` / `typecheck` | 通过 | 0 |
| `pnpm test:unit` | 143 files / 2040 tests passed | 0 |
| `pnpm test:coverage` | 98.36 / 94.25 / 98.94 / 99.57；公共工具 13/13 = 100% PASS | 0 |
| `pnpm build:ui` / `build:ai` | 通过（41 / 14 组件） | 0 |
| `pnpm test:package` | 11 files / 93 tests passed（公开示例 174） | 0 |
| `pnpm test:treeshake` | 6 files / 37 tests passed（与 package 串行） | 0 |
| `pnpm test:consumer` | types 10、styles 14、examples 4、size-audit 8 全过 | 0 |
| `pnpm docs:build`、docs `check:api`、`check:coverage` | 通过；41 组件缺页 0 差异 0；35/35 | 0 |
| 定向 e2e（chromium-* 四视口：`tests/e2e/ai` + `tests/e2e/components/a03.spec.ts`） | 112 passed | 0 |
| `pnpm test:visual`（全量 visual-chromium） | 163 passed | 0 |
| 定向 a11y（`a03.spec.ts` + `ai/ai.spec.ts`） | 21 passed | 0 |
| `pnpm test:perf` | 40 passed | 0 |
| `pnpm test:perf:scenarios` | 3 passed；`ai-markdown-streaming` normalizedMin 1.13、`ai-bubble-list-100/500/1000` normalizedMin 2.36 / 11.10 / 21.62（基线未改，controlMedian 2.0–2.3ms） | 0 |

## 三、工程质量评审

- 历史加载协议为受控设计（`hasMore`/`loadingHistory`/`historyError` + `load-history` 事件），组件不自行请求数据；loading 优先于 error、失败时抑制自动触发需手动重试，状态机清晰且有 12 项单测。
- prepend 锚定：pre/post 双阶段捕获与补偿，兼容不可变数组替换、无布局环境安全空操作；保留浏览器原生滚动锚定（不自设 `overflow-anchor: none`）。
- 分批渲染为 opt-in，默认 0 保持既有 DOM/行为；rAF + `setTimeout(16)` 回退、`disposed` 守卫、`onScopeDispose` 取消帧/超时并移除滚动监听。
- 虚拟列表决策有对照实验数据（`contain`/`content-visibility` 实验日志）与明确理由；残余风险（3000 条并发流式+滚动掉帧、默认同步挂载未改）已如实披露。
- 范围控制：未改 `FitAiChat`、既有 perf 基线/阈值、既有 benchmark 脚本、锁文件；视觉基准仅按证据更新 playground 明暗两项。

## 四、Captain 决策

1. **接受本轮不引入虚拟列表**：数据依据充分（纯滚动 60fps、首屏由历史分页 + opt-in 分批解决、完整 DOM 语义/无障碍/既有测试依赖）；虚拟化作为后续显式 opt-in 能力记录到 R08 已知限制。
2. **接受默认同步挂载路径不变（`renderBatchSize=0`）**：保持既有行为与测试兼容，低首屏成本由业务显式开启；符合「既有 props 行为不变」。
3. **接受 `FitAiBubbleListLocaleMessages` 新增 4 个必需文案键**：内置 zh-CN/en-US 已补齐、运行时兼容；外部直接构造该导出接口字典需补齐键（类型层提示），属可接受的类型扩展，记录于 RC 文档。
4. **接受 `playground-{light,dark}.png` 整页基准更新**：+64px 来自 2 个新示例（`history`/`batch`），像素 diff 证据在 `gate-logs/a08-visual-baseline-{diff,update}.log`。

## 五、遗留与后续

1. 任务 worktree `.worktrees/a08` 与分支 `fit2/a08-bubble-list-history` 在合并后清理。
2. A09（AI 工作台参考应用）将使用 A08 的 `hasMore`/`loadingHistory`/`load-history`/`renderBatchSize` 能力实现历史消息上翻与阅读位置保持流程。
3. 冻结基线刷新仍在 Beta.3 全部合并入 `fit2/rc-integration` 后统一执行（A08 新增 5 个可选 props、1 个事件与 4 个文案键将进入基线）。

## 六、结论

**ACCEPTED** — A08 方案 §7.4 七项要求全部达标，历史加载/位置保持/分批渲染/可变高度测量与虚拟列表决策证据充分，兼容性与门禁全绿（含 perf 与 perf:scenarios），集成 tip `3c76cc3` 合并入 `fit2/beta3-integration`。
