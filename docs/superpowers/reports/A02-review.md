# A02 独立评审报告 — FitAiSender / FitAiPrompts

- 评审代理：全新独立评审（未参与开发，只读审查 + 复跑验证）
- 评审对象：`fit2/a02-sender`，`git diff 27e904e..5e1ed85`（5 提交，32 文件，+2062/-5）
- worktree：`.worktrees/a02`；权威依据：任务卡 A02、计划第八章 8.2/8.4、ADR-001~006、design-system.md
- 评审日期：2026-12-25

## 结论：ACCEPTED

- major（阻断合并）：0
- minor（可合并后修）：1
- 开发报告披露偏差 5 项 + 内联 SVG 决策：全部定性为可接受（见第四节）

## 一、第一轮：需求符合性（逐条对照任务卡与计划第 8 章）

| 验收项                           | 结论 | 证据（文件:行号）                                                                                                                                                                  |
| -------------------------------- | ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sender 受控 v-model              | 通过 | `sender.vue:7-23`（modelValue prop + update:modelValue emit，C05 input 同构）；单测 `sender.test.ts:79-86`                                                                         |
| trim 提交 / 空文本禁发           | 通过 | `sender.vue:44,117-121`（canSubmit + trim 载荷）；单测 :118-146；e2e `a02.spec.ts:7-23`（纯空白禁发）                                                                              |
| Enter 发送 / Shift+Enter 换行    | 通过 | `sender.vue:129-135`；单测 :118-132（defaultPrevented 断言）；e2e :25-37（真实换行 `\n` 断言）                                                                                     |
| IME 组合期保护                   | 通过 | `sender.vue:106-115,132`（组合期 ref + event.isComposing 双守卫，compositionend 一次性提交）；单测 :88-116；e2e :39-60                                                             |
| 发送/停止受控切换                | 通过 | `sender.vue:173-202`（loading 切停止按钮 emit stop / 空闲发送 emit submit）；单测 :155-169；e2e :105-129 全链路                                                                    |
| 尺寸 28/36/44                    | 通过 | `sender/style/index.css:8,130-141`、`prompts/style/index.css:7,79-92`（--fit-control-height-sm/md/lg）；e2e :62-71,145-146                                                         |
| 禁用                             | 通过 | `sender.vue:29,160,177,189`（原生 disabled + 发送/停止一并禁用）；单测 :200-208；e2e :67-70                                                                                        |
| 错误 aria                        | 通过 | `sender.vue:164-165,205`（aria-invalid/aria-describedby + role=alert）；单测 :185-198；e2e :73-87                                                                                  |
| autosize 高度自适应与清理        | 通过 | `sender.vue:66-104`（minRows/maxRows 截断 + overflow-y:auto + 同步落 DOM；watch/nextTick 随 scope 自动dispose，ta 空守卫）；单测 :238-255；e2e :89-103（真实高度增长 + 20 行滚动） |
| 停止/错误/取消可访问播报         | 通过 | `sender.vue:45-47,206`（role=status：生成中/已停止/重入清除）；单测 :171-183；e2e :115-124                                                                                         |
| 稳定 ID（禁实例 UID）/label 关联 | 通过 | `sender.vue:31-34,145-148,152`（模块级计数器 + 显式 id 优先 + label for）；单测 :64-77                                                                                             |
| Prompts 扁平/分组                | 通过 | `prompts.vue:26-28`（groups 优先，扁平统一单组）；分组类型在自身 `prompts/types.ts:7-14`；单测 :100-116；e2e :149-169                                                              |
| disabled 守卫 + AT 可感知        | 通过 | `prompts.vue:34-38,62`（点击守卫 + aria-disabled，C04 radio 先例）；单测 :79-87；e2e :139-142（force click 仍不触发）                                                              |
| 键盘可达（Tab/Enter/Space）      | 通过 | 原生 `button type="button"`（`prompts.vue:58-59`）；单测 :89-98；e2e :165-168（focus+Enter 真实触发）                                                                              |
| label/description 渲染           | 通过 | `prompts.vue:65-68`；单测 :58-70；e2e :144                                                                                                                                         |
| 明暗主题                         | 通过 | 两组件 CSS 全语义 tokens，由 data-fit-theme 驱动；a11y 明暗 8 例 + 画廊明暗 2 例 + visual 明暗 2 基准全过                                                                          |
| CSS 仅引用 tokens                | 通过 | `sender/style/index.css`、`prompts/style/index.css` 逐行核查：零硬编码色值，color-mix 全部基于 --fit- 变量                                                                         |
| 生命周期清理                     | 通过 | 组件无计时器/全局监听器；watch 随 scope 销毁；conversation 示例 `conversation.vue:15-20,43-49`（stop 清 timer + onUnmounted 清理，ADR-006 §4）                                     |
| meta/docs/示例契约               | 通过 | sender=form、prompts=nav，docs `ai/<dir>`（component.meta.ts）；每组件 2 示例 vapor、ID `ai/<dir>/<name>`；meta.examples 与文件名一致                                              |
| 文档页                           | 通过 | `apps/docs/ai/{sender,prompts}.md`：安装/DemoFrame/DemoPanel/Props/Events/Slots/Exposes/CSS Variables/无障碍/Vapor/源码链接齐全；不适用分类显式"无"；写明受控模式                  |
| 生成产物 / ui 隔离               | 通过 | package.json/full/index/style/generated diff 均为 build:ai 产物形态（仅新增 sender/prompts 条目）；`git diff -- v2/packages/ui` 为空                                               |

计划 8.4 其余条款（滚动跟随、Markdown 安全）属 A01/A03 范围，不适用本任务。

## 二、第二轮：工程质量

1. **Vapor 合规**：两组件与 4 示例、画廊分片均 `<script setup lang="ts" vapor>`；全 diff grep 无 getCurrentInstance / instance.proxy / $el / h() / VNode / slots.default() 解析 / globalProperties / this / Options API / vaporInteropPlugin（仅命中生成产物 full.ts 的 install 对象与 meta 配置对象，合法）。
2. **defineModel 陷阱 1**：不适用——组件采用 defineProps + emit('update:modelValue') 受控回流（与 `ui/src/input/input.vue:37-39` C05 先例同构），无"赋值后同步读回"路径；单测/e2e 验证回流展示同步。注：AGENTS.md 第三节"双向绑定 defineModel()"措辞与代码库既有先例不一致，属规范文档措辞问题，非本任务缺陷（见观察项）。
3. **计时器/监听器/清理**：组件本体零计时器零全局监听；autosize 的 watch + nextTick 回调在卸载后经 `textareaRef` 空守卫短路（`sender.vue:69-70`）；conversation 示例 timer 在 stop 与 onUnmounted 双清理，无泄漏。
4. **TS strict 与公开 API**：全 diff 无 any / @ts-ignore / @ts-expect-error；类型经 `import type` 引入；公开 Props/Emits/Exposes 均有中文 JSDoc（types.ts、defineExpose）；公开类型未引用内部包（FitAiSenderSize 本地定义，ADR-006 §2）。
5. **测试质量**：单测 26（sender 17 + prompts 9）断言真实（emitted 载荷、defaultPrevented、aria 属性、style.height 数值）；e2e 9 用例断言真实浏览器行为（IME 组合事件序列、真实换行、autosize 高度 poll、停止→再发送全链路）；全 diff 无 .skip/.only/.todo/fixme。
6. **越界检查**：32 个改动文件逐一比对任务卡 allowed_paths，全部在允许范围内（组件目录、生成产物、package.json exports、a02 画廊分片、a02 三类 spec 与自有基准、docs 两页、A02-report.md）。
7. **冻结文件零触碰**：`git diff 27e904e..5e1ed85 --name-only -- v2/pnpm-lock.yaml v2/pnpm-workspace.yaml v2/package.json v2/playwright.config.ts v2/internal v2/packages/ui v2/tests/fixtures/component-gallery/src/app.vue v2/packages/ai/src/types.ts` 输出为空。
8. **视觉判决**：`visual/components/a02.spec.ts:19-20,29-30` threshold:0 + 全局比例常量；基准仅新增自有 a02-light/dark.png，未触碰他人基准。

### 问题清单

**major：无。**

**minor-1｜Sender 的 `id` prop 为 setup 期一次性捕获，动态变更不生效**

- 证据：`v2/packages/ai/src/sender/sender.vue:32`（`const inputId = id ?? \`fit-ai-sender-${++senderSeed}\``，非 computed）；errorId/statusId 随之固定。
- 影响：消费者运行时改 `id` prop 时 textarea id / label for / aria-describedby 不更新。与 `ui/src/input/input.vue:58` C05 既有先例同构，属代码库既有模式的沿袭，实际场景罕见、低风险。
- 复现：mount 后 setProps({ id: 'new-id' })，断言 textarea.id 仍为旧值。
- 建议：可合并后与 ui/input 一并统一为 computed（需处理计数器只递增一次的语义），或由 Lead 判定维持先例现状。不阻断合并。

### 观察项（不计问题）

- AGENTS.md "双向绑定 defineModel()" 措辞与 C05 起沿用的 defineProps+emit 先例不一致，建议 Lead 统一措辞或先例（非 A02 引入）。
- Prompts hover/active 的 8%/14% primary color-mix（`prompts/style/index.css:57,61`）无逐字先例，但与 menu（6%/10%/14%）、tabs（10%）等既有 token 派生模式同族，零硬编码色值，判定符合"只引用 tokens"约束。
- Ctrl/Alt/Meta+Enter 亦触发发送（`sender.vue:131` 仅排除 shiftKey）；规范只定义 Enter/Shift+Enter，未禁止其他修饰组合，可接受。

## 三、独立复跑证据（本评审实际执行，非转抄日志）

环境：Git Bash，`LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8`；浏览器测试沙箱外执行；跑前 `netstat -ano | grep LISTENING` 确认 5361/5371 空闲；同 worktree 串行；显式 `FIT_TEST_PORT=5361 FIT_GALLERY_TEST_PORT=5371`。

| 命令（v2/ 内）                                                                                                                                                       | 结果                         |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------- |
| `pnpm vitest run packages/ai/src/sender packages/ai/src/prompts`                                                                                                     | 2 文件 26/26 passed（24.9s） |
| `pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --project=chromium-desktop-1440 --project=firefox-tablet-768 a02.spec` | 18/18 passed（1.3m）         |
| 接线后同命令 `--project=a11y-chromium a02.spec`                                                                                                                      | 11/11 passed（25.0s）        |
| 同命令 `--project=visual-chromium a02.spec`（未用 --update-snapshots）                                                                                               | 2/2 passed（19.0s，零漂移）  |

- a11y/visual 前经 `node .../fitui-5a-lead/wire.cjs ... a02` 临时接线画廊；跑完 `git checkout -- v2/tests/fixtures/component-gallery/src/app.vue` 还原，`git status --short` 干净，接线未提交；复跑后端口无 LISTENING 残留。
- Lead 基线日志 `v2/gate-logs/lead-a02-rerun.log` 关键数字核对一致：lint/format/typecheck 0 错、unit 894/894、build:ai 幂等 tracked 零 diff、package 48/48、treeshake 8/8、e2e 108 passed、a11y 11 passed、visual 2 passed。日志中 2 条 Vue warn 来自 C11 dropdown 错误路径用例（预期行为），与 A02 无关。
- 覆盖率未重复全量跑（可选项）；以 Lead 基线与任务单测全绿为准。

## 四、开发报告披露偏差逐条定性

| 偏差                                                    | 定性   | 理由                                                                                                                           |
| ------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------ |
| ConfigProvider 无 disabled 字段 → 显式 props 默认 false | 可接受 | 公共配置契约确无 disabled（单测 configContext 五字段佐证）；未擅自扩契约正确；size 正常继承（sender.vue:28-29，单测 :210-226） |
| 画廊相对路径引 fit-ai 源码                              | 可接受 | 画廊 package.json 冻结禁改；c05 图标先例（ADR-004 §2）；`sections/a02.vue:7-10` 仅引源码不引内部包；Lead 集成后可切包导入      |
| app.vue 临时接线未提交、交付前还原                      | 可接受 | ADR-005 §6 纪律；本评审 diff 核验 app.vue 零变化                                                                               |
| 视觉基准本机 chromium 生成，比例阈值 0.002 兜底         | 可接受 | threshold:0 + 全局 VISUAL_MAX_DIFF_PIXEL_RATIO 常量；本评审复跑零漂移                                                          |
| gate-logs 不入库                                        | 可接受 | 按约定日志供审计不提交；本评审已核对关键数字                                                                                   |
| 图标组件内联 SVG（自包含决策）                          | 可接受 | ADR-006 §3 ai 包自包含 + ADR-005 §6.5 C08 内联图标先例；两枚几何图形（箭头/方块）aria-hidden + currentColor，无图标库复用诉求  |

## 五、冻结/越界核查结论

- 冻结文件（锁文件/workspace/根 package.json/playwright.config.ts/internal/ui 包/画廊 app.vue/ai types.ts）：**零触碰**。
- allowed_paths 越界：**零发现**（32/32 文件在允许范围）。
- 生成产物手写痕迹：无（package.json 仅 exports 增项，full/index/style/generated 与生成器输出形态一致，Lead build:ai ×2 幂等零 diff 佐证）。

## 六、评审后处置建议

ACCEPTED，可进入 Lead 合并流程。minor-1 不阻断合并，建议与 ui/input 同模式问题一并由 Lead 定夺（统一 computed 或维持先例）。合并后按 ADR-006 §7 由 Lead 接线画廊 app.vue 并统一重生成、维护整页基准。
