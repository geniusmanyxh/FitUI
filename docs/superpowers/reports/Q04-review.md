# Q04 独立评审报告 — 无障碍全量审计、视觉回归补全与移动端兼容

- 评审对象：分支 `fit2/q04-quality`（worktree `.worktrees/q04`），
  base `d7f5e09` → tip `8834cd2bb22cba26b6741634c1fb7f4101e41059`（4 笔提交）
- 评审人：独立评审（质量），方法：全量 diff 静态评审 + 独立门禁复跑 + 缺陷证据第一手核实
- 权威依据：任务卡 `docs/superpowers/tasks/Q04.md`、AGENTS.md、ADR-002/ADR-004 §2/ADR-006
- 评审纪律：未改任何源码/测试/配置/既有基准；复跑禁用 `--update-snapshots`；
  浏览器测试沙箱外、显式 `FIT_TEST_PORT=5367 FIT_GALLERY_TEST_PORT=5377`、跑前端口预检

## 一、结论

**ACCEPTED_WITH_MINOR**

- **major：0**。无越界改动、无冻结区触碰、无断言放松、无基准重生成；
  全部红用例与 D1–D6 立案一一对应，分布之外零新红（见第三节核对表）。
- **minor：1**（M1，测试方法学，见第五节）：移动端触控目标间距豁免判定较
  WCAG 2.5.8 原文偏宽松，存在理论假阴性风险；不阻塞合并，建议 Lead 排期修正。
- D1–D6 为交付方已立案缺陷（任务卡禁改源码条款下保持红，Lead 合并后直修），
  本评审不重复立案，仅核实其证据与根因归属（第六节，全部核实无误）。

## 二、范围与冻结核查（第一手证据）

`git diff --name-status d7f5e09..HEAD`：**67 文件全部为新增（A），0 修改 0 删除**。

| 类别        | 文件                                                                                                                           | 合规性                                                   |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------- |
| a11y spec   | `v2/tests/accessibility/components/q04-core.spec.ts`（59 例）、`q04-manual.spec.ts`（11 例）、`docs/q04-docs.spec.ts`（12 例） | allowed_paths ✅                                         |
| visual spec | `v2/tests/visual/components/q04-c01.spec.ts`（6 例）、`q04-states.spec.ts`（22 例）                                            | allowed_paths ✅                                         |
| 新增基准    | `v2/tests/visual/__snapshots__/visual-chromium/q04-*.png` × **28**                                                             | 仅新增，冻结模板 ✅                                      |
| mobile spec | `v2/tests/e2e/mobile/q04-mobile.spec.ts`（12 用例 × 3 浏览器 = 36 例）                                                         | allowed_paths ✅                                         |
| 报告        | `docs/superpowers/reports/Q04-report.md`、`Q04-a11y-audit.md`                                                                  | allowed_paths ✅                                         |
| 门禁证据    | `v2/gate-logs/q04-*.log`、`q04-*.sha`、`q04-evidence/*.log`（共 31 份）                                                        | AGENTS §7 证据例外，`git add -f` 合法；未触碰他人证据 ✅ |

冻结区零改动（`git diff --stat d7f5e09..HEAD -- …` 为空）：
`v2/packages`、`v2/internal`、`v2/apps`、`v2/tests/fixtures`、`playwright.config.ts`、
`pnpm-lock.yaml`、`pnpm-workspace.yaml`、`package.json`、`vitest.config.ts`、`tsconfig.json`。
未新增画廊分片、未改 `app.vue`（任务卡"如需"分支未触发，Lead 无需接线）。

既有基准 SHA 复核（评审在 `tests/visual/__snapshots__/visual-chromium/` 目录内、
裸文件名清单执行，跑前跑后各一次）：

- `sha256sum -c q04-visual-baseline-before.sha` → **36/36 OK**（既有基准零变化）
- `sha256sum -c q04-visual-baseline-after.sha` → **64/64 OK**（36 既有 + 28 新增）
- 目录 PNG 计数 64，与清单一致；visual 复跑后复核仍 36/36 OK，
  `git status --short` 为空（复跑未污染任何基准/工作区）

注：Lead `run-q04.sh` 中 baseline-sha FAIL 为 **cwd 假红**（脚本从 `v2/` 执行
sha256sum，而清单为裸文件名，须在快照目录内执行）；本评审在正确目录两次校验
均全 OK，且 git 层面 A-only diff 双证既有基准零变化，该 FAIL 不成立。

## 三、预期红分布核对表（分布之外的新红才是 major）

| 缺陷                                | 预期红                                                 | 独立复跑实测                                                                                                                                      | 一致 |
| ----------------------------------- | ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------- | ---- |
| D1 progressbar 无可访问名称         | a11y 6 例（progress basic/circle/custom × light/dark） | 部分复跑 6 败逐条核对全部为 progress × 明暗（`q04-core.spec.ts:46`）                                                                              | ✅   |
| D2 docs 首页 hero 按钮对比度 2.48   | a11y 2 例（首页 light/dark）                           | Lead 全量 `lead-q04-a11y.log` 284 过/10 败分布含首页 ×2；证据 `q04-evidence/文档站-首页-{light,dark}.log` 第一手核实（#ffffff on #14b8a6 = 2.48） | ✅   |
| D3 docs light 内联 code 对比度 4.49 | a11y 2 例（Button 文档页/AI 总览 light）               | 同上 Lead 全量分布含 ×2；证据 `文档站-Button-文档页-light.log`、`文档站-AI-组件总览-light.log`                                                    | ✅   |
| D4 loading 占位对比度               | 不计红（稳定态口径，c02 先例）                         | 复跑无相关红                                                                                                                                      | ✅   |
| D5 WebKit 触控外部收起失效          | mobile 2 例（webkit Select/Dropdown）                  | webkit-mobile-390 Select（`:131`）+ Dropdown（`:150`）各 1 败，均 `toBeHidden()` 超时                                                             | ✅   |
| D6 Table 窄视口列宽失守             | mobile 3 例（Table × 3 浏览器）                        | chromium/firefox/webkit Table（`:165`）各 1 败，断言消息实测列宽与报告一致                                                                        | ✅   |
| **合计**                            | **a11y 10 红 + mobile 5 红**                           | **分布完全一致，零分布外新红**                                                                                                                    | ✅   |

## 四、独立复跑结果表

复跑环境：同 worktree、错峰 Q03-fix 完成后串行；阶段A 沙箱内（纯 node），
阶段B 沙箱外（浏览器）；env 显式 `LANG/LC_ALL=en_US.UTF-8`、
`FIT_TEST_PORT=5367 FIT_GALLERY_TEST_PORT=5377`；日志存评审临时目录。

| 门禁                        | 命令（v2/ 内）                                                                                                                                                                                         | 结果                                                                                                                      | 判定                             |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| lint                        | `pnpm lint`                                                                                                                                                                                            | 0 warnings / 0 errors（652 文件），exit 0                                                                                 | PASS                             |
| format:check                | `pnpm format:check`                                                                                                                                                                                    | 全部通过（804 文件），exit 0                                                                                              | PASS                             |
| typecheck                   | `pnpm typecheck`                                                                                                                                                                                       | vue-tsc 无错误，exit 0                                                                                                    | PASS                             |
| test:unit（首跑）           | `pnpm test:unit`                                                                                                                                                                                       | 922 过/64 文件，6 个文件 worker 启动超时未执行（vitest-pool `Timeout waiting for worker to respond`）                     | 环境异常，串行重试定性（下一行） |
| test:unit（串行复跑）       | `pnpm test:unit --no-file-parallelism`                                                                                                                                                                 | **992 过 / 0 败（70 文件，18.6m）**，无 pool 错误（日志 2 处 Vue warn 为 dropdown 故意抛错用例的预期 stderr，与基线一致） | PASS                             |
| test:visual                 | `pnpm test:visual`                                                                                                                                                                                     | **59 过 / 0 败（1.6m）**，threshold:0                                                                                     | PASS                             |
| 基准 SHA（visual 跑后）     | 快照目录内 `sha256sum -c before.sha`                                                                                                                                                                   | **36/36 OK**                                                                                                              | PASS                             |
| mobile 36 例                | `pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --project=chromium-mobile-390 --project=firefox-mobile-390 --project=webkit-mobile-390 'e2e/mobile/q04'` | **31 过 / 5 败（2.7m）**，分布 = D6×3 + D5×2                                                                              | EXPECTED_RED                     |
| a11y 部分（除 q04-docs）    | 同 config `--project=a11y-chromium 'accessibility/components' 'accessibility/ai' 'accessibility/playground'`                                                                                           | **276 过 / 6 败（5.8m）**，6 败全部 D1 progress                                                                           | EXPECTED_RED                     |
| a11y 全量（引用 Lead 复跑） | `pnpm test:a11y`（lead-q04-a11y.log）                                                                                                                                                                  | **284 过 / 10 败**，分布 = D1×6 + D2×2 + D3×2，与 dev 终跑一致                                                            | EXPECTED_RED                     |
| focus-visible 探针          | 独立 Chromium data-URL 探针（无 prior 交互 + 脚本 focus()）                                                                                                                                            | `{"focusVisible":true,"outline":"solid 3px"}`                                                                             | PASS（见第七节）                 |
| 工作区零污染                | `git status --short`（全部复跑后）                                                                                                                                                                     | 空                                                                                                                        | PASS                             |

复跑口径说明：

1. **a11y 部分覆盖口径（276/6 vs Lead 全量 284/10）**：本评审复跑排除
   `accessibility/docs/q04-docs.spec.ts`（12 例），故为 276 过/6 败（全 D1）；
   差额 12 例 = q04-docs 的 8 过 + D2×2 + D3×2，由 Lead 全量 `test:a11y` 复跑
   证据 `lead-q04-a11y.log`（284 过/10 败，分布 D1×6+D2×2+D3×2）覆盖，
   两者合并等效全量且分布一致。排除原因：q04-docs 的 docs preview 硬编码
   5379 与 R01 共享端口，错峰窗口外互撞风险高。5379 为阶段 6 端口表
   （5366–5378）外的未分配端口（D03 用 5356 先例），偏差已在交付报告披露且 Lead 接受。
2. **unit worker 超时定性**：首跑 6 个未执行文件（alert/icon/message/card/empty/
   testing-host mount）全部为 `[vitest-pool-runner]: Timeout waiting for worker
   to respond` 的 **worker 启动超时**（兄弟 worktree 有同类先例），非断言失败；
   已跑的 922 例零失败。按 Lead 指示串行重试定性：**串行复跑 70 文件/992 例
   全过、零 pool 错误**，确认为环境性 worker 启动超时（与兄弟 worktree 先例
   同类），非用例问题，unit 门禁判定 PASS。
3. 阶段B 脚本 `REVIEW_B_FAIL=0`；Lead `run-q04.sh` 的 `Q04_DONE FAIL=1` 仅由
   baseline-sha cwd 假红（第二节已推翻）与 EXPECTED_RED 设计构成，无实质问题。

## 五、minor 立案（本评审新发现，不阻塞合并）

### M1（minor·测试方法学）触控目标间距豁免判定较 WCAG 2.5.8 偏宽松

- 位置：`v2/tests/e2e/mobile/q04-mobile.spec.ts:46-49`（`undersizedTargets` 豁免分支）。
- 现状：欠尺寸目标（<24×24）的间距豁免用「与所有其他目标**圆心距 ≥24**」判定，
  等价于 24px 直径圆互不相交（圆-圆）。
- WCAG 2.5.8 Spacing 例外原文要求：欠尺寸目标中心的 24px 直径圆不得与
  **另一目标（其包围盒矩形）**或另一欠尺寸目标的圆相交。实现漏掉了
  「圆-矩形」分支：当欠尺寸目标紧邻一个**大目标**（≥24×24）时，圆心距 ≥24
  仍可能圆与大目标矩形相交——按 WCAG 属违规，但实现会放行（假阴性）。
- 影响面：仅在页面同时存在欠尺寸目标且其紧邻大目标时触发；本次三浏览器
  实测全部通过，若各场景目标均 ≥24×24 则豁免分支根本不参与判定，
  「无 2.5.8 违规」结论大概率不受影响，但审计强度存在理论缺口。
- 修复建议（仅改测试）：对 ≥24 目标改用圆-矩形相交判定
  （圆心到矩形最近点距离 ≥12），欠尺寸目标之间维持圆心距 ≥24。
- 定级理由：属新增测试的判定精度问题，非组件缺陷、非断言放松换取通过
  （首跑即此实现，且实测无违规），不阻塞合并；建议 Lead 排期修正以闭合审计强度。

## 六、D1–D6 立案核实（不重复立案）

全部证据第一手抽查核实，归属与修复建议准确：

| 缺陷       | 根因位置（评审核实）                                                                                                                                                                                              | 证据核实                                                                                                                                                                 |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| D1 serious | FitProgress 全部形态 role=progressbar 无 aria-label/labelledby/title                                                                                                                                              | `q04-evidence/progress-basic-light.log`：axe `aria-progressbar-name(serious)`，5 节点 HTML 与报告一致 ✅                                                                 |
| D2 serious | docs 主题 `--vp-button-brand-bg`（#14b8a6）                                                                                                                                                                       | `文档站-首页-light.log`：contrast 2.48，`a.VPButton.brand` ✅                                                                                                            |
| D3 serious | docs light 内联 code 前景 #0f766e on #e7e9ec                                                                                                                                                                      | `文档站-Button-文档页-light.log` 等：contrast 4.49 ✅                                                                                                                    |
| D4 serious | docs 演示壳 loading 占位文本 3.1/3.19                                                                                                                                                                             | 稳定态口径（c02 先例）合理，中间态独立立案不计红 ✅                                                                                                                      |
| D5 major   | `v2/packages/ui/src/popover/use-outside-close.ts:29` 仅 `document.addEventListener('click', …)`，无 pointerdown/touchend → WebKit 非交互元素 tap 不合成 click，外部收起永不触发                                   | 源码第一手核实；webkit 2 败 `toBeHidden()` 超时，chromium/firefox 同用例过 ✅                                                                                            |
| D6 major   | `v2/packages/ui/src/table/style/index.css:8`（根 overflow:auto）+ `:17`（table width:100%）+ `:21-22`（仅 `.is-fit` 才 table-layout:fixed）→ auto 布局列宽被压缩，横向滚动不生效；`types.ts:32` minWidth 契约失守 | 源码第一手核实；`mobile-table-chromium.log`「实测列宽 [49,110,100,81]，容器 340px」逐字一致；既有单测 jsdom 仅断言样式落 col（`table.test.ts:707`），单测绿不掩盖缺陷 ✅ |

D1–D4 详情见 `Q04-a11y-audit.md` §5，D5/D6 见 `Q04-report.md` 第六节。
修复后 15 例预期红应转绿，无需改测试（评审核实断言与修复建议兼容）。

## 七、断言质量评审（无放松、无规避）

1. **axe 真实注入零容忍**：`internal/testing/src/playwright/a11y.ts:73-84`
   `expectAccessible` 注入 axe-core 4.14 全文档扫描，serious/critical
   `toHaveLength(0)`；新增 spec 无任何规则禁用/排除/include 缩小扫描面。
2. **无 test.fail/fixme/删用例**：全部新增 spec 中预期红保持真实失败
   （Lead 裁决的正确机制）；唯一 skip 为 mobile spec `:12`
   `viewport !== 390` 的设计性跳过（仅 mobile-390 项目执行），非规避失败。
3. **视觉纪律**：`stabilizeForVisual`（关动画 + 设主题 + 等字体）后截图；
   `threshold: 0` + 全局比例常量未放宽；状态基准截 section（padding 容纳
   焦点环）；首跑 28 败全部为 missing 快照自动落盘（非渲染差异），复跑 59 绿。
4. **mobile 3 处测试 bug 修复语义未放松**（首跑 13 败 → 终跑 5 败）：
   滚动锁保留 `body overflow:hidden` 合约断言 + 滚轮不移动文档断言
   （删除的是与合约无关的程序化 scrollTo 断言）；Select 外部 tap 改页头标题
   （原目标被浮层遮挡，属选点错误）；Table 改选合并表（原排序表 2 列 220px
   本就不溢出，属选错表），改后仍红确认为真实缺陷 D6。
5. **button-focus 程序化聚焦探针（遗留待定项收口）**：
   `q04-states.spec.ts:38` 用 `locator.focus()`，而按钮焦点环走
   `:focus-visible`（`button/style/index.css:211`）。独立 Chromium 探针
   （data URL、无任何 prior 用户交互、脚本 focus()）实测
   `{"focusVisible":true,"outline":"solid 3px"}`——Chromium 在无交互历史时
   脚本聚焦命中 `:focus-visible`，**button-focus 基准有效捕获焦点环，非静息态
   等价图，无问题**。（a11y 手工「焦点可见」用例另用真实键盘 Tab 取证，
   `q04-manual.spec.ts:75-106`，方法学正确。）
6. **计数核对**：a11y 294 = 既有 212 + 新增 82（59+11+12）；visual 59 = 既有 31
   - 新增 28；mobile 36 = 12×3；与交付报告一致。

## 八、澄清与非阻塞观察

1. **新增基准为 28 张而非 23 张**：Lead 派发消息中"23 张"有误。实际
   q04-c01 ×6 + q04-states ×22 = 28（目录计数与 after.sha 64 = 36+28 双证）。
   交付报告本身数字正确。
2. **docs preview 5379 端口偏差**：阶段 6 端口表外未分配端口（D03 5356 先例），
   交付报告已披露，Lead 已接受；与 R01 共享 5379 的互撞风险由错峰调度缓解。
3. gate-logs 逐字日志含尾随空格（`git diff --check` 噪音）：证据文件逐字归档
   属 AGENTS §7 先例合法行为，不立案。
4. heading-order moderate ×4（config-provider 示例标题跳级）：已记录于
   审计报告 §4（示例排版问题，非组件缺陷），不阻塞。
5. 交付报告披露的 mobile 首跑后 chromium→firefox 交接卡死为一次性环境异常
   （清理进程树后复跑正常）；本评审独立复跑 2.7m 正常跑完，佐证非用例问题。
6. 视觉遗留缺口（Radio/Checkbox/Switch 单控件 hover/focus 基准未逐一新增）
   交付报告已自行声明为 minor 供 Lead 排期，静态分片状态矩阵 + a11y 焦点
   核查已兜底，本评审认可该取舍。

## 九、评审提交

本报告为评审唯一落盘文件（`docs/superpowers/reports/Q04-review.md`），
Conventional Commits 中文提交，未推送；未改任何源码/测试/配置/基准。
提交后 tip SHA 见分支最新提交（本报告提交）。
