# A06 评审报告 — 新增 FitAiThinking / FitAiToolCall（Beta.3）

- 评审人：Lead（Captain FitUI）
- 评审日期：2026-12-30
- 被评审分支：`fit2/a06-ai-thinking-toolcall`（tip `74f5d89`，代码 SHA `9c2125c`，基准 `df2432a`）
- 合并提交：`8b601c8`（`--no-ff` 合并入 `fit2/beta3-integration`）
- 结论：**ACCEPTED**

## 一、需求符合性评审

| 任务卡 A06 / ADR-012 §4 A06 要求 | 判定 | 证据 |
| --- | --- | --- |
| FitAiThinking：`title`/`content`/`steps`/`status`/`open`/`duration`；`update:open`/`toggle`；`title`/`default`/`status` 插槽；公开进度摘要（不请求模型、不暴露隐藏推理）；可折叠 `aria-expanded`/`aria-controls`/`hidden`；running 动效 + reduced-motion；`aria-live` 状态；无 content/steps 最小渲染；清理 | ✅ | `packages/ai/src/thinking/{thinking.vue,types.ts,component.meta.ts,index.ts,style/index.css,examples/{basic,steps,collapsible,slots}.vue,__tests__/thinking.test.ts}`（10 项单测）；`status` 默认 `'done'`、`open` 未提供时 `running` 展开；受控/非受控语义有单测；无计时器/网络请求 |
| FitAiToolCall：`name`/`title`/`status`/`arguments`/`result`/`error`/`open`；`update:open`/`toggle`/`retry`（无载荷）；`icon`/`arguments`/`result`/`actions` 插槽；四状态可访问文本（不只靠颜色）；参数/结果纯文本渲染（无 `v-html`/HTML 注入）；长内容滚动；`aria-expanded`；错误重试 | ✅ | `tool-call/{tool-call.vue,types.ts,...}`（10 项单测）；插槽作用域用 `toolName` 规避 Vapor `<slot name :name>` 冲突（自检发现并修复）；`<pre tabindex="0">` 纯文本 + `max-height: 240px` 滚动；`grep` 无 `v-html`/`innerHTML`/`getCurrentInstance`/`defineModel`；e2e 覆盖四状态、错误重试、折叠、纯文本注入防护 |
| 新组件模板/规范：Vapor SFC、`.fit-ai-*` BEM、仅语义令牌、中文 JSDoc、i18n zh-CN/en-US、明暗、窄容器 | ✅ | 两目录完整模板；locale `messages.ts` 新增 `thinking`/`toolCall` 分组并入 `FitAiLocaleMessages`；`packages/ai/src/{index.ts,full.ts,style.ts,generated/*}` 与 `packages/ai/package.json` 由生成器与 `build:ai` 同步（AI 入口 12 → 14） |
| 既有 AI 组件 API 兼容（只允许向后兼容可选新增并报告） | ✅ | 既有组件源码零改动；新增可选 API 摘要见报告 §三（`toggle`/`update:open` 载荷 `(open: boolean)`、`retry` 无载荷、默认展开策略、最小渲染、`toolName` 插槽作用域）；既有公开 API 变更 0 项 |
| 文档两页、示例、画廊分片、e2e/视觉/a11y、计数断言同步（不削弱断言） | ✅ | `apps/docs/ai/{thinking,tool-call}.md`；`check:api` 41/0/0、`check:coverage` 35/35；`tests/fixtures/component-gallery/src/sections/a06.vue`；`tests/e2e/components/a06.spec.ts`（10 用例）、`tests/accessibility/components/a06.spec.ts`（19）、`tests/visual/components/a06.spec.ts` + `a06-{light,dark}.png`；7 个计数测试文件同步（AI 12→14、组件组 53→55、公开示例 164→172、AI full 13→15、`app.component` 13→15），diff 已复核为增强性修改无削弱 |
| `app.vue` 接线（Lead 专属层）复核 | ✅ | 精确 2 行 diff：`+import A06Section from './sections/a06.vue'` 与模板 `+    <A06Section />`（A05Section 之后） |
| 整页视觉基准更新证据 | ✅ | 仅新增 `a06-{light,dark}.png` 并更新受影响 4 项 `gallery-{light,dark}.png`（+1334px）、`playground-{light,dark}.png`（+256px = 8 新示例 ×32px）；报告 §六与 `gate-logs/a06-visual-*.log`；其余既有基准零改动 |
| TDD 红→绿、两轮自检、12 节报告 | ✅ | `gate-logs/a06-tdd-red.log`（2 failed）；两轮自检发现（Vapor 插槽 `:name` 冲突、未受控事件记录、i18n 挂载、a11y testid、lint 可选链）均已修复；`docs/superpowers/reports/A06-report.md` 12 节 |

## 二、Lead 在集成分支 tip `8b601c8` 复跑证据

日志 `gate-logs/a06-lead-verify.log`（隔离 `FIT_CONSUMER_CACHE_DIR`；浏览器门禁 `FIT_TEST_PORT=5174`、`FIT_GALLERY_TEST_PORT=5474`、`FIT_ADMIN_TEST_PORT=5175`）。

| 步骤 | 结果 | 退出码 |
| --- | --- | ---: |
| `pnpm lint` / `format:check` / `typecheck` | 通过 | 0 |
| `pnpm test:unit` | 136 files / 1958 tests passed | 0 |
| `pnpm test:coverage` | 98.37 / 94.21 / 98.95 / 99.55；公共工具 13/13 = 100% PASS | 0 |
| `pnpm build:ui` / `build:ai` | 通过（41 / 14 组件） | 0 |
| `pnpm test:package` | 11 files / 93 tests passed（公开示例 172） | 0 |
| `pnpm test:treeshake` | 6 files / 37 tests passed（与 package 串行） | 0 |
| `pnpm test:consumer` | types 10、styles 14、examples 4、size-audit 8 全过 | 0 |
| `pnpm docs:build`、docs `check:api`、`check:coverage` | 通过；41 组件缺页 0 差异 0；35/35 | 0 |
| 定向 e2e（chromium-* 四视口：`a06.spec.ts` + `gallery.spec.ts` + `docs/d04.spec.ts`） | 88 passed | 0 |
| `pnpm test:visual`（全量 visual-chromium） | 163 passed | 0 |
| 定向 a11y（`tests/accessibility/components/a06.spec.ts`） | 19 passed | 0 |

## 三、工程质量评审

- Vapor 合规：两个 SFC 均 `<script setup lang="ts" vapor>`，无 VDOM/JSX/`h()`/`getCurrentInstance`/`v-html`；插槽作用域避开 Vapor `:name` 冲突；无计时器/监听器/异步任务遗留。
- 安全：参数/结果/错误均为纯文本插值渲染（e2e 含 HTML 注入防护断言）；不发起网络请求。
- 可访问性：折叠按钮 `aria-expanded` + `aria-controls` + 面板 `hidden` 保留 DOM；状态文本不只靠颜色；a11y 8 演示 × 明暗 axe 零 serious/critical。
- 设计一致性：默认展开策略（Thinking `running` 展开、ToolCall `error` 展开）与最小渲染均有文档与测试；样式仅语义令牌并含 reduced-motion。
- 计数断言同步为增强性修改，未删除或弱化既有断言。

## 四、Captain 决策

1. **`locale/index.ts` 未具名再导出新消息接口类型**：与 A04/A05 先例一致（允许路径限制）；接受。
2. **仅 Chromium 定向浏览器门禁**：符合任务卡；Firefox/WebKit 覆盖留待 RC.1 R07。
3. **默认展开策略与最小渲染**（Thinking `status` 默认 `'done'`、`open` 未提供时 `running` 展开；ToolCall `status` 默认 `'pending'`、`error` 展开；无内容时不渲染折叠按钮）：契约未限定，属合理默认；接受。

## 五、遗留与后续

1. 冻结基线刷新：A06 新增 2 个 AI 组件与 5 个公开类型，待 Beta.3 全部合并入 `fit2/rc-integration` 后由 Lead 执行 `pnpm check:api-freeze --write` 统一刷新。
2. `gallery-{light,dark}.png` 与 `playground-{light,dark}.png` 整页基准已按 A06 实际 diff 更新；A07/A08 不改组件目录/示例时不应改变基准（如示例数变化按先例更新）。
3. 任务 worktree `.worktrees/a06` 与分支 `fit2/a06-ai-thinking-toolcall` 在合并后清理。

## 六、结论

**ACCEPTED** — A06 两个 AI 组件（FitAiThinking / FitAiToolCall）契约、示例、文档、生成产物、计数同步、浏览器验收与视觉基准均达标，集成 tip `8b601c8` 复跑全绿，合并入 `fit2/beta3-integration`。
