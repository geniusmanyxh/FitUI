# A04 评审报告 — 新增 FitAiActions / FitAiSources / FitAiAttachments（Beta.3）

- 评审人：Lead（Captain FitUI）
- 评审日期：2026-12-30
- 被评审分支：`fit2/a04-ai-actions-sources-attachments`（tip `10ed326`，代码 SHA `04ea6b2`，基准 `735ac02`）
- 合并提交：`fba1685`（`--no-ff` 合并入 `fit2/beta3-integration`）
- 结论：**ACCEPTED**

## 一、需求符合性评审

| 任务卡 A04 / ADR-012 §4 A04 要求 | 判定 | 证据 |
| --- | --- | --- |
| FitAiActions：复制/重试/反馈/自定义操作，`copy`（`{ text, ok }`）、`retry`、`feedback`（`FitAiFeedback \| null`，再次点击取消）、`update:feedback`、`action`；`aria-pressed`；复制状态 aria-live + 计时器清理；`disabled`；`default` 插槽 | ✅ | `packages/ai/src/actions/{actions.vue,types.ts,component.meta.ts,index.ts,style/index.css,examples/*,__tests__/actions.test.ts}`；`onScopeDispose` 清理计时器并丢弃卸载后异步结果；`navigator.clipboard?.writeText` 缺失/失败均 emit `copy { ok: false }`；无 `v-html`/VDOM；模板 role=group + aria-label |
| FitAiSources：`sources`/`label`/`max`，`source-click`，安全 URL（仅 http/https 或站内相对路径，拒绝 javascript:/data:/vbscript:/file:/mailto:/协议相对/反斜杠/控制字符），危险 URL 降级为 button；`item`/`empty` 插槽；`<ol>` 语义 | ✅ | `sources/safe-url.ts`（`isSafeSourceUrl` 完整校验）+ `safe-url.test.ts` + `sources.test.ts`；外链 `target="_blank" rel="noopener noreferrer"`；`max` 折叠/展开（`showMore/showLess`）有单测与 e2e；危险 URL 示例 `unsafe-url` 有 e2e 断言不渲染危险 href |
| FitAiAttachments：`items`/`removable`/`disabled`/`label`/`size`，`select`/`remove`，图片缩略图与失败回退、大小格式化、状态（pending/uploading/done/error）、`aria-busy`/错误态、危险 URL 不加载；`item`/`empty` 插槽 | ✅ | `attachments/{attachments.vue,utils.ts,types.ts,examples/*,__tests__/*}`；图片 `alt=name`、失败回退文件图标；移除按钮可访问名称含文件名；`removable` 默认 `false`（见 §四 Captain 决策）；utils 7 项 + 组件 12 项单测 |
| 新组件模板/规范：`<script setup lang="ts" vapor>`、`.fit-ai-*` BEM、设计令牌、中文 JSDoc、明暗主题、i18n zh-CN/en-US、清理、无 VDOM 互操作 | ✅ | 三个目录完整模板；locale `messages.ts` 新增 3 组文案并入 `FitAiLocaleMessages`；`grep` 无 `v-html`/`innerHTML`/`getCurrentInstance`/`h(`；`packages/ai/src/{index.ts,full.ts,style.ts,generated/*}` 与 `packages/ai/package.json`（+21 行 exports/publishConfig）由生成器与 `build:ai` 同步（AI 入口 6 → 9） |
| 既有 AI 组件 API 兼容（只允许向后兼容可选新增并报告） | ✅ | 既有组件源码零改动；报告 §三列出的新增可选 API 均属新组件内部（插槽 props、可选 `danger`/`disabled`、`label` 覆盖等）；既有 7 个公开组件名与类型未变 |
| 文档三页（Props/Events/Slots/Exposes 表）、示例、画廊分片、e2e/视觉/a11y、计数断言同步（不削弱断言） | ✅ | `apps/docs/ai/{actions,sources,attachments}.md`；`check:api` 41/0/0、`check:coverage` 35/35；`tests/fixtures/component-gallery/src/sections/a04.vue` + `public/a04-photo.svg`；`tests/e2e/components/a04.spec.ts`（12 用例）、`tests/accessibility/components/a04.spec.ts`（21）、`tests/visual/components/a04.spec.ts` + `a04-{light,dark}.png`；7 个计数测试文件同步（AI 6→9、组件组 47→50、公开示例 148→157、AI 隔离/full/样式依赖图断言为增强性修改，diff 已复核无削弱） |
| `app.vue` 接线（Lead 专属层）复核 | ✅ | 精确 2 行 diff：`+import A04Section from './sections/a04.vue'` 与模板 `+    <A04Section />`（A03Section 之后），符合 A03 先例，Lead 复核通过 |
| 整页视觉基准更新证据 | ✅ | 仅更新受影响 4 项 `gallery-{light,dark}.png`、`playground-{light,dark}.png`（像素 diff 与尺寸记录在报告 §六/§十），新增 `a04-{light,dark}.png`；其余既有基准零改动 |
| TDD 红→绿、两轮自检、12 节报告 | ✅ | `gate-logs/a04-tdd-red.log`（5 failed）；报告两轮自检发现（`</script>` 字面、lint 控制字符正则、e2e locator 文案变化、axe `label-content-name-mismatch`）均已修复；`docs/superpowers/reports/A04-report.md` 12 节 |

## 二、Lead 在集成分支 tip `fba1685` 复跑证据

非浏览器门禁日志 `gate-logs/a04-lead-verify.log`（隔离 `FIT_CONSUMER_CACHE_DIR`）；浏览器门禁日志 `gate-logs/a04-lead-browser.log`（`FIT_TEST_PORT=5170`、`FIT_GALLERY_TEST_PORT=5470`、`FIT_ADMIN_TEST_PORT=5171`）。

| 步骤 | 结果 | 退出码 |
| --- | --- | ---: |
| `pnpm lint` / `format:check` / `typecheck` | 通过 | 0 |
| `pnpm test:unit` | 131 files / 1917 tests passed | 0 |
| `pnpm test:coverage` | 98.39 / 94.21 / 98.98 / 99.53；公共工具 13/13 = 100% PASS | 0 |
| `pnpm build:ui` / `build:ai` | 通过（41 / 9 组件） | 0 |
| `pnpm test:package` | 11 files / 93 tests passed（公开示例 157） | 0 |
| `pnpm test:treeshake` | 6 files / 37 tests passed（与 package 串行） | 0 |
| `pnpm test:consumer` | types 10、styles 14、examples 4、size-audit 8 全过 | 0 |
| `pnpm docs:build`、docs `check:api`、`check:coverage` | 通过；41 组件缺页 0 差异 0；35/35 | 0 |
| 定向 e2e（chromium-* 四视口：`a04.spec.ts` + `gallery.spec.ts` + `docs/d04.spec.ts`） | 96 passed | 0 |
| `pnpm test:visual`（全量 visual-chromium） | 159 passed | 0 |
| 定向 a11y（`tests/accessibility/components/a04.spec.ts`） | 21 passed | 0 |

## 三、工程质量评审

- Vapor 合规：三个 SFC 均 `<script setup lang="ts" vapor>`，使用 `defineProps`/`defineEmits`（未使用 `defineModel`，规避陷阱 1），无 VDOM/JSX/`h()`/`getCurrentInstance`；计时器在 `onScopeDispose` 清理，异步复制结果以 `disposed` 守卫。
- 安全：`isSafeSourceUrl` 拒绝协议相对、反斜杠、控制字符与非 http/https 协议；附件缩略图仅对安全 URL 加载；全部文本插值渲染，无 HTML 注入路径。
- 可访问性：操作组/来源组 `role="group"` + `aria-label`；复制/反馈状态经 `role="status" aria-live="polite"` 播报；附件主体按钮由可见内容命名（修复 axe `label-content-name-mismatch`）；`aria-pressed`/`aria-busy` 使用得当。
- 代码结构：`sources/safe-url.ts`、`attachments/utils.ts` 抽出纯函数便于单测；`types.ts` 中文 JSDoc 完整；样式仅用语义变量（与既有 AI 组件一致的令牌引用）。
- 计数断言同步为增强性修改（新增组件列表/图断言），未删除或弱化既有断言。

## 四、Captain 决策与偏差处理

1. **`FitAiAttachments.removable` 默认值**：ADR-012 §4 A04 原写「默认 true」，实现为默认 `false`（附件默认只读展示，应用显式开启移除）。评审接受该默认值（更保守、避免只读展示场景误现移除按钮），并在 ADR-012 §4 A04 追加勘误说明；`removable: true` 时的行为（移除按钮 aria-label 含文件名、`remove` 载荷 `FitAiAttachment`、`disabled` 不触发、不触发 `select`）与契约一致。
2. **`locale/index.ts` 未具名再导出新消息接口类型**：受任务卡允许路径限制仅改 `locale/messages.ts`；`FitAiLocaleMessages` 结构已包含新字段，新接口类型未从 `locale/index.ts` 具名导出（该模块非包 exports 子路径）。接受；如后续需要对外暴露可随 RC 文档说明，不阻塞。
3. **仅 Chromium 定向浏览器门禁**：符合任务卡；Firefox/WebKit 覆盖留待 RC.1 R07 兼容矩阵。

## 五、遗留与后续

1. 冻结基线刷新：A04 新增 3 个 AI 组件与 9 个公开类型，RC.1 R02 基线仍为 Beta.3 前状态，待 Beta.3 全部合并入 `fit2/rc-integration` 后由 Lead 执行 `pnpm check:api-freeze --write` 统一刷新。
2. `gallery-{light,dark}.png` 与 `playground-{light,dark}.png` 整页基准已按 A04 实际 diff 更新；后续 A05/A06 接入分片与示例时会继续增长，按先例以像素 diff 证据更新。
3. 任务 worktree `.worktrees/a04` 与分支 `fit2/a04-ai-actions-sources-attachments` 在合并后清理。

## 六、结论

**ACCEPTED** — A04 三个 AI 组件（FitAiActions / FitAiSources / FitAiAttachments）契约、示例、文档、生成产物、计数同步、浏览器验收与视觉基准均达标，集成 tip `fba1685` 复跑全绿，合并入 `fit2/beta3-integration`。
