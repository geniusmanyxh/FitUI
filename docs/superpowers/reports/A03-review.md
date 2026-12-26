# A03 独立评审报告 — FitAiBubbleList / FitAiChat

- 评审代理：全新独立评审（未参与开发，只读审查 + 复跑验证）
- 评审对象：`fit2/a03-chat`，`git diff fd92a40..a57788a`（6 提交，52 文件，+4626/-1）
- worktree：`.worktrees/a03`；权威依据：任务卡 A03、计划第八章 8.3/8.4 与 13.7、ADR-001~006、design-system.md、A01/A02 已合并实现
- 评审日期：2026-12-26

## 结论：ACCEPTED

- major（阻断合并）：0
- minor（可合并后修）：1
- 开发报告披露偏差（e2e 瞬态断言范式调整、gate-logs 入库）：全部定性为可接受（见第四节）

## 一、第一轮：需求符合性（逐条对照任务卡与计划 8.3/8.4）

| 验收项                                   | 结论 | 证据（文件:行号）                                                                                                                                         |
| ---------------------------------------- | ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| BubbleList items 受控                    | 通过 | `bubble-list.vue:6`（items prop，无内部消息状态）；单测 `bubble-list.test.ts` items 驱动渲染断言                                                          |
| 自动跟随到底                             | 通过 | `bubble-list.vue:13,42-57`（following 初始 true，watch flush:post 落底）；e2e `a03.spec.ts:10-22`（初始落底 ≤1px）、:24-38（新消息/流式增量跟随）         |
| 上滚暂停跟随                             | 通过 | `bubble-list.vue:33-38`（distance > 阈值暂停）；e2e :40-73（上滚 → paused → 新消息不拉底）                                                                |
| 「新消息」按钮回底恢复                   | 通过 | `bubble-list.vue:24-31,91-108`（hasNew + scrollToBottom 恢复跟随并 emit follow-change）；e2e :54-66（点击回底、按钮消失、恢复后继续跟随）                 |
| 阈值文档化（默认 24px）                  | 通过 | `bubble-list/types.ts:9-14`（followThreshold JSDoc 默认值与语义）；单测 24/25 边界断言                                                                    |
| 稳定 key（O-3）                          | 通过 | `bubble-list.vue:87`（`li :key="item.id"`）；单测 `bubble-list.test.ts:66` DOM 身份断言（见第三节 O-3）                                                   |
| role=log + aria-live + aria-label + 键盘 | 通过 | `bubble-list.vue:81-84`（role="log" aria-live="polite" :aria-label tabindex="0"）；e2e :12-15；a11y live region 语义用例                                  |
| 卸载清理滚动监听                         | 通过 | `bubble-list.vue:62-63`（onScopeDispose removeEventListener，passive 监听 :61）；单测清理 spy 断言                                                        |
| 轻量 watch（避免全量深遍历）             | 通过 | `bubble-list.vue:42-57`（watch 源仅 [length, 末条 id/content/status]，flush:post）；13.7 的 500 条/1000 次正式测量归 Q03，本任务无 O(n²) 深 watch         |
| Chat 三区组合                            | 通过 | `chat.vue:35-55`（messages/prompts/sender 三区，组合 A03 BubbleList + A02 Prompts/Sender）                                                                |
| 分区插槽替换 + default 整体替换          | 通过 | `chat.vue:33`（slots.default 整体替换）、:36-38/:41-43/:46-53（三区各自插槽）；单测插槽替换断言；prompts 区条件渲染 :40                                   |
| 高度受控容器内滚动                       | 通过 | `chat/style/index.css`（height:100% + messages 区 min-height:0 + overflow:hidden）；e2e :167-185（移动端容器内滚动、页面纵横溢出 ≤1px）                   |
| 不内嵌模型请求                           | 通过 | `chat.vue` 仅 props/emit 透传（update:modelValue/submit/stop/prompt-select），零网络请求；文档页写明受控模式                                              |
| meta/docs/示例契约                       | 通过 | bubble-list=data、chat=nav（component.meta.ts）；docs `ai/<dir>`；每组件 2 示例均 vapor（basic/follow、basic/full-chat）                                  |
| full-chat 内联自包含全链路               | 通过 | `chat/examples/full-chat.vue`（仅 vue + 包内相对 import，零 playground/内部包 import）；abort-aware delay :31-47、onUnmounted abort :102；四路径全覆盖    |
| 文档页                                   | 通过 | `apps/docs/ai/{bubble-list,chat}.md`：9.6 模板齐全，full-chat 接入 DemoFrame，受控模式与 Vapor 用法说明                                                   |
| 明暗主题 / CSS 仅 tokens                 | 通过 | 两组件 CSS 全 `--fit-` 变量零硬编码色值（grep 验证），变量均在 `v2/packages/theme/src` 有定义（semantic.css data-fit-theme 明暗两套）；visual 明暗 2 基准 |
| A01/A02 契约消费                         | 通过 | BubbleList 消费 `FitAiBubble :message`；Chat 消费 sender 的 update:modelValue/submit/stop 与 prompts 的 select[item]，与已合并实现签名一致                |
| 生成产物 / ui 隔离                       | 通过 | package.json exports/full/index/style/generated 均为 build:ai 产物形态（run1/run2 SHA diff 为空）；`git diff -- v2/packages/ui v2/internal` 为空          |

计划 8.4 其余条款（Markdown 安全）属 A01 范围，不适用本任务。

## 二、第二轮：工程质量

1. **Vapor 合规**：7 个新 SFC（2 组件 + 4 示例 + 画廊分片）首行均 `<script setup lang="ts" vapor>`；全 diff 无 h()/VNode/getCurrentInstance/$el/this/Options API。
2. **defineModel 陷阱 1**：不适用——chat.vue 用 props + emit('update:modelValue') 受控透传，与已合并 A02 sender.vue 同模式（sender 亦 props+emit），无"赋值后同步读回"路径。AGENTS 措辞与先例不一致问题已在 A02 评审列为观察项，非本任务缺陷。
3. **计时器/监听器/清理**：BubbleList scroll 监听经 onScopeDispose 移除（`bubble-list.vue:63`）；full-chat 全部延遲经 abort-aware delay（clearTimeout + 移除 abort 监听），onUnmounted abort（`full-chat.vue:102`）；单测四路径 + 卸载路径 getTimerCount()===0。
4. **测试质量**：单测断言真实（阈值 24/25 边界数值、监听清理 spy、插槽替换内容、disabled 守卫、DOM 节点 toBe 身份）；e2e 断言真实浏览器行为（scrollTop 几何、overflow 计算样式、状态变迁序列）；全 diff 无 .skip/.only/.todo。
5. **越界检查**：52 个改动文件逐一比对任务卡 allowed_paths，全部在允许范围内（组件目录、生成产物、package.json exports、a03 画廊分片、a03 三类 spec 与自有基准、docs 两页 + index.md O-4 修复、A03-report.md、gate-logs/a03-\*）。
6. **冻结文件零触碰**：`git diff fd92a40..a57788a --name-only -- v2/pnpm-lock.yaml v2/pnpm-workspace.yaml v2/package.json v2/playwright.config.ts v2/internal v2/packages/ui v2/tests/fixtures/component-gallery/src/app.vue v2/packages/ai/src/types.ts` 及 A01/A02 组件目录输出均为空；画廊 app.vue 零变化（临时接线已还原未提交）。
7. **视觉判决**：`visual/components/a03.spec.ts` threshold:0 + 全局比例阈值常量；`gallery-a03` 单根 locator；基准仅新增自有 a03-light/dark.png（`__snapshots__/visual-chromium/`，与 a01/a02 先例同目录），未触碰他人基准。
8. **gate-logs 隔离**：18 个文件全为 `a03-*` 前缀，未触碰他人日志。

### 问题清单

**major：无。**

**minor-1｜gate-logs 两个 `.sha` 文件超出 AGENTS §7 「\*.log」字面范围**

- 证据：`v2/gate-logs/a03-build-ai-run1.sha`、`v2/gate-logs/a03-build-ai-run2.sha`——AGENTS §7 允许入库的门禁证据措辞为 `*.log`，两文件为哈希清单（.sha 扩展名）。
- 影响：内容属 build:ai 幂等性证据（两遍产物 SHA-256 清单，diff 为空），精神合规、有审计价值；仅文件命名超出条款字面范围，不影响任何门禁判决。
- 建议：由 Lead 将 §7 措辞明确为"门禁证据文件"，或后续任务将哈希清单改为 `.log` 扩展名。不阻断合并。

### 观察项（不计问题）

- chat.vue 的 props+emit 受控模式与 A02/C05 先例一致，规避陷阱 1；AGENTS "defineModel" 措辞问题维持 A02 评审观察项，由 Lead 统一。
- 13.7 的 500 条消息/1000 次增量正式性能测量归 Q03；本任务 watch 源设计（`bubble-list.vue:42-57`）已从结构上规避全量深遍历。

## 三、遗留修复核验（O-3 / O-4）

**O-3（A01 评审 minor-1：流式列表 `:key="index"`）**

- 修复落点正确：列表渲染方 BubbleList，`bubble-list.vue:87` `li :key="item.id"`。
- TDD 证据：`bubble-list/__tests__/bubble-list.test.ts:66`「O-3：以消息 id 为稳定 key」——流式增量（末条 content 两次变化）、追加、前插三种操作后既有 `li` DOM 节点 `toBe` 引用相等（:78-79/:86-87/:94-95），证明不整列表重建。
- A01 `markdown.vue` 未触碰（任务卡明确不在范围），diff 核验通过。

**O-4（D04 评审 minor-1：教学示例裸 setTimeout 未清理）**

- `v2/apps/docs/ai/index.md` diff 仅 +20/-1，限教学示例本身：新增 abort-aware `delay(ms, signal)`，`mockReply` 改 `await delay(80, signal)`，无其他改动。
- 范式证据：`chat/__tests__/full-chat.test.ts:124`「O-4 范式：卸载时 abort」——streaming 中 getTimerCount()>0，unmount 后 ===0（:132）；完成/停止/pending 取消/错误四路径亦各自断言计时器归零（:63/:81/:95/:114）。
- 同范式落地 `chat/examples/full-chat.vue`（内联模拟流全部经 abort-aware delay）。

## 四、开发报告披露偏差逐条定性

| 偏差                                                | 定性   | 理由                                                                                                                                                                                                              |
| --------------------------------------------------- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| e2e 完成链路改页内 MutationObserver 状态序列断言    | 可接受 | `a03.spec.ts:87-115`：streaming 瞬态 ~370ms，toHaveText 默认退避轮询（500ms）确定性跳过；改断言完整有序序列 `['completed','pending','streaming','completed']` 比单点快照**更严格**，非放松；theme.spec 历史同范式 |
| 停止用例改 `expect.poll(..., { intervals: [50] })`  | 可接受 | `a03.spec.ts:124-126`：50ms 密集轮询捕捉瞬态，随后断言 cancelled + 内容保留 + 不含全文，覆盖面不缩水                                                                                                              |
| gate-logs 按派发约定 `git add -f` 入库              | 可接受 | AGENTS §7 例外条款合规（本任务派发明确日志入库）；18 文件全 a03-\* 前缀；唯 .sha 扩展名列 minor-1                                                                                                                 |
| 画廊相对路径引 fit-ai 源码 / app.vue 临时接线未提交 | 可接受 | A02 同款先例（ADR-004 §2、ADR-005 §6）；本评审 diff 核验 app.vue 零变化                                                                                                                                           |
| 视觉基准本机 chromium 生成                          | 可接受 | threshold:0 + 全局比例阈值兜底；本评审裸跑复验零漂移                                                                                                                                                              |

## 五、独立复跑证据（本评审实际执行，非转抄日志）

环境：Git Bash，浏览器测试沙箱外执行；跑前 `netstat -ano | grep LISTENING` 确认 5363/5373 空闲；同 worktree 串行；显式 `FIT_TEST_PORT=5363 FIT_GALLERY_TEST_PORT=5373`；定向过滤用正则 `'a03\.spec\.ts'`（裸 `a03` 会误匹配 worktree 路径）。

| 命令（v2/ 内）                                                                                                                                                                   | 结果                          |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- |
| `pnpm exec vitest run packages/ai/src/bubble-list packages/ai/src/chat --project unit`                                                                                           | 3 文件 23/23 passed（57.74s） |
| `pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts '--project=chromium-*' '--project=firefox-*' '--project=webkit-*' 'a03\.spec\.ts'` | 120/120 passed（6.1m）exit 0  |
| 接线后同命令 `--project=a11y-chromium 'a03\.spec\.ts'`                                                                                                                           | 11/11 passed（33.4s）exit 0   |
| 同命令 `--project=visual-chromium 'a03\.spec\.ts'`（裸跑，未用 --update-snapshots）                                                                                              | 2/2 passed（21.4s）exit 0     |

- a11y/visual 前经 `node .../fitui-5a-lead/wire.cjs ... a03` 临时接线画廊；跑完 `git checkout -- v2/tests/fixtures/component-gallery/src/app.vue` 还原，`git status --short` 干净，接线未提交；复跑后端口无 LISTENING 残留。
- Lead 基线日志 `v2/gate-logs/lead-a03-rerun.log` 关键数字核对一致：lint/format/typecheck 0 错、unit 969/969、package 48/48、treeshake 8/8 全绿；build:ai run1/run2 SHA 清单 diff 为空（幂等）。
- 单测 23 = bubble-list 9 + chat 8 + full-chat 6，与交付报告一致；e2e 120 = 10 用例 × 12 项目（3 浏览器 × 4 视口）；a11y 11 = 4 演示 × 明暗 + live region 语义 + 画廊明暗。

## 六、冻结/越界核查结论

- 冻结文件（锁文件/workspace/根 package.json/playwright.config.ts/internal/ui 包/画廊 app.vue/ai types.ts/A01 A02 组件目录）：**零触碰**。
- allowed_paths 越界：**零发现**（52/52 文件在允许范围）。
- 生成产物手写痕迹：无（build:ai ×2 SHA 清单零 diff 佐证；package.json 仅 exports 增项）。
- 他人 gate-logs / 他人视觉基准：零触碰。

## 七、评审后处置建议

ACCEPTED，可进入 Lead 合并流程。minor-1（.sha 扩展名超出 §7 字面）不阻断合并，建议 Lead 统一 §7 措辞或后续证据文件命名。合并后按 ADR-006 §7 由 Lead 接线画廊 app.vue 并统一重生成、维护整页基准；13.7 性能正式测量按计划归 Q03。
