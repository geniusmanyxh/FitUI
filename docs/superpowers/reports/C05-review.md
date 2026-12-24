# C05 独立评审报告 — FitInput / FitInputNumber / FitTextarea

- 评审对象：分支 `fit2/c05-input`（worktree `.worktrees/c05`），base `09cfc86`，tip `269872a`，5 提交 / 46 文件。
- 评审人：C05 独立评审代理（非开发者本人）。
- 评审方式：第一轮静态审查（全部 46 文件 diff + 任务卡 / ADR-001~005 / AGENTS / design-system / migration-inventory / 开发报告）；第二轮独立复跑（静态套件 + 真实浏览器，沙箱外串行）。
- **最终结论：NEEDS_FIXES**（1 项 major 必须修复后方可合并；minor 按判决处理）。

## 一、合规确认（第一轮静态审查）

| 检查项         | 结论                                                                                                                                                                                                                                 |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 路径纪律       | 46 文件全部位于任务卡 allowed_paths。visual PNG 位于 `v2/tests/visual/__snapshots__/visual-chromium/c05-{light,dark}.png`，系共享配置 `snapshotPathTemplate` 强制位置（c02–c04 同先例）；仅新增本任务 2 张，未触碰他人基准与整页基准 |
| 提交纪律       | 5 提交均 Conventional Commits 中文：`feat(ui)` / `build(ui)` / `test(browser)` / `docs(components)` / `docs(superpowers)`                                                                                                            |
| 生成产物       | `package.json` / `index` / `full` / `style` / `generated` 均为生成器增量；复跑 `build:ui` 后 `git status` 干净，无手写漂移                                                                                                           |
| Vapor 纯度     | 三组件目录无 `createApp` / `resolveComponent` / `h()` / `getCurrentInstance` 等 VDOM API；稳定 id 用模块级计数器，禁实例 UID 落实                                                                                                    |
| 样式 tokens    | CSS 全 `--fit-` 变量、无硬编码色值；控件高度经 `--fit-control-height-sm/md/lg` = 28/36/44，默认 md；primary `#0f766e` 与冻结设计一致（theme/primitive.css、semantic.css）                                                            |
| 画廊纪律       | `sections/c05.vue` 单根 `data-testid="gallery-c05"`；共享 `app.vue` 未提交（本次评审临时接线自检后已还原）                                                                                                                           |
| 测试规模与质量 | 单测 77 条（input 29 / input-number 27 / textarea 21），断言具体非凑数；e2e 16 用例（14 playground + 2 画廊）覆盖 IME / clamp / autosize / 表单联动；a11y 19 用例、visual 2 用例均已入库                                             |
| 文档           | 3 页含 DemoFrame / DemoPanel / Props / Events / Slots / Exposes / CSS 变量 / 无障碍 / Vapor 说明；不适用分类显式标"无"                                                                                                               |
| 迁移对照       | 57 条旧用例对照表逐条核对基本成立（例外见 minor-A）                                                                                                                                                                                  |

## 二、问题清单

### major-1（必须修复）：FitInputNumber 空值时 spinbutton 缺失必需属性 aria-valuenow

- 位置：`v2/packages/ui/src/input-number/input-number.vue` 模板——input 固定 `role="spinbutton"`，而 `:aria-valuenow="currentValue !== null ? String(currentValue) : undefined"` 在空值时省略。
- 判定依据：ARIA 规范中 `aria-valuenow` 是 `spinbutton` 的 required attribute；axe `aria-required-attr` 属 serious/critical 级，违反任务卡"axe light+dark 零严重违规"验收。组件默认 `modelValue = null`，即**默认渲染状态就违规**。
- 旧版对照：旧 `FInputNumber`（`packages/fit-ui/src/FInputNumber/index.vue`）input 仅有 `aria-valuenow`、**无** `role="spinbutton"`，不构成违规；违规系本次新增 role 引入。
- 规避证据：开发报告 §6 明确承认该问题，并以"a11y 验收页面均以非空值渲染 spinbutton"规避——`input-number/examples/basic.vue` 全部实例非空（1/5/3/2/1.25/3），画廊分片亦然。**验收页绕开缺陷态不等于缺陷修复**。
- 最小修复要求：`currentValue === null` 时 role 降级为 `textbox`（或省略 role），非空恢复 `spinbutton` + `aria-valuenow`；并补空值状态的单测与 a11y 用例（当前 19 条 a11y 无一覆盖空值 spinbutton）。

### minor-A：FitTextarea 不再绑定原生 maxlength/minlength，破坏性变更表漏列

- 旧 `FTextarea`（`packages/fit-ui/src/FTextarea/index.vue` L11-12）绑定原生 `maxlength/minlength`，浏览器硬限制输入；新版 `textarea.vue` 模板不绑定，超长仅标 `is-invalid` + `aria-invalid`。
- 与同任务 FitInput 行为不一致：`input.vue` L215-216 仍绑定原生 `:maxlength/:minlength`。
- `docs/components/textarea.md` 已如实披露该行为，但开发报告 §3 破坏性变更表未列 → 要求补录该行为变更（或由 Lead 决策恢复原生绑定以对齐 Input 与旧版语义）。

### minor-B：TDD 测试先行证据缺失（过程偏差，仅记录）

- 测试与实现同 commit `2e7470b`，git 历史无法验证"测试先行"九步流程。不要求返工，记录为过程偏差。

### minor-C：开发报告 §2.5 describedBy 表述与实现不符

- 报告称 `aria-describedby` 合并"自身 describedBy / 计数 id / FormItem 错误 id"；实际仅 Textarea 合并 countId（`textarea.vue` L86-91），Input 的计数 span 无 id、未参与合并（`input.vue` L111-113、L278）。要求修正报告表述（或补齐 Input 计数 id 关联，二选一）。

### minor-D：开发报告覆盖率数字与复跑不符

- 报告 §5 称 input-number.vue / textarea.vue "St/Ln/Fn 100"；复跑实测 St 分别为 98.54 / 98.01（Ln/Fn 100 属实）。各组件仍满足阈值（St/Ln/Fn ≥ 90、Br ≥ 85），仅报告数字需修正。

## 三、偏差判决

1. **InputNumber 空值 aria-valuenow**：判决为真实缺陷（major-1），理由见上；不接受"与旧版/Element 语义一致"的辩护——旧版无 spinbutton role，语义前提已变。
2. **input-number 表单示例规则不带 trigger:blur 时，blur 的 validate('blur') 清空 change 错误**：判决为可接受记录项。系 C04 FormItem trigger 过滤既有契约，非本任务引入；示例已用不限定 trigger 的规则规避且 e2e 通过。建议 Lead 后续评估 C04 该语义（长期风险：混合 trigger 规则下错误提示闪断）。input/textarea 表单示例仍用 trigger 规则，现有 e2e 路径未暴露问题。
3. **visual 整页基准 4 例失败**：判决为预期基准过期（临时接线使整页内容增长），不立案。严禁 `--update-snapshots` / 删基准；整页基准由 Lead 在合并接线后统一处理。

## 四、复跑证据

### 第一轮：静态（沙箱内，cwd = worktree 的 v2/）

| 命令                                                                                                          | 结果                                                                                                                                                                                                                |
| ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm test:unit`                                                                                              | 35 文件 450/450 通过（392.8s；含 input 29 / input-number 27 / textarea 21 = 77）                                                                                                                                    |
| `pnpm lint`                                                                                                   | 0 warnings 0 errors（351 文件）                                                                                                                                                                                     |
| `pnpm typecheck`                                                                                              | 通过（vue-tsc 无输出，exit 0）                                                                                                                                                                                      |
| `pnpm format:check`                                                                                           | 455 文件全部通过                                                                                                                                                                                                    |
| `pnpm build:ui`                                                                                               | 19 个组件入口生成并构建完成；随后 `git status` 干净                                                                                                                                                                 |
| `pnpm test:package`                                                                                           | 5 文件 48/48 通过（51.2s）                                                                                                                                                                                          |
| `pnpm test:treeshake`                                                                                         | 1 文件 8/8 通过（33.4s）                                                                                                                                                                                            |
| `pnpm exec vitest run --coverage packages/ui/src/input packages/ui/src/input-number packages/ui/src/textarea` | 77/77 通过；input.vue St 100 / Br 94.02 / Fn 96.66 / Ln 100；input-number.vue St 98.54 / Br 89.74 / Fn 100 / Ln 100；textarea.vue St 98.01 / Br 93.22 / Fn 100 / Ln 100。全局阈值报错系过滤运行未跑其他组件，属预期 |

### 第二轮：真实浏览器（沙箱外，串行）

- 环境：`FIT_PLAYGROUND_PORT=5110 FIT_TEST_PORT=5330 FIT_GALLERY_TEST_PORT=5340`；跑前确认三端口无 LISTENING。
- 临时接线 `v2/tests/fixtures/component-gallery/src/app.vue`（import + 渲染 C05Section），跑完 `git checkout --` 还原。

| 命令                                                                                                                                    | 结果                                                                                                                                     |
| --------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --project=chromium-desktop-1440 c05.spec` | 16/16 通过（18.5s）                                                                                                                      |
| `pnpm test:a11y`                                                                                                                        | 55/55 通过（43.5s；含 C05 的 19 条，零 serious/critical）                                                                                |
| `pnpm test:visual`                                                                                                                      | 9 通过 / 4 失败（1.7m）。C05 画廊明暗 2/2 通过；c02–c04 分片基准全过；4 失败恰为画廊整页明暗 + playground 明暗（预期基准过期，见判决 3） |

- 复跑后 `git status` 干净（除本评审报告提交外无任何工作区改动），端口全部释放。
- 复跑范围说明：e2e 仅复验 chromium-desktop-1440 代表项目；开发者自检声称 3 浏览器 × 4 视口 192/192，本评审未复核全部 12 项目组合。

## 五、最终结论

**NEEDS_FIXES**。major-1（空值 spinbutton 违反 ARIA required attribute，且 a11y 验收以非空值渲染规避）必须修复并补空值验收用例后方可合并。minor-A/C/D 要求补录/修正开发报告（A 亦可选择恢复原生绑定，由 Lead 定方向）；minor-B 记录过程偏差不要求返工。除上述问题外，实现质量、纪律合规与测试覆盖整体良好，复跑全部关键数字与开发报告一致（覆盖率 St 数字除外）。
