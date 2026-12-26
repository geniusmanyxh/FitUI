# A03 交付报告 — FitAiBubbleList / FitAiChat

- 分支：`fit2/a03-chat`（worktree `.worktrees/a03`，base fd92a40）
- 组件目录：`v2/packages/ai/src/{bubble-list,chat}/`
- 权威依据：任务卡 `docs/superpowers/tasks/A03.md`、计划第八章 8.3/8.4 与 13.7、ADR-001~006（§4/§5 核心契约）、design-system.md + C01 设计参考、A01/A02 已合并实现。

## 一、交付清单

每组件含 `types.ts` / `<name>.vue` / `index.ts` / `component.meta.ts` / `style/index.css` / `examples/` / `__tests__/`：

| 组件            | category | 示例              | 单测数 | 说明                                                                                                   |
| --------------- | -------- | ----------------- | ------ | ------------------------------------------------------------------------------------------------------ |
| FitAiBubbleList | data     | basic / follow    | 9      | items 受控、role=log 滚动容器、自动跟随/上滚暂停/「新消息」回底恢复、稳定 key（O-3）、卸载清理滚动监听 |
| FitAiChat       | nav      | basic / full-chat | 8 + 6  | 三区组合布局（messages/prompts/sender 插槽 + default 整体替换）、高度受控容器内滚动、不内嵌模型请求    |

配套交付：

- 组合演示 `chat/examples/full-chat.vue`（演示 ID `ai/chat/full-chat`）：内联自包含 abort-aware 模拟流（ADR-006 §4，零 playground 内部 import），覆盖 发送→pending→streaming→completed / 停止 / pending 期取消 / 错误保留内容 全链路，配合 follow 示例覆盖滚动跟随暂停恢复。
- 画廊分片 `v2/tests/fixtures/component-gallery/src/sections/a03.vue`（单根 `gallery-a03`，列表 × 状态 × 明暗矩阵）；`app.vue` 临时接线自检后已 `git checkout` 还原，未提交（ADR-005 §6）。
- 浏览器测试：`tests/e2e/components/a03.spec.ts`（10 用例 × 3 浏览器 × 4 视口 = 120）、`tests/accessibility/components/a03.spec.ts`（4 演示 × 明暗 + live region 语义 + 画廊明暗 = 11）、`tests/visual/components/a03.spec.ts`（画廊分片 locator 明暗基准 `a03-light.png` / `a03-dark.png`，threshold:0 + 全局比例阈值，仅新增自己的基准）。
- 文档页：`v2/apps/docs/ai/{bubble-list,chat}.md`（计划 9.6 模板 + ADR-003 §3；full-chat 接入 DemoFrame；写明受控模式——模型请求由业务负责，Vapor 用法说明）。
- 遗留修复：O-3（稳定 key）与 O-4（教学示例计时器清理），证据见第四节。
- 生成产物仅经 `pnpm build:ai` 再生成（6 个组件入口）；`packages/ai/package.json` exports 同步属管线允许产物。

## 二、关键实现决策

1. **纯 Vapor 自包含**：`<script setup lang="ts" vapor>`，无 `h()`/VNode/实例 API；BubbleList 组合 A01 `FitAiBubble`，Chat 组合 BubbleList + A02 Sender/Prompts，全部经包内公开导出消费。
2. **O-3 稳定 key**：`li v-for :key="item.id"`（bubble-list.vue:87）——追加/流式增量/前插均按消息 id 复用节点，流式增量不整列表重建；A01 markdown.vue 内部块级 key 未触碰（任务卡明确不在范围）。
3. **跟随状态机**：`following` 初始 true；scroll 监听（passive）按 `scrollHeight - scrollTop - clientHeight ≤ followThreshold`（默认 24px，types.ts 文档化）判定回底/暂停；暂停期间新内容置 `hasNew` 显示「新消息」按钮，点击 `scrollToBottom()` 回底恢复并 emit `follow-change`。
4. **避免 O(n²)/深 watch**：watch 源只取 `[items.length, 末条.id, 末条.content, 末条.status]`（flush: 'post' 保证 DOM 已更新），流式增量与新增均触发、不做全量深遍历；13.7 的 500 条/1000 次增量正式测量归 Q03。
5. **可访问性**：滚动容器 `role="log"` + `aria-live="polite"` + 可定制 `aria-label` + `tabindex="0"` 键盘可达；ul>li 列表语义；「新消息」原生 button 可聚焦可点击。
6. **卸载清理**：scroll 监听经 `onScopeDispose` 移除；full-chat 演示 `onUnmounted` abort，abort-aware delay `clearTimeout`（O-4 范式）。
7. **Chat 布局**：flex 纵向三区，messages 区 `min-height: 0` + 容器内滚动，页面不整体溢出（e2e 移动端视口断言纵横两向 ≤1px）；`default` 插槽整体替换、`messages/prompts/sender` 分区替换；prompts 区仅在提供插槽或非空 items 时渲染。
8. **样式全 tokens**：`.fit-` 前缀 + `--fit-` 变量 + `data-fit-theme` 明暗两套，无硬编码色值。

## 三、门禁结果（日志 `v2/gate-logs/a03-*.log`，本任务按派发约定 `git add -f` 入库）

| 门禁           | 结果                                                                                  |
| -------------- | ------------------------------------------------------------------------------------- |
| lint           | 0 warnings / 0 errors（636 文件）                                                     |
| format:check   | 787 文件全部符合（新文件先经 oxfmt 绝对路径格式化）                                   |
| typecheck      | vue-tsc 0 errors                                                                      |
| test:unit      | 69 文件 / 969 用例全过（含 A03 新增 23：bubble-list 9 + chat 8 + full-chat 6；1075s） |
| e2e a03        | 10 用例 × 12 项目（3 浏览器 × 4 视口）= 120 passed（6.5m）                            |
| a11y a03       | 11 passed（35.1s，axe 零 serious/critical + live region 语义 + 画廊明暗）             |
| visual a03     | 首跑 `--update-snapshots=missing` 生成 2 基准（24.3s），裸跑复验 2 passed（23.2s）    |
| build:ai       | 连跑两遍，产物文件 SHA-256 清单 diff 为空（幂等 OK；run1/run2.sha 随日志入库）        |
| test:package   | 5 文件 / 48 用例全过（90.2s，与 treeshake 串行）                                      |
| test:treeshake | 1 文件 / 8 用例全过（51.8s）                                                          |
| ui 隔离        | `git diff -- v2/packages/ui v2/internal` 为空（零变化）                               |
| 公共配置隔离   | playwright.config.ts / pnpm-lock.yaml diff 为空                                       |
| docs 构建      | e2e globalSetup 构建 22.1s 绿（含新增 bubble-list/chat 两页，无死链）                 |

浏览器测试均在沙箱外、显式 `FIT_TEST_PORT=5363 FIT_GALLERY_TEST_PORT=5373`、跑前 netstat 确认端口无 LISTENING、同 worktree 串行；收工前复查无遗留进程。

## 四、遗留修复证据（O-3 / O-4）

**O-3（A01 评审 minor-1：流式列表 `:key="index"`）**

- 修复归属：BubbleList 列表渲染方，`li :key="item.id"`（`bubble-list.vue:87`）。
- TDD 证据：`bubble-list/__tests__/bubble-list.test.ts:66`「O-3：以消息 id 为稳定 key」——流式增量（末条 content 两次变化）、追加、前插三种操作后，既有 `li` DOM 节点身份（`toBe` 引用相等）均不变，证明不整列表重建。
- 浏览器证据：e2e「新消息与流式增量自动跟随到底」用例在 3 浏览器 × 4 视口下验证增量渲染与跟随。

**O-4（D04 评审 minor-1：教学示例裸 setTimeout 未清理）**

- 修复：`v2/apps/docs/ai/index.md` 教学示例新增 abort-aware `delay(ms, signal)`（abort 时 `clearTimeout` + 移除监听并立即 resolve），`mockReply` 改为 `await delay(80, signal)`；diff 仅限该示例（+20/-1），无其他改动。
- TDD 证据：`chat/__tests__/full-chat.test.ts:124`「O-4 范式：卸载时 abort」——streaming 中 `getTimerCount() > 0`，`unmount()` 后 `getTimerCount() === 0`；完成/停止/取消/错误四路径亦各自断言计时器归零（:63/:81/:95/:114）。
- 同范式落地于 `chat/examples/full-chat.vue`（内联模拟流全部经 abort-aware delay）。

## 五、e2e 瞬态断言竞态的发现与修复（调试记录）

1. **现象**：full-chat 完成链路用例在 attempt2 中 17 处失败于 `toHaveText('streaming')` 超时，但组件行为疑似正常。
2. **探针取证**（`gate-logs/a03-streaming-probe.log`）：页内记录状态时间线 pending 25ms → streaming 430ms → 每 ~62ms 增量 → completed 802ms——组件完全正确，streaming 窗口仅 ~370ms。
3. **根因**：Playwright `toHaveText` 退避轮询间隔达 500ms，确定性跳过 ~370ms 瞬态窗口，属测试范式问题而非组件缺陷。
4. **修复**：完成链路用例改页内 MutationObserver 记录状态变迁序列，断言 `['completed','pending','streaming','completed']`（theme.spec 历史同范式）；停止用例改 `expect.poll(..., { intervals: [50] })` 密集轮询捕捉瞬态。
5. **次生问题**：attempt3 中 8 处 null 元素错误——chromium/webkit 的 load 事件早于 vapor 演示挂载；装观察器前加 `await expect(status).toBeVisible()` 守卫后，终跑 120 全绿。
6. **过滤器教训**（attempt1）：裸 `a03` 过滤器会匹配 worktree 路径 `.worktrees/a03` 导致全量误跑；定向过滤必须用正则 `'a03\.spec\.ts'`。
7. **pnpm 伪影说明**：失败退出的 playwright 运行末尾会出现 `ERR_PNPM_RECURSIVE_EXEC_FIRST_FAIL Command "playwright" not found`（Windows shim 在 exit≠0 时的伪影）；本次全部绿跑日志收尾干净，以测试总结行为准。

## 六、两轮自检

**第一轮（任务卡逐项核对）**：交付项 1–9 逐条对照——BubbleList 契约（items 受控 / 自动跟随 / 上滚暂停 / 「新消息」按钮回底恢复 / 阈值文档化 / 稳定 key / role=log + aria-live + tabindex / 卸载清理监听）与 Chat 契约（三区组合 / 各区域插槽替换 + default 整体替换 / 高度受控容器内滚动 / 不内嵌模型请求）全部落地且有单测+e2e 证据；meta category data/nav、docs `ai/<dir>`、示例 ≥2/组件；full-chat 内联自包含（零 playground import）覆盖全链路；O-3/O-4 修复范围核验（markdown.vue 未触碰、index.md diff 仅限该示例）；allowed_paths 之外零改动（git diff 目录清单核验）。

**第二轮（门禁与浏览器复验）**：e2e 修复后 12 项目复跑 120 全绿；a11y 11 全绿（含画廊明暗）；visual 基准生成后裸跑复验通过（threshold:0 无抖动）；build:ai 连跑两遍哈希清单零差异；lint/format:check/typecheck/test:unit（全量 969）/test:package（48）/test:treeshake（8）串行全绿；ui/internal/锁文件/根配置 diff 为空；app.vue 还原后未入提交；收工前 netstat 复查测试端口无 LISTENING 残留。

## 七、偏差与遗留

1. **e2e 瞬态断言范式调整**：streaming 瞬态（~370ms）无法用默认退避轮询的 `toHaveText` 稳定捕捉，改为页内状态序列记录 + 密集轮询（详见第五节）；断言语义更严格（完整状态序列），非放松。
2. **app.vue 未提交**：A03 分片接线仅用于自检，交付前已还原；画廊正式接入由 Lead 完成（ADR-005 §6）。
3. **gate-logs 入库**：按本任务派发约定，`v2/gate-logs/a03-*.log` 与幂等哈希清单经 `git add -f` 入库供审计（与 A02 时期"不入库"约定不同，以本任务派发为准）。
4. **视觉基准为本机 chromium 生成**：跨平台渲染差异由全局比例阈值兜底；按 `gallery-a03` 分片 locator 截图，Lead 集成整页顺序变化不影响本基准。
5. **性能正式测量归 Q03**：本任务以轻量 watch 源 + 稳定 key 避免明显 O(n²) 渲染，13.7 的 500 条/1000 次增量基准测量不在本任务范围。

提交链见 git log（fd92a40..HEAD，Conventional Commits 中文分批）。
