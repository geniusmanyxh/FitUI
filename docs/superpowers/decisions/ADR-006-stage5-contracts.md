# ADR-006 — 阶段 5 启动契约（AI 组件体系 / AI 文档区 / 主题编辑器）

- 状态：Accepted（Lead，阶段 4 验收后、5A 派发前生效；任务卡已随本 ADR 预置）
- 前置：ADR-001（工具链）、ADR-002（meta/主题契约）、ADR-003（DemoFrame 协议）、
  ADR-004（设计参考/画廊分片/生成产物/端口/协同）、ADR-005（浮层/队列纪律沿用）
- 适用：A01/A02/D04（5A）、A03/D05/Q02（5B）

## 1. 任务与端口分配

| 任务 | 组件/范围                       | 批次 | dev  | test | gallery_test | 备注              |
| ---- | ------------------------------- | ---- | ---- | ---- | ------------ | ----------------- |
| A01  | FitAiMarkdown / FitAiBubble     | 5A   | 5119 | 5360 | 5370         |                   |
| A02  | FitAiSender / FitAiPrompts      | 5A   | 5120 | 5361 | 5371         |                   |
| D04  | AI 文档区 / 搜索 / 聊天示例框架 | 5A   | 5121 | 5362 | 5372         | docs preview 5358 |
| A03  | FitAiBubbleList / FitAiChat     | 5B   | 5122 | 5363 | 5373         |                   |
| D05  | 在线主题编辑器                  | 5B   | 5123 | 5364 | 5374         | docs preview 5359 |
| Q02  | AI 交互/流式/Markdown 测试      | 5B   | 5124 | 5365 | 5375         |                   |

- base = 阶段 4 验收后的 integration tip（实际 SHA 见 Lead 派发消息）。
- 端口 env 显式注入（ADR-004 §4 全部纪律沿用：沙箱外、同 worktree 串行、先查 LISTENING）。
- 5A 并行 ≤3 开发代理；A03 依赖 A01/A02 合并，Q02 依赖 A01-A03 合并，不得提前派发。

## 2. AI 共享数据模型（Lead 预置，5A 派发前完成）

计划 8.2 的 `FitAiRole / FitAiMessageStatus / FitAiMessage / FitAiPrompt` 为跨组件
公共类型，A01/A02 并行开发不得互相依赖文件。Lead 预置：

1. `v2/packages/ai/src/types.ts`：计划 8.2 逐字落地（唯一权威定义）。
2. 生成器扩展（Lead 公共改动）：kind='ai' 时根入口追加 `export type * from './types'`
   （ui kind 不变）；重生成幂等纳入 build:ai。
3. 每个 AI 组件目录仍必须有 `types.ts`（生成器对每个组件固定输出
   `export type * from './<dir>/types'`）；组件内共享类型经相对路径 `../types` 消费，
   组件自身 Props/Emits 类型放各自 types.ts。**公开类型禁引用内部包**。

## 3. 依赖预批准（版本已由 Lead npm view 实测锁定，2026-12-25）

| 依赖        | 版本   | 用途与边界                                                                                                                                   |
| ----------- | ------ | -------------------------------------------------------------------------------------------------------------------------------------------- |
| markdown-it | 15.2.1 | FitAiMarkdown 解析。`html:false`（禁原始 HTML）、linkify 关闭；链接协议白名单 http/https/mailto/tel，其余渲染为纯文本；外链 `rel="noopener noreferrer"` |
| shiki       | 4.8.2  | 代码高亮，**dynamic import 按需异步加载**（出现代码块才加载），禁进首屏与默认依赖图                                                          |

- **修正（Lead 预置时定案）**：原预批准表中的 `@types/markdown-it` 取消——
  markdown-it 15 自带类型（`dist/markdown-it.d.mts`），DefinitelyTyped 的
  @types/markdown-it 14.2.0 是 v14 类型，安装会与 v15 运行时错配。
- 两者入根 catalog 统一引用，只允许进 `packages/ai` 的 dependencies；**ui 包禁引入**。
- Lead 5A 启动时统一安装并配置构建 externals（markdown-it/shiki 运行时外部化，
  shiki 保持 dynamic import 分包），同时为 ai 包补 `@fit-internal/composables`
  devDependency（对齐 ui 消费模式，ADR-002）；**子代理禁改 package.json/锁文件**。
- AI 组件不依赖 ui 包组件（自包含原生元素 + tokens，保持 ai 依赖图独立）；
  确需复用须报告 Lead 决策。
- 计划 13.8 矩阵「仅使用 Core 无 AI/Markdown/Shiki」由既有 treeshake 断言保障，
  Q02/Q03 扩展验证。其他任何新依赖须 Lead 批准（ADR-005 §8 沿用）。

## 4. 流式与本地模拟纪律（冻结）

- 组件**受控**：消息内容/状态由 props 驱动（`FitAiMessage.content/status`），
  支持逐段增量更新；组件内禁网络请求、禁模型 SDK、禁计时器副作用泄漏
  （卸载清理，C04 先例）。
- **组件示例（packages/ai/src/\*/examples/）必须内联自包含本地模拟**
  （timer/async generator 逐段产出），保证示例源码可复制运行；
  禁 import playground 内部文件或内部包。
- D04 交付 `apps/playground/src/ai-mock.ts`（纯 TS、无 vue、无网络）：
  `createMockStream({ chunks, interval })` async generator + 取消/错误模拟，
  附单测；供 Q02 确定性断言与 playground 内部消费，**不进组件示例源码**。
- 交互契约（计划 8.4，e2e 必测）：Enter 发送 / Shift+Enter 换行 /
  中文输入法组合期间禁误发送（compositionstart/end + isComposing）；
  发送中/停止/错误/取消状态；用户向上滚动暂停自动跟随、回到底部恢复。
- 组合聊天演示 `ai/chat/full-chat`（A03 交付，chat/examples/full-chat.vue）：
  内联模拟流式，覆盖发送→流式→停止/错误/取消全链路。

## 5. 主题继承与隔离

- AI 组件消费 `@fit-internal/theme` tokens 与 `@fit-internal/composables`
  useConfig/teleportProps（ADR-005 §2 纪律沿用）；样式 `.fit-ai-` 或 `.fit-` 前缀
  - `--fit-` 变量 + 明暗两套语义（design-system.md + C01 设计参考冻结，不得自创）。
- ai 包样式源 theme.css（ADR-002）；docs 侧边栏由生成 ai docs-nav.json 驱动，
  禁手写；AI 组件禁入基础分类/总览/侧边栏（D01 验收项，D04/Q02 回归）。
- meta category 映射（复用既有五类）：chat=nav、bubble=data、bubble-list=data、
  sender=form、markdown=data、prompts=nav；docs 路径 `ai/<dir>`。
- 画廊分片 sections/a01|a02|a03.vue（A 任务交付，Lead 接线 app.vue）；
  视觉基准各任务自建明暗两张（C02 先例：threshold:0、先删再 --update-snapshots
  仅限重生成自己的过期基准）。

## 6. D05 主题编辑器架构（冻结）

- 编辑器 UI 落在 **apps/docs**（VitePress vue3.5 例外边界，ADR-001），
  页面 `theme/editor.md`（D01 占位已存在）；**预览经 DemoFrame iframe**
  指向 playground 既有演示（button/input/card/dialog/table 五组件），
  主题联动走冻结协议 `demo:update-theme`（ADR-003 / shared/demo-protocol.ts），
  禁新造协议事件、禁改 playground 路由与协议源码。
- 能力（计划 9.7）：品牌色 / Light-Dark / 控件尺寸（28/36/44）/ 圆角调整、
  五组件实时预览、重置、复制 CSS Variables、导出主题 CSS 文件。
- 禁任意 Vue 源码在线编译沙盒。若协议载荷不足以表达某调整项，报告 Lead 决策，
  不得私改协议。
- **补记（Lead 追认，5B 评审后）**：`demo:update-theme` 载荷仅 `{theme}`，不足
  携带 CSS 变量集。D05 经既有 `demo:update-props` 的 `style` attrs 下发变量集
  （`props: Record<string, unknown>` 属冻结协议合法载荷，未新造事件、未改协议
  源码，评审独立核实五演示单根 + 全库零 `inheritAttrs:false` + e2e 跨 frame
  计算样式实证）——**追认接受**。前提为 Vue attrs fallthrough 的隐式单根约定，
  属长期风险；未来可考虑协议扩展（update-theme 增加变量载荷），本期不做。
  尺寸仅映射 `--fit-control-height-md`（默认 md 与显式 md 随调整变化，显式
  sm/lg 不受影响）、Teleport 浮层仅经 primaryColor 继承品牌四变量——均为冻结
  协议/既有组件行为下的最小实现，页面已披露，追认接受。

## 7. 协同纪律沿用

- ADR-004 §3 生成产物纪律（build:ui/build:ai 幂等、冲突 Lead 重生成）、
  §4 端口、§5 协同教训（前台派发、磁盘核验、禁并发浏览器测试）全部沿用。
- allowed_paths 之外零改动；公共配置/锁文件/app.vue 接线/生成器归 Lead。
- Q01 的 playwright globalSetup 优化（若已合并）沿用；**禁改 playwright.config.ts**
  （Q01 例外已关闭）。
