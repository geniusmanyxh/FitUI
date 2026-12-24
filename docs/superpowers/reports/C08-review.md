# C08 独立评审报告 — 反馈组件（FitAlert / FitMessage / FitNotification）

## 评审信息

| 项目     | 值                                                             |
| -------- | -------------------------------------------------------------- |
| 任务卡   | `docs/superpowers/tasks/C08.md`                                |
| 交付报告 | `docs/superpowers/reports/C08-report.md`                       |
| 分支     | `fit2/c08-feedback`（worktree `.worktrees/c08`）               |
| 基线     | `09cfc86`                                                      |
| 评审 tip | `91e18d3`（7 提交，52 文件，+3355 行）                         |
| 评审方式 | 两轮静态评审 + 独立复跑验证（单测/lint/typecheck/构建/浏览器） |
| 结论     | **ACCEPTED**（0 major / 2 minor，另含观察项与记录项）          |

## 第一轮评审：契约符合性与交付完整性

### 修改范围核查

52 个变更文件逐一对照任务卡 allowed_paths：源码三目录、三类浏览器规格、画廊分片、
文档三页、生成器/构建同步产物（`package.json`、`index/full/style.ts`、`generated/*`）均在清单内。
唯一字面越界：2 张视觉基准 PNG 位于 `v2/tests/visual/__snapshots__/visual-chromium/c08-{light,dark}.png`，
不在 allowed_paths 字面清单中。判决：**可接受（记录项）**——交付项 8 明确要求明暗视觉基准入库，
冻结的 `snapshotPathTemplate`（`internal/testing/src/playwright/config.ts` L53）决定基准只能落在该目录，
且 c02/c03/c04 已有同路径先例。建议 Lead 在后续任务卡中把快照目录补入 allowed_paths 以消除歧义。

### API 契约（ADR-005 第 3 节）逐项核对

- **队列**：`message/queue.ts`、`notification/queue.ts` 均为模块级 `reactive` 纯数据队列，
  无 DOM 依赖；入队默认值、字符串简写归一化、id 单调递增均符合冻结契约。
- **useMessage/useNotification**：六方法齐全（message/success/warning/info/danger/closeAll），
  `message(options)` 返回 `{ close() }` 句柄；句柄 close 幂等、onClose 恰好一次（单测覆盖）。
- **默认值**：message duration=3000；duration=0 不自动关闭且 showClose 默认 true（可显式覆盖）；
  notification duration=4500、showClose=true、position=top-right。逐项与契约一致。
- **grouping**：message 合并键 type+content；notification 追加 title+position。计数递增不新增条目，
  且合并会重启计时器（宿主 watch 覆盖计数变化）。
- **四象限**：notification 四角容器独立堆叠，底部象限 column-reverse，互不干扰（e2e 覆盖）。
- **onClick 互斥**：notification 条目 onClick 经 attrs 透传，关闭按钮 `@click.stop`，
  点击关闭不触发 onClick（e2e 断言计数不变）。
- **禁项**：三组件目录 grep `createApp`/`h(`/`getCurrentInstance`/`innerHTML`/`vaporInteropPlugin`
  等零命中；无 DOM class 判重；grouping 走队列数据合并。1.x 反例（useMessage.ts L141-150/L167-194）未复现。

### 迁移覆盖（19 条）

对照主工作区 1.x 源码（FAlert 5 / FMessage 8 / FNotification 6）逐条核实交付报告对照表：
新测试名与断言真实对应旧用例语义；破坏性替代（zIndex→nextZIndex、'notime'→duration 0、
position 类等）均有替代测试而非静默丢弃。队列另有纯单测 message 9 条 + notification 7 条
（入队默认值/简写、合并键、句柄幂等、未知 id 无副作用、closeAll 逐条 onClose、id 递增）。

### 文档 / 示例 / 画廊 / 提交形态

- 文档三页齐全，含安装导入、DemoFrame、Props/Events/Slots/Exposes、CSS Variables、无障碍与 Vapor 说明；
  message/notification 首节即「宿主显式挂载（必读）」+ 破坏性变更表（10 行）+ 代码示例，标注充分。
- 示例每组件 2 个、均 vapor，宿主显式置于 FitConfigProvider 子树内（主题继承正确姿势）。
- 画廊 `sections/c08.vue` 静态摆拍（Alert 10 / Message 12 / Notification 8），`app.vue` 未入 diff（禁改遵守）。
- 7 提交均 Conventional Commits 中文；测试与 feat 同提交（TDD 形态）。红灯历史态仅交付方自报，
  评审无法从提交历史复核红灯快照，此点如实记录、不立案。

## 第二轮评审：实现质量与健壮性

- **纯 Vapor**：宿主为 SFC + Teleport body + `teleportProps`（data-fit-theme + style）+ `nextZIndex()`
  每宿主分配一次；测试夹具 `mountVapor` 为纯 `createVaporApp`。无互操作插件残留。
- **样式**：`.fit-` BEM + `--_fit-` 内部变量；无 z-index 硬编码；颜色全走语义 tokens/color-mix，明暗两套自动生效。
- **a11y**：message 单条 `role="alert"`；notification 四角容器恒渲染 `aria-live="polite"`（persistent live region）；
  关闭钮 aria-label + focus-visible 环；状态图标 aria-hidden；`prefers-reduced-motion` 禁动画。
- **计时器治理**：宿主 `watch(deep+sync+immediate)` 管理计时器，grouping 计数变化重启计时，
  `onScopeDispose` 全量清理；卸载测试断言计时器清理且模块队列保留（队列与宿主生命周期解耦，符合契约）。
- **类型与风格**：strict 通过、`import type` 规范、中文 JSDoc、无 any。

## 问题清单

### Major（0 条）

无。

### Minor（2 条）

1. **notification onClick 键盘不可达**：onClick 经 attrs 落在不可聚焦的条目 `div` 上，
   键盘用户无法触发条目点击（关闭按钮可键盘操作，核心信息可达）。任务卡与 ADR-005 未要求条目可聚焦，
   不构成契约违反；建议后续增强（如可选 `tabindex` + Enter 触发，或引导用户用插槽内按钮承载动作）。
2. **a11y 动态入队用例存在动画竞态（评审复跑实测 2 例 flaky）**：
   `tests/accessibility/components/c08.spec.ts` L23/L30 两用例在点击入队、`toBeVisible()` 通过后立即跑 axe，
   而条目有 240ms 入场动画（`fit-message-in`/`fit-notification-in`，opacity 0→1，
   `--fit-duration-overlay: 240ms`）；axe 在动画中途采样得到混合色对比度
   （亮色 4.29：#737a7a/#fcfdfd；暗色 4.27：#7a8787/#1d2326，均 <4.5）报 color-contrast(serious)，
   重试即过（终态对比度达标，画廊静态摆拍同内容明暗 axe 均过）。**非组件对比度缺陷，属交付测试自身的
   稳健性问题**（规格文件在 C08 allowed_paths 内）。建议修复：该 spec 加
   `test.use({ reducedMotion: 'reduce' })`（组件已尊重该偏好，动画直接禁用），或入队后等待
   `getAnimations()` 完成再跑 axe。交付报告「零 flaky」表述仅针对 e2e，不构成虚报，但 a11y 竞态应修。

### 观察项（不立案）

- message 宿主无 persistent live region，依赖 `role="alert"` 逐条插入播报——业界通行做法（Element Plus 同款），
  且 axe 零严重违规；与 notification 的 aria-live 方案差异合理（消息短驻、通知长驻）。
- 队列无上限、无悬停暂停：冻结契约未定义该行为，任务卡亦未要求（派发文案中的泛称不构成契约），符合契约现状。
- `full.ts` 将 `useMessage/useNotification` 经 `app.component` 注册：生成器全局注册模式的既有行为
  （沿 registerIcons 先例），函数注册为组件无意义但无害；非 C08 引入，提示 Lead 在生成器层面统一处理。

## 偏差判决（交付报告「偏差与说明」逐项）

1. **视觉阈值 0.2% vs 任务卡「threshold:0」**：**可接受**。冻结 helper 常量
   `VISUAL_MAX_DIFF_PIXEL_RATIO=0.002`（`internal/testing/src/playwright/visual.ts` L5）为 Lead 专属禁改
   （ADR-003 第 7 节），c04 先例与计划 13.5 均允许 0.2%；c08 spec 正确引用常量并按 gallery-c08
   分片 locator 截图 + `stabilizeForVisual` 稳定化。建议任务卡把「threshold:0」表述改为引用冻结常量。
2. **12 枚内联图标**：**合理（记录项）**。三组件 icons.ts 数据与
   `v2/packages/icons/src/icons/{check,warning,danger,info}.ts` 逐字一致（已逐一比对）；
   锁文件冻结禁新增依赖 + tsconfig.build rootDir 禁跨包导入（C03 先例 TS6059），
   ADR-004§6 留 R01、ADR-005§6.5 允许内联+清单，交付报告已列清单。待 Lead 协调公开消费路径后收敛。
3. **宿主显式挂载破坏性变更**：**可接受**。文档首屏必读 + 破坏性表 + 示例写法齐备，标注充分（见第一轮）。

## 独立复跑验证（评审方在 worktree 内实测）

环境：Windows / Node 24 / pnpm；浏览器测试沙箱外，显式
`FIT_PLAYGROUND_PORT=5112 FIT_TEST_PORT=5332 FIT_GALLERY_TEST_PORT=5342`，
跑前 netstat 确认三端口无 LISTENING，同 worktree 串行。
画廊 `app.vue` 由评审方临时接线 C08 分片（与交付方自检同法），跑完 `git checkout` 还原。

### 静态验证

| 项目     | 命令             | 结果                                                            |
| -------- | ---------------- | --------------------------------------------------------------- |
| 全量单测 | `pnpm test:unit` | **37 文件 / 426 用例全过**（EXIT=0，446.17s）                   |
| Lint     | `pnpm lint`      | 0 warnings 0 errors（357 文件）                                 |
| 类型检查 | `pnpm typecheck` | 0 错（EXIT=0）                                                  |
| 构建幂等 | `pnpm build:ui`  | 19 组件构建完成；构建后 `git status` 干净（生成产物与提交一致） |

### 浏览器验证（真实 Chromium）

| 类别   | 范围                                                         | 结果                                                                |
| ------ | ------------------------------------------------------------ | ------------------------------------------------------------------- |
| e2e    | `tests/e2e/components/c08.spec.ts` @ chromium-desktop-1440   | **10/10 通过**（26.0s，零重试零 flaky）                             |
| a11y   | `tests/accessibility/components/c08.spec.ts` @ a11y-chromium | **16/16 通过**（40.1s；14 首跑即过 + 2 flaky 重试通过，见 Minor-2） |
| visual | 全项目 @ visual-chromium（13 例）                            | **9 过 / 4 败**（1.4m；4 败均为预期基线过期，见下）                 |

visual 明细与判决：

- **c08 分片基准 2/2 通过**（亮/暗），c02/c03/c04 分片各 2/2 通过——交付的
  `c08-{light,dark}.png` 基准与当前代码渲染一致，且未扰动他任务分片。
- 4 例失败恰为两组**整页基线过期**，非缺陷、不立案：
  ① `gallery.spec.ts` 画廊整页亮/暗——评审临时接线 C08 分片后页面增高（基准 1440×5925 → 实际 1440×7155）；
  ② `theme-baseline.spec.ts` playground 整页亮/暗——C08 新增 6 个示例使首页演示清单增长（1440×1573 → 1440×1765）。
  两组整页基准应由 Lead 在集成接线后统一再生成（评审禁改基准，未动）。
- 「明暗基准确为不同渲染结果」通过：差异像素数 2265120（>0），明暗主题真实生效。

## 结论

**ACCEPTED**。契约符合性、迁移覆盖、文档与实现质量均达标；独立复跑核心结果与交付报告自报一致
（单测 426/426、e2e 定向 10/10、a11y 16/16、c08 视觉分片 2/2）。
0 major、2 minor：① notification onClick 键盘不可达（契约未要求，建议后续增强）；
② a11y 动态入队用例动画竞态致 2 例 flaky（建议 spec 加 `reducedMotion: 'reduce'` 或等动画结束，
属测试稳健性修复，不阻塞验收）。
记录项与建议：快照目录补入任务卡 allowed_paths、视觉阈值表述改为引用冻结常量、
内联图标待 R01 收敛、full.ts 函数注册模式提请 Lead 统一处理、
整页视觉基线（gallery/playground 明暗共 4 张）待 Lead 集成后统一再生成。
