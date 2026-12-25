# A02 交付报告 — FitAiSender / FitAiPrompts

- 分支：`fit2/a02-sender`（worktree `.worktrees/a02`，base 27e904e）
- 组件目录：`v2/packages/ai/src/{sender,prompts}/`
- 权威依据：任务卡 `docs/superpowers/tasks/A02.md`、计划第八章 8.2/8.4、ADR-001~006（§2/§4/§5 核心契约）、design-system.md + C01 样板、C04 IME 先例。

## 一、交付清单

每组件含 `types.ts` / `<name>.vue` / `index.ts` / `component.meta.ts` / `style/index.css` / `examples/` / `__tests__/`：

| 组件         | category | 示例                 | 单测数 | 说明                                                                                |
| ------------ | -------- | -------------------- | ------ | ----------------------------------------------------------------------------------- |
| FitAiSender  | form     | basic / conversation | 17     | 受控 v-model、Enter/Shift+Enter、IME 双守卫、发送/停止受控切换、autosize、错误 aria |
| FitAiPrompts | nav      | basic / groups       | 9      | 扁平/分组（groups 优先）、select 整项、disabled 守卫 + aria-disabled、键盘可达      |

配套交付：

- 画廊分片 `v2/tests/fixtures/component-gallery/src/sections/a02.vue`（单根 `gallery-a02`，尺寸 × 状态 × 明暗矩阵 + 交互区）。
- 浏览器测试：`tests/e2e/components/a02.spec.ts`（9 用例 × 3 浏览器 × 4 视口 = 108）、`tests/accessibility/components/a02.spec.ts`（4 示例 × 明暗 + 生成态 + 画廊明暗 = 11）、`tests/visual/components/a02.spec.ts`（画廊明暗基准 `a02-light.png` / `a02-dark.png`，threshold:0 + maxDiffPixelRatio:0.002）。
- 文档：`v2/apps/docs/ai/{sender,prompts}.md`（安装导入 / DemoFrame / DemoPanel / Props / Events / Slots / Exposes / CSS Variables / 无障碍 / Vapor 说明 / 源码链接；不适用分类显式"无"；写明受控模式——模型请求由业务负责）。
- 生成产物仅经 `pnpm build:ai` 再生成（2 个组件入口）；共享 `app.vue` 临时接线自检后已 `git checkout` 还原，未提交。

提交链（27e904e..HEAD）：

1. `211296f` test(ai): 新增 FitAiSender/FitAiPrompts 单元测试（TDD 先行，覆盖 IME/键盘/停止/分组）
2. `618c9e3` feat(ai): 实现 FitAiSender/FitAiPrompts 纯 Vapor 组件并经 build:ai 再生成产物
3. `6b2f190` docs(ai): 新增 Sender/Prompts 示例、画廊 A02 分片与组件文档页
4. `3e34d07` test(ai): 新增 A02 e2e/无障碍/视觉验收与明暗视觉基准
5. 本报告提交（见 git log）

## 二、关键实现决策

1. **纯 Vapor 自包含**：`<script setup lang="ts" vapor>`，无 `h()`/VNode/`getCurrentInstance()`/实例 UID；不依赖 ui 包组件（原生 textarea/button + tokens，ADR-006 §3）。稳定 id 由模块级计数器生成（`fit-ai-sender-N` / `fit-ai-prompts-N`），显式 `id` 优先。
2. **图标内联 SVG 决策**：发送/停止图标为组件内联 SVG（`aria-hidden` + `currentColor`），不引入 `@fit-internal/icons` 或 ui 包 FitIcon——ai 包须可独立安装（ADR-006 §3 自包含），两枚几何图形（箭头/方块）不构成图标库复用诉求。
3. **受控 loading**：组件不发起模型请求；`loading=true` 渲染停止按钮（emit `stop`），`false` 渲染发送按钮（emit `submit`，trim 后非空才触发）。`role="status"` 播报：生成中"正在生成回复"，点击停止后"已停止生成"，重新进入生成态清除。
4. **IME 双守卫**：组合态 ref（compositionstart/end）+ 事件 `isComposing` 双检查；组合期间 input 不更新 model、Enter 不发送；`compositionend` 一次性提交（C04 先例，单测 + e2e 均覆盖）。
5. **autosize**：`true`（默认 1–6 行）| `{ minRows, maxRows }` | `false`（固定 rows=2）；按行高 × 行数截断，超出 maxRows 固定高度 + `overflow-y: auto`；高度同步落 DOM 避免响应式 style 未变化时残留 `auto`。
6. **上下文回退**：`useConfig()`（hasInjectionContext 守卫）；生效值优先级 显式 props > ConfigProvider（仅 size）> 默认；需要回退的 boolean prop 显式 `default: undefined` 绕过 Boolean casting。
7. **Prompts 分组**：`groups` 类型定义在自身 `types.ts`，提供时优先于扁平 `items`；组标题 h3 经 id 与 `ul` 的 `aria-labelledby` 关联；disabled 项 `aria-disabled="true"` + 点击守卫（C04 radio 先例），原生 button 天然 Tab/Enter/Space 可达。
8. **样式全 tokens**：无硬编码色值，暗色由 `data-fit-theme` 驱动；控件高度 28/36/44（`--fit-control-height-sm/md/lg`，默认 md）；内部变量 `--_fit-ai-sender-*` / `--_fit-ai-prompts-*` 作用域内解析，不属公开 API。
9. **conversation 示例内联自包含**（ADR-006 §4）：仅 import 公开导出 `../index`，`setTimeout` 分段模拟回复，stop 清 timer 标记 cancelled，`onUnmounted` 清理。

## 三、门禁结果（日志见 v2/gate-logs/a02-*.log，不入库）

| 门禁           | 结果                                                                    |
| -------------- | ----------------------------------------------------------------------- |
| lint           | 0 warnings / 0 errors                                                   |
| format:check   | 732 文件全部符合（新文件先经 oxfmt 绝对路径格式化）                     |
| typecheck      | vue-tsc 0 errors                                                        |
| test:unit      | 60 文件 / 894 用例全过（含 sender 17 + prompts 9；maxWorkers=2，1060s） |
| e2e a02        | 9 用例 × 12 项目（3 浏览器 × 4 视口）= 108 passed（4.8m）               |
| a11y a02       | 11 passed（4 示例 × 明暗 + 生成态 + 画廊明暗，axe 零 serious/critical） |
| visual a02     | 2 passed（明暗基准首跑 `--update-snapshots=missing` 生成后复跑验证）    |
| build:ai       | 两遍构建后 `git status` 干净（幂等 OK）                                 |
| test:package   | 5 文件 / 48 用例全过                                                    |
| test:treeshake | 1 文件 / 8 用例全过（与 test:package 串行）                             |
| ui 隔离        | `git diff 27e904e..HEAD -- v2/packages/ui` 为空（零变化）               |
| 公共配置隔离   | internal / playwright.config.ts / pnpm-lock.yaml diff 为空              |

浏览器测试均在沙箱外、显式 `FIT_TEST_PORT=5361 FIT_GALLERY_TEST_PORT=5371`、跑前 netstat 确认端口空闲、同 worktree 串行。

## 四、两轮自检

**第一轮（任务卡逐项核对）**：交付项 1–7 逐条对照——Sender 契约（v-model/autosize/loading 停止切换/trim 空禁发/Enter/Shift+Enter/IME/disabled/placeholder/maxlength/稳定 ID/label 关联/停止错误取消播报）与 Prompts 契约（items 受控/select 整项/disabled aria/分组 types/键盘可达/label+description）全部落地并有测试证据；meta category form/nav、docs `ai/<dir>`、示例 ≥2/组件且文件名与 meta.examples 一致；allowed_paths 之外零改动（git diff 目录清单核验）；app.vue 还原后未入提交。

**第二轮（代码与门禁复查）**：重读画廊分片与示例源码复核（conversation timer 卸载清理、groups 优先逻辑、相对路径导入未触碰画廊 package.json）；核查 DemoPanel 控件经 demo-bridge 广播 props 真实生效；docs global-setup 构建产出 `ai/sender.html` / `ai/prompts.html`（死链容忍列表自动收窄）；spec 落盘后复跑 lint/format:check/typecheck 全绿；视觉基准复跑（非生成模式）通过确认无抖动。

## 五、偏差与遗留

1. **ConfigProvider 无 disabled 字段**：任务卡"尺寸/禁用消费 ConfigProvider"中，全局配置契约仅含 size；disabled 无上下文来源，实现为显式 props > 组件默认 false（size 正常继承）。未擅自扩展公共配置契约。
2. **画廊经相对路径导入 fit-ai 源码**：画廊 package.json 禁改（frozen lockfile），沿用 c05 图标先例相对路径直连 `packages/ai/src/{sender,prompts}`；Lead 集成时如发布依赖可切换为包导入。
3. **app.vue 未提交**：A02 分片接线仅用于自检，交付前已还原；画廊页正式接入由 Lead 完成（ADR-005 §6）。
4. **视觉基准为本机 chromium 生成**：跨平台渲染差异由全局比例阈值 0.002 兜底；如 Lead 集成后整页顺序变化不影响本分片 locator 截图。
5. **gate-logs 未入库**：门禁日志落 `v2/gate-logs/a02-*.log` 供审计，按约定不暂存不提交。
