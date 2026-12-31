# A05 评审报告 — 新增 FitAiConversations / FitAiWelcome / FitAiSuggestion（Beta.3）

- 评审人：Lead（Captain FitUI）
- 评审日期：2026-12-30
- 被评审分支：`fit2/a05-ai-conversations-welcome-suggestion`（tip `5ae18a5`，代码 SHA `9a5102f`，基准 `a860775`）
- 合并提交：`0a349cb`（`--no-ff` 合并入 `fit2/beta3-integration`）
- 结论：**ACCEPTED**

## 一、需求符合性评审

| 任务卡 A05 / ADR-012 §4 A05 要求 | 判定 | 证据 |
| --- | --- | --- |
| FitAiConversations：`items`/`modelValue`/`label`/`renameable`/`disabled`；`update:modelValue`/`select`/`rename`（`{ id, title }`，非空提交）/`group-toggle`；分组、置顶、折叠、当前项 `aria-current`、行内重命名（Enter 提交 / Esc 取消 / 失焦行为明确并测试）、长标题截断 + `title`、`header`/`item`/`empty`/`footer` 插槽 | ✅ | `packages/ai/src/conversations/{conversations.vue,types.ts,component.meta.ts,index.ts,style/index.css,examples/{basic,groups,rename}.vue,__tests__/conversations.test.ts}`（11 项单测）；受控 `modelValue`，未用 `defineModel`；`watch(() => disabled)` 仅禁用时取消编辑；无计时器/全局监听；e2e 覆盖键盘 Enter 切换、重命名聚焦/全选/提交/取消/空标题/失焦、分组折叠 `aria-expanded` 与 `group-toggle` |
| FitAiWelcome：`title`/`description` 可覆盖（默认 locale 文案）；`icon`/`title`/`description`/`default` 插槽；空状态语义、居中、明暗、窄容器 | ✅ | `welcome/{welcome.vue,types.ts,...}`（4 项单测）；根 `<section :aria-label>`、`<h2>` 标题、默认图标 `aria-hidden`；空串描述隐藏逻辑有测试 |
| FitAiSuggestion：`items`/`label`/`size`（继承 ConfigProvider）；`select`；`item`/`empty` 插槽；原生按钮禁用语义、换行布局 | ✅ | `suggestion/{suggestion.vue,types.ts,...}`（6 项单测）；`showRoot = items.length > 0 \|\| slots.empty`；禁用项原生 `disabled` 阻断；e2e 覆盖点击/键盘/禁用/尺寸继承/自定义插槽/空态 |
| 新组件模板/规范：Vapor SFC、`.fit-ai-*` BEM、仅语义令牌、中文 JSDoc、i18n zh-CN/en-US、清理 | ✅ | 三个目录完整模板；locale `messages.ts` 新增 3 组文案并入 `FitAiLocaleMessages`；`grep` 无 `v-html`/`innerHTML`/`getCurrentInstance`/`h()`/`defineModel`；`packages/ai/src/{index.ts,full.ts,style.ts,generated/*}` 与 `packages/ai/package.json` 由生成器与 `build:ai` 同步（AI 入口 9 → 12） |
| 既有 AI 组件 API 兼容（只允许向后兼容可选新增并报告） | ✅ | 既有组件源码零改动；报告 §三列出插槽 props 等新组件内部设计细节；既有公开 API 变更 0 项 |
| 文档三页、示例、画廊分片、e2e/视觉/a11y、计数断言同步（不削弱断言） | ✅ | `apps/docs/ai/{conversations,welcome,suggestion}.md`；`check:api` 41/0/0、`check:coverage` 35/35；`tests/fixtures/component-gallery/src/sections/a05.vue`；`tests/e2e/components/a05.spec.ts`（8 用例）、`tests/accessibility/components/a05.spec.ts`（17）、`tests/visual/components/a05.spec.ts` + `a05-{light,dark}.png`；7 个计数测试文件同步（AI 9→12、组件组 50→53、公开示例 157→164、AI full 10→13、`app.component` 10→13、AI_DIRS 12 个），diff 已复核为增强性修改无削弱 |
| `app.vue` 接线（Lead 专属层）复核 | ✅ | 精确 2 行 diff：`+import A05Section from './sections/a05.vue'` 与模板 `+    <A05Section />`（A04Section 之后），符合先例 |
| 整页视觉基准更新证据 | ✅ | 仅新增 `a05-{light,dark}.png` 并更新受影响 4 项 `gallery-{light,dark}.png`（+1650px）、`playground-{light,dark}.png`（+224px = 7 新示例 ×32px）；像素 diff 证据在报告 §六与 `gate-logs/a05-visual-*.log`；其余既有基准零改动 |
| TDD 红→绿、两轮自检、12 节报告 | ✅ | `gate-logs/a05-tdd-red.log`（3 failed）；两轮自检发现（Vapor 原始 DOM 插槽函数仅挂载时调用一次、lint 可选链、重命名期望）均已处理；`docs/superpowers/reports/A05-report.md` 12 节 |

## 二、Lead 在集成分支 tip `0a349cb` 复跑证据

日志 `gate-logs/a05-lead-verify.log`（隔离 `FIT_CONSUMER_CACHE_DIR`；浏览器门禁 `FIT_TEST_PORT=5172`、`FIT_GALLERY_TEST_PORT=5472`、`FIT_ADMIN_TEST_PORT=5173`）。

| 步骤 | 结果 | 退出码 |
| --- | --- | ---: |
| `pnpm lint` / `format:check` / `typecheck` | 通过 | 0 |
| `pnpm test:unit` | 134 files / 1938 tests passed | 0 |
| `pnpm test:coverage` | 98.4 / 94.16 / 99.03 / 99.54；公共工具 13/13 = 100% PASS | 0 |
| `pnpm build:ui` / `build:ai` | 通过（41 / 12 组件） | 0 |
| `pnpm test:package` | 11 files / 93 tests passed（公开示例 164） | 0 |
| `pnpm test:treeshake` | 6 files / 37 tests passed（与 package 串行） | 0 |
| `pnpm test:consumer` | types 10、styles 14、examples 4、size-audit 8 全过 | 0 |
| `pnpm docs:build`、docs `check:api`、`check:coverage` | 通过；41 组件缺页 0 差异 0；35/35 | 0 |
| 定向 e2e（chromium-* 四视口：`a05.spec.ts` + `gallery.spec.ts` + `docs/d04.spec.ts` + `docs/docs.spec.ts`） | 120 passed | 0 |
| `pnpm test:visual`（全量 visual-chromium） | 161 passed | 0 |
| 定向 a11y（`tests/accessibility/components/a05.spec.ts`） | 17 passed | 0 |

## 三、工程质量评审

- Vapor 合规：三个 SFC 均 `<script setup lang="ts" vapor>`，无 VDOM/JSX/`h()`/`getCurrentInstance`/`v-html`；无计时器/监听器/异步任务，模板 ref 与 `nextTick` 焦点回调卸载后为空操作。
- 可访问性：会话导航 `aria-current`、分组折叠 `aria-expanded`、重命名输入可访问名称与焦点恢复、欢迎区 `section` + `h2`、推荐项 `role="group"` + 原生禁用；a11y 7 演示 × 明暗 axe 零 serious/critical。
- 设计一致性：`size` 继承 ConfigProvider 语义与 Prompts/Actions 一致；样式仅语义令牌并含 reduced-motion 降级；长标题省略与 390px 无横向溢出有 e2e 断言。
- 计数断言同步为增强性修改（新增组件列表/图断言），未删除或弱化既有断言。

## 四、Captain 决策

1. **`locale/index.ts` 未具名再导出新消息接口类型**：与 A04 先例一致（允许路径限制），`FitAiLocaleMessages` 结构已包含新字段；接受，不阻塞。
2. **仅 Chromium 定向浏览器门禁**：符合任务卡；Firefox/WebKit 覆盖留待 RC.1 R07。
3. **`FitAiConversations` 分组/置顶排序与折叠状态为组件内部状态**（非受控），`group-toggle` 仅通知；接受（契约未要求受控折叠）。

## 五、遗留与后续

1. 冻结基线刷新：A05 新增 3 个 AI 组件与 5 个公开类型，待 Beta.3 全部合并入 `fit2/rc-integration` 后由 Lead 执行 `pnpm check:api-freeze --write` 统一刷新。
2. `gallery-{light,dark}.png` 与 `playground-{light,dark}.png` 整页基准已按 A05 实际 diff 更新；A06 接入分片与示例时继续按先例更新。
3. 任务 worktree `.worktrees/a05` 与分支 `fit2/a05-ai-conversations-welcome-suggestion` 在合并后清理。

## 六、结论

**ACCEPTED** — A05 三个 AI 组件（FitAiConversations / FitAiWelcome / FitAiSuggestion）契约、示例、文档、生成产物、计数同步、浏览器验收与视觉基准均达标，集成 tip `0a349cb` 复跑全绿，合并入 `fit2/beta3-integration`。
