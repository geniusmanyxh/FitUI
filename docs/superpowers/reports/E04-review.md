# E04 评审报告 — 国际化体系

- 评审人：Lead（Captain FitUI）
- 评审日期：2026-12-27
- 被评审分支：`fit2/e04-i18n`（tip `8c54a78`，实现 `6130b14`，文档 `76c364e`，报告 `8c54a78`，基准 `85409e8`）
- 合并提交：`45fe3fe`（`--no-ff` 合并入 `fit2/e00-integration`）
- 结论：**ACCEPTED**（需求符合性 + 工程质量两轮通过；Lead 在 `.worktrees/e04` 复跑 15 项检查全部通过，含 visual 59、a11y 294、E04 e2e 16）

## 一、需求符合性评审

| 任务卡 E04 / ADR-008 §3 E04 要求 | 判定 | 证据 |
|---|---|---|
| 类型化文案字典，首批 zh-CN / en-US | ✅ | `packages/ui/src/locale/messages.ts`（`FitLocale`、`FitLocaleMessages`、19 组文案类型、`zhCNLocaleMessages`、`enUSLocaleMessages`、`fitLocaleMessages`、`resolveFitLocale`、`getFitLocaleMessages`）；AI 独立字典 `packages/ai/src/locale/messages.ts` |
| 默认语言保持 zh-CN | ✅ | `useLocale`/`useFitAiLocale` 无 Provider 时默认 zh-CN；既有中文默认文案逐字保留（单测断言） |
| 嵌套 Provider 与运行时切换 | ✅ | `FitConfigProvider` 嵌套继承/覆盖；`useLocale` computed 响应式；`provider.test.ts` 5 用例 + e2e 嵌套/运行时切换 |
| 显式 props 优先 | ✅ | locale 驱动默认 props 改 `= undefined` + computed 回退字典；显式 props（含空串）优先；e2e 验证显式长文案优先 |
| 未识别语言回退中文 | ✅ | `resolveFitLocale` 仅识别 zh-CN/en-US，其余回退 zh-CN；嵌套 Provider 显式未知语言不回退外层；e2e `fr-FR` 回退 |
| 覆盖 Pagination、Table、Select、Form、Dialog、空状态、加载状态、ARIA 标签 | ✅ | 19 组组件文案接入：Pagination、Table、Select、Form/FormItem、Dialog、Drawer、Empty、Loading（组件 + `vLoading` 指令）、Alert、Message、Notification、Tag、Input、InputNumber、Tabs、Menu、Progress、Breadcrumb、CodeBlock；ARIA 标签同步 |
| 覆盖 AI 组件 | ✅ | Bubble、BubbleList、Chat、Markdown、Prompts、Sender 接入 `useFitAiLocale` |
| AI 包独立语言配置、不强制安装 Core | ✅ | `FitAiConfigProvider` + `useFitAiLocale` + 独立字典；AI 源码零 Core 导入（仅内部 `@fit-internal/composables`，打包进产物）；`ai-core-interop.test.ts` 4 用例；`test:treeshake` 37 用例（AI 隔离）通过 |
| 中英文、长文案布局、语言切换、读屏标签测试 | ✅ | 单测：UI 字典 6 + Provider 5 + 组件 22、AI 字典 6 + Provider 5 + 组件 7、互操作 4；e2e `e04-i18n.spec.ts` 8 用例 × desktop-1440/mobile-390 = 16 passed；a11y 294 passed；长文案 CSS 防护（Pagination flex-wrap、Dialog/Drawer footer、CodeBlock 头部、AI BubbleList 新消息按钮） |

## 二、工程质量评审

- 改动范围：118 文件，全部在任务卡 allowed paths 内（`packages/{ui,ai,composables}/src/**`、`apps/docs/**`、`tests/**`、报告、`gate-logs/` 证据）；`pnpm-lock.yaml`、`pnpm-workspace.yaml`、`packages/*/package.json` 零 diff；未新增依赖。
- TDD：红证据 `gate-logs/e04-tdd-red.log`（7 文件失败，exit 1）→ 实现后绿。
- 公共 API 兼容：默认 zh-CN 与既有中文默认文案逐字保留；`FitConfigProvider.locale` 保持 `string`；`validateRule(rule, value, messages?)` 新增可选第三参数向后兼容；`CONFIG_CONTEXT_KEY` 改 `Symbol.for('fit-config-context')` 支持跨包互操作（UI/AI 各自打包仍共享注入键）；`check:api` 0 差异、`check:coverage` 35/35。
- 视觉基线更新：`tests/visual/__snapshots__/visual-chromium/playground-{light,dark}.png` 因 playground 首页新增 `core/config-provider/locale` 与 `ai/chat/locale` 两个示例链接（高度 3617 → 3681）更新；Lead 复跑 `pnpm test:visual` 59 passed 确认。
- 两轮自评审发现并修复：内联 Drawer 定位、内联 Dialog 长按钮裁剪、AI 示例 Markdown 字面 `\n`、chat.md 根入口导入缺 `/style`、Provider 测试类型断言、e2e 选择器与 Markdown 语言归一断言；第二轮逐项复核验收清单、显式 props 优先、错误来源分类、vLoading 清理、AI 隔离与文档检查。
- 遗留说明（接受，不阻塞）：
  1. 本机仅 Chromium；Firefox/WebKit 未运行（全量跨浏览器矩阵由 E01 夜间/发布候选 workflow 覆盖）。
  2. 语言解析严格匹配 `zh-CN` / `en-US`，其他语言标记（含 `zh-TW`、`en-GB`）按设计回退 `zh-CN`；后续扩展语言需同步字典类型与测试。
  3. 表单显式 `rule.message` 与自定义 validator 返回文案不随语言切换翻译（按设计保持原文）；内置规则与 validator 默认文案随语言响应式重算。
  4. `FitAiConfigProvider` 仅提供 `locale` prop；独立使用时主题/尺寸走默认或继承上层。
  5. 未做独立 bundle 体积前后对比（字典为固定小对象；`test:treeshake` 与 size-audit 通过）。

## 三、Lead 复跑验证（.worktrees/e04，合并前）

日志：`gate-logs/e04-lead-verify.log`（2026-12-27 23:15–23:27 +08:00）

| 检查 | 结果 |
|---|---|
| `pnpm lint` / `pnpm format:check` / `pnpm typecheck` | PASS（exit 0） |
| `pnpm test:unit` | PASS（91 文件 / 1286 用例） |
| `pnpm test:coverage` | PASS（91 文件 / 1286 用例；Statements 99.21% / Branches 95.45% / Functions 99.35% / Lines 99.85%；公共工具 13/13 100%） |
| `pnpm build` | PASS |
| `pnpm test:package` | PASS（11 文件 / 93 用例） |
| `pnpm test:treeshake` | PASS（6 文件 / 37 用例） |
| `pnpm test:consumer` | PASS（types 9 / styles 14 / examples 4 / size-audit 8） |
| `pnpm docs:build` | PASS |
| `docs check:api` / `check:coverage` | PASS（35 组件，缺页 0，差异 0；35 covered / 0 pending / 0 missing） |
| `pnpm test:visual` | PASS（59 passed，55.5s；含更新后的 playground 明暗基线） |
| `pnpm test:a11y` | PASS（294 passed，3.0m） |
| E04 e2e（chromium-desktop-1440 + chromium-mobile-390，`tests/e2e/components/e04-i18n.spec.ts`） | PASS（16 passed，20.3s） |

## 四、结论

ACCEPTED。合并提交 `45fe3fe`；E04 状态 ACCEPTED。下一任务 E05（设计系统完善）从 `45fe3fe` 创建 worktree `.worktrees/e05` 分支 `fit2/e05-design-system`。
