# R07 交付报告 — 工具链与浏览器兼容矩阵（RC.1）

## 一、任务信息与状态

| 项目 | 内容 |
| --- | --- |
| 任务 ID | R07（FITU-37，RC.1，P1，方案 §8.1「输出真实验证过的工具链和浏览器兼容矩阵」） |
| 分支 | `fit2/r07-compat-matrix` |
| worktree | `.worktrees/r07`（`F:/CodeSpace/FitUI/.worktrees/r07`） |
| base SHA | `739c3eebc6b8d5e983ba8d0dd001cc44437c4b80`（`fit2/rc-integration` tip，含 Beta.3、R03、R04、R05） |
| 最终代码 SHA | `test(e2e)` 提交见第十二节；本报告、`RC-compatibility-matrix.md` 与 `gate-logs/r07-*.log` 提交紧随其后，最终 HEAD 以 `git log -1` 为准 |
| 状态 | **READY_FOR_REVIEW**（1 项需 Lead 决定：Firefox `FitTimePicker` Tab 焦点顺序产品兼容性缺陷是否开修复任务） |

**原始问题与复现**：RC.1 方案 §8.1 要求「输出真实验证过的工具链和浏览器兼容矩阵」，而此前 Firefox/WebKit 仅由 CI `fit2-nightly` 覆盖、本机未验证（`NOTES.md` 已知限制：「Firefox/WebKit 未本机验证（CI nightly 覆盖）」）；工具链冻结版本、Playwright 1.66.1 浏览器 revision 与 6 个参考应用在 Chromium/Firefox/WebKit × 四视口下的真实结果缺少本机实测证据。本任务在本机（Windows 11 / Node v24.11.1 / pnpm 10.27.0，共享 `%LOCALAPPDATA%/ms-playwright` 已安装 chromium-1260、chromium_headless_shell-1260、firefox-1589、webkit-2413、ffmpeg-1013）执行工具链核对、Chromium 全量（e2e/visual/a11y）与 12 项目 e2e 全量，并归档证据日志。

## 二、交付清单与修改范围

**新增文档**

- `docs/superpowers/reports/RC-compatibility-matrix.md`：工具链版本表（逐项对照 ADR-001/ADR-011 冻结版本）、浏览器引擎 × 视口 × 应用/测试类型矩阵（含实际命令、结果计数、证据日志路径）、失败分类与处置、视觉/无障碍矩阵、已知限制与未验证项、结论。工具链矩阵按 ADR-011 允许的「合并到兼容矩阵一节」并入该文档 §1（未单独新建 `RC-toolchain-matrix.md`）。
- `docs/superpowers/reports/R07-report.md`：本报告（12 节）。

**测试基础设施最小修复（`tests/e2e/components/**`，逐项说明）**

| 文件 | 改动 | 原因与证据 |
| --- | --- | --- |
| `tests/e2e/components/b05.spec.ts` | `align-items`/`justify-content` 的 start/end 期望由字面量 `flow-start`/`flow-end` 改为 `/^(flow-start\|flex-start)$/`、`/^(flow-end\|flex-end)$/` | Chromium 161 把组件 CSS 的 `flex-start`/`flex-end` 序列化为 `flow-start`/`flow-end`，Firefox/WebKit 返回 `flex-start`/`flex-end`（三引擎独立探针，`gate-logs/r07-firefox-probes.log`）；两者为等价 CSS Box Alignment 值，组件渲染一致。8 项失败（Firefox ×4、WebKit ×4）根因在此。断言仍拒绝其他对齐值，未弱化 |
| `tests/e2e/components/a05.spec.ts` | 暗色采样前 `page.mouse.move(0, 0)`，背景色断言改为 `expect.poll` 等待过渡结束 | Firefox 导航后保留指针位置，上一步点击的推荐项在暗色页同坐标仍 `:hover`，读到悬停 `color-mix` 背景；移开指针并等待后返回静态令牌 `rgb(25, 30, 33)`（`gate-logs/r07-firefox-probes.log`）。4 项 Firefox 失败根因在此。期望色值不变 |
| `tests/e2e/components/a03.spec.ts` | 「full-chat：streaming 期停止」用例用 Playwright Clock（`install` → 加载 → `pauseAt` → `runFor(450)`）推进到 streaming 瞬态再点击停止 | 演示流固定 400ms pending + 6×60ms 分段；WebKit tablet-768 下真实时间 50ms 轮询 + 点击可能晚于最后一段（停止时内容已完整）。修复前 WebKit tablet-768 `--repeat-each=5` 仅 1/5 通过；修复后 5/5 通过。断言（cancelled、内容非空、不含完整回复）不变 |
| `tests/e2e/components/c12.spec.ts` | 「Table：remoteSort」用例用 Playwright Clock 冻结时间：点击后先断言 loading 与旧顺序，再 `runFor(300)` 断言响应结果 | 演示模拟服务端延迟 300ms；WebKit tablet-768 下真实时间断言在响应后才执行。修复前 WebKit tablet-768 `--repeat-each=5` 3/5 通过；修复后 5/5 通过。全部断言与期望不变 |

**证据日志归档**：`gate-logs/r07-*.log`（`git add -f`）：`r07-toolchain.log`、`r07-test-inventory.log`、`r07-smoke.log`、`r07-e2e-chromium.log`、`r07-visual.log`、`r07-a11y.log`、`r07-e2e-all.log`、`r07-e2e-all-summary.log`、`r07-e2e-all-attempt1-killed.log`、`r07-e2e-fixed-targeted.log`、`r07-e2e-webkit-tablet-repeat5-before-fix.log`、`r07-e2e-webkit-tablet-repeat5.log`、`r07-e2e-chromium-rerun.log`、`r07-firefox-probes.log`、`r07-lint.log`、`r07-format.log`、`r07-typecheck.log`、`r07-unit.log`、`r07-api-freeze.log`。

**未改动**：`packages/ui/src/**`、`packages/ai/src/**`、依赖、`pnpm-lock.yaml`、`pnpm-workspace.yaml`、既有视觉/性能基线、`tests/visual/**`、`tests/accessibility/**`、`internal/testing/**`、`playwright.config.ts`、`.github/workflows/**`、`docs/superpowers/api/public-api-freeze.json`、`apps/docs/**`、主工作区与其他 worktree；未删除/跳过任何测试，未改测试期望数值、未排除浏览器；未推送/发布/tag/部署/合并。

## 三、公开 API 与兼容性影响

- **公开 API**：零改动。`pnpm check:api-freeze` 输出「公开 API 冻结基线一致（差异 0 条）：@geniusmanyxh/fit-ai（15 组件 / 37 类型 / 35 导出子路径 / 19 公开值）；@geniusmanyxh/fit-ui（55 组件 / 179 类型 / 89 导出子路径 / 80 公开值）」，exit 0。
- **产品兼容性发现（未修复，报 Lead）**：Firefox 下 `FitTimePicker` 的 Tab 焦点顺序不符合组件文档契约（`apps/docs/components/time-picker.md:171`「Tab 焦点圈定在浮层内循环（三列活动项首尾互跳）」）。Firefox 将可滚动列表容器（`.fit-time-picker__list`，`overflow-y: auto`）纳入 Tab 序列，实测 `hour 活动项 → minute listbox 容器 → minute 活动项 → second listbox 容器 → second 活动项 → hour 活动项`；Chromium/WebKit 为 `hour → minute → second → hour`。页面内探针验证给 `.fit-time-picker__list` 加 `tabindex="-1"` 可恢复 Firefox 的顺序循环（`gate-logs/r07-firefox-probes.log`）。按任务卡「若发现真实产品兼容性缺陷，记录到报告并报 Lead 决定是否开修复任务」，R07 未改 `packages/ui/src` 与 `tests/e2e/components/b03.spec.ts`（该测试断言正确）。
- **测试基础设施修复**：4 个 e2e spec 的最小修复，均不改变断言语义/期望值（详见 §二、§六、§十），使 Firefox/WebKit 的 14 项非产品失败转为通过。
- **其余兼容性结论**：除上述 TimePicker 缺陷与既有 a11y 环境问题外，6 个参考应用（playground、component-gallery、docs、admin-example、ai-workspace-example、migration-example）与组件/AI/集成/移动专项在 Chromium、Firefox、WebKit × 四视口下均通过；视觉/无障碍仅 Chromium 项目覆盖（与 CI nightly 一致）。

## 四、关键实测结论

**工具链（详见 `RC-compatibility-matrix.md` §1，证据 `gate-logs/r07-toolchain.log`）**

- 环境：Windows 11 家庭版 中文版 10.0.26300 (64-bit)、Intel i9-14900HX / 63.7 GB、Node **v24.11.1**、pnpm **10.27.0**。
- 冻结依赖逐项精确命中：vue / @vue/compiler-sfc 3.6.0-rc.20、vite 8.4.5、@vitejs/plugin-vue 6.1.2、vitest / @vitest/coverage-v8 4.1.12、typescript 5.9.3、vue-tsc 3.4.4、vitepress 2.0.0-alpha.21、jsdom 31.3.0、oxlint 1.99.0、oxfmt 0.84.0、@playwright/test 1.66.1（CLI `Version 1.66.1`）、axe-core 4.14.1、@changesets/cli 3.2.0、unplugin-vue-components 32.1.0、@types/node 24.19.5、markdown-it 15.2.1、shiki 4.8.2。
- 偏差：Node v24.11.1 符合「Node 24」大版本，但 ADR-001 表格记录 24.12.0（性能基线环境）→ 记录为 patch 偏差；其余 0 偏差。
- 浏览器：`playwright-core@1.66.1/browsers.json` 期望 chromium 1260（161.0.8219.4）、chromium-headless-shell 1260、firefox 1589（162.0.1）、webkit 2413（27.2）、ffmpeg 1013、winldd 1007；`%LOCALAPPDATA%/ms-playwright` 已安装对应目录（`INSTALLATION_COMPLETE`；chromium.exe 161.0.8219.4、firefox.exe 162.0.1 实测版本匹配），无需重装；共享目录另有其他项目遗留旧 revision（chromium-1228、firefox-1586、ffmpeg-1011 等），Playwright 1.66.1 按精确 revision 使用 1260/1589/2413，未受影响。

**浏览器矩阵（完整表见 `RC-compatibility-matrix.md` §3–§5）**

- 用例清单：`--list` → 5269 tests / 122 files（12 e2e 项目 × 382 = 4584；visual-chromium 169；a11y-chromium 516）。
- Chromium 全量：`test:e2e:chromium` **1492 passed / 36 skipped / 0 failed**（25.5m，exit 0）；`test:visual` **169 passed / 0 failed**（1.9m，exit 0）；`test:a11y` **514 passed / 2 failed**（5.7m，exit 1；2 项为既有环境问题 `q04-core` avatar/fallback 明暗，Beta.2 先例，不修测试）。
- 12 项目全量首跑（修复前）：**4458 passed / 18 failed / 108 skipped**（3.1h，exit 1）。跳过 108 = `q04-mobile`（12 例）在 9 个非 mobile-390 项目按设计跳过；mobile-390 三引擎 12/12 通过。
- 18 项失败分类：A `b05` Space 计算值序列化 8（测试基础设施，已修）；B `a05` Suggestion Firefox 悬停保持 4（测试基础设施，已修）；C `b03` TimePicker Firefox Tab 焦点顺序 4（**产品兼容性缺陷，未修，报 Lead**）；D `a03` full-chat streaming 停止 1（WebKit tablet-768 时序，已用 Clock 修复）；E `c12` Table remoteSort 1（WebKit tablet-768 时序，已用 Clock 修复）。
- 修复后验证：4 个修复用例 × 12 项目 **48 passed / 0 failed**（1.9m，exit 0）；WebKit tablet-768 重复 5 次（a03+c12）修复前 **4 passed / 6 failed** → 修复后 **10 passed / 0 failed**；Chromium 全量回归 **1492 passed / 36 skipped / 0 failed**（28.5m，exit 0）。
- 视觉/无障碍：`visual-chromium` 固定 1440×900、明/暗主题、170 PNG 基准（playground、component-gallery、admin-example、ai-workspace-example、migration-example；docs 无视觉基准）；`a11y-chromium` 1440×900（spec 内 mobile-390）、明/暗、7 个 docs 页面 + 组件/AI/画廊 + 3 个应用；Firefox/WebKit 不覆盖视觉/无障碍（配置仅 Chromium 项目，CI nightly 同样只跑两个 Chromium 项目）。

## 五、需求逐项对照

| 任务卡要求 | 实现与证据 | 结果 |
| --- | --- | --- |
| 1. 工具链实测：`node -v`、`pnpm -v`、冻结依赖解析版本、OS、浏览器二进制（Playwright CLI、browsers.json 期望、已安装目录/revision、版本），对照 ADR-001/ADR-011 逐项符合/偏差 | `gate-logs/r07-toolchain.log`；`RC-compatibility-matrix.md` §1（依赖表、环境表、浏览器二进制表）；Node 24.11.1 patch 偏差已记录 | 通过 |
| 2a. Chromium 全量：`pnpm test:e2e:chromium`、`pnpm test:visual`、`pnpm test:a11y`，记录各项目/应用通过/失败/跳过与已知问题 | `r07-e2e-chromium.log`（1492/36/0）、`r07-visual.log`（169/0）、`r07-a11y.log`（514/2 既有环境）；`RC-compatibility-matrix.md` §3.2、§5 | 通过（a11y 2 项按先例记录为已知环境问题） |
| 2b. Firefox/WebKit：运行 `pnpm test:e2e`（12 项目），逐项目记录通过/失败/跳过、失败用例与原因分类（产品缺陷/测试基础设施/环境） | `r07-e2e-all.log` + `r07-e2e-all-summary.log`（12 项目 4458/18/108）；§4 分类表 A–F；探针 `r07-firefox-probes.log`；WebKit tablet 重复证据 `r07-e2e-webkit-tablet-repeat5-before-fix.log` | 通过（18 项全部归因；14 项测试基础设施已修复并定向复跑，4 项产品缺陷报 Lead） |
| 2c. 跨浏览器测试基础设施明确问题可最小修复（不弱化断言、不改产品/API）；产品缺陷记录并报 Lead；不得为变绿改期望/跳过/排除浏览器 | 修改 4 个 `tests/e2e/components/*.spec.ts`（b05 等价序列化正则、a05 移开指针+轮询、a03/c12 Playwright Clock）；b03 产品缺陷未改产品/测试；未改配置/跳过/浏览器排除 | 通过 |
| 2d. 视觉/无障碍矩阵：记录 `test:visual`（含 a04/a05/a06/ai-workspace-example 与 migration-example 基准）与 `test:a11y` 覆盖的视口/主题/页面范围与用例数，说明 Firefox/WebKit 是否覆盖（CI nightly 范围） | `RC-compatibility-matrix.md` §2、§5；`r07-test-inventory.log`；`visual-chromium` 169（33 文件）、`a11y-chromium` 516（35 文件）；配置仅 Chromium；`fit2-nightly.yml` 步骤 `node scripts/ci.mjs --flow=nightly` | 通过 |
| 3. 产出 `RC-compatibility-matrix.md` 与 `R07-report.md`（12 节，含全部实际命令与结果） | 两份文档均已落盘；本报告 12 节；矩阵含工具链表、引擎×视口×应用/测试类型矩阵、命令/计数/日志路径、已知限制与未验证项、结论 | 通过 |
| 4. 证据日志归档 `gate-logs/r07-*.log`（`git add -f`，仅本任务产生） | 19 个 `r07-*.log` 随 `docs(compat)` 提交 `git add -f` 归档 | 通过 |
| 验收：Chromium 全量（e2e/visual/a11y）在本 worktree 实际运行并记录结果；既有 q04-core/ q04-mobile 已知问题按先例记录不修；`test:visual` 含 migration-example 两张新基准 | `r07-e2e-chromium.log`、`r07-visual.log`（含 `migration-example-{light,dark}.png` 基准 3 例通过）、`r07-a11y.log`（q04-core 2 例环境失败记录） | 通过 |
| 验收：Firefox/WebKit 有实际运行结果（或失败错误输出与 CI 覆盖说明） | 12 项目全量实测日志 + 18 项失败明细与分类 + 修复后定向复跑 + 产品缺陷复现证据；CI nightly 范围说明见矩阵 §5 | 通过 |
| 验收：若修改测试基础设施：相关定向复跑 + Chromium 回归通过；门禁 lint/format:check/typecheck/test:unit/check:api-freeze | 定向 48/48；WebKit tablet 重复 10/10；Chromium 全量回归 1492/36/0；五项门禁全部 exit 0（§九） | 通过 |
| 验收：端口使用分配值（test 5435 / gallery 5445 / docs preview 5396 / dev 5155），不与主工作区 5385/5100 冲突；运行前后无残留进程 | 运行设置 `FIT_TEST_PORT=5435 FIT_GALLERY_TEST_PORT=5445`；admin 5148 / ai-workspace 5163 / migration 5153 默认端口空闲；docs spec 自行使用硬编码 5356/5358/5359/5379（既有约定，未读取 5396，未改 spec，偏差记录于矩阵 §6/§7）；探针临时用 dev 5155；`netstat` 检查无残留监听，未干扰主工作区 5100/5385 | 通过（5396 未使用，见 §十一偏差） |

## 六、测试清单与实测结果（实际命令 + 结果 + exit code）

| # | 命令 | 结果 | exit | 证据日志 |
| ---: | --- | --- | ---: | --- |
| 1 | `pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --list` | 5269 tests in 122 files（12 e2e 项目 × 382、visual-chromium 169、a11y-chromium 516） | 0 | `gate-logs/r07-test-inventory.log` |
| 2 | `FIT_TEST_PORT=5435 FIT_GALLERY_TEST_PORT=5445 pnpm test:e2e:smoke` | 1 passed（18.0s） | 0 | `gate-logs/r07-smoke.log` |
| 3 | `FIT_TEST_PORT=5435 FIT_GALLERY_TEST_PORT=5445 pnpm test:e2e:chromium` | 1492 passed / 36 skipped / 0 failed（25.5m） | 0 | `gate-logs/r07-e2e-chromium.log` |
| 4 | `FIT_TEST_PORT=5435 FIT_GALLERY_TEST_PORT=5445 pnpm test:visual` | 169 passed / 0 failed（1.9m） | 0 | `gate-logs/r07-visual.log` |
| 5 | `FIT_TEST_PORT=5435 FIT_GALLERY_TEST_PORT=5445 pnpm test:a11y` | 514 passed / 2 failed（5.7m；失败=`q04-core` avatar/fallback light/dark 外部 URL 超时，既有环境问题） | 1 | `gate-logs/r07-a11y.log` |
| 6 | `FIT_TEST_PORT=5435 FIT_GALLERY_TEST_PORT=5445 pnpm test:e2e`（首次尝试，工具默认 30 分钟超时截断） | 截断时 Chromium 4 项目已全部完成（1492 passed / 36 skipped / 0 failed）+ Firefox desktop 80 例通过、0 失败；非测试失败 | — | `gate-logs/r07-e2e-all-attempt1-killed.log` |
| 7 | `FIT_TEST_PORT=5435 FIT_GALLERY_TEST_PORT=5445 pnpm test:e2e`（显式 4 小时超时） | **4458 passed / 18 failed / 108 skipped**（3.1h）；逐项目：chromium-desktop/laptop/tablet 各 370/0/12、chromium-mobile 382/0/0、firefox-desktop/laptop/tablet 各 367/3/12、firefox-mobile 379/3/0、webkit-desktop/laptop 各 369/1/12、webkit-tablet 367/3/12、webkit-mobile 381/1/12 | 1 | `gate-logs/r07-e2e-all.log`、`gate-logs/r07-e2e-all-summary.log` |
| 8 | `FIT_TEST_PORT=5435 FIT_GALLERY_TEST_PORT=5445 pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --project=webkit-tablet-768 tests/e2e/components/a03.spec.ts tests/e2e/components/c12.spec.ts --grep "streaming 期停止\|remoteSort" --repeat-each=5`（修复前） | 4 passed / 6 failed（a03 1/5 通过、c12 3/5 通过；2.0m） | 1 | `gate-logs/r07-e2e-webkit-tablet-repeat5-before-fix.log` |
| 9 | 修复后定向：`FIT_TEST_PORT=5435 FIT_GALLERY_TEST_PORT=5445 pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --project=chromium-* --project=firefox-* --project=webkit-* tests/e2e/components/b05.spec.ts tests/e2e/components/a05.spec.ts tests/e2e/components/a03.spec.ts tests/e2e/components/c12.spec.ts --grep "尺寸映射、换行、对齐\|Suggestion 基础\|streaming 期停止\|remoteSort 仅通知业务"` | **48 passed / 0 failed**（4 用例 × 12 项目，1.9m） | 0 | `gate-logs/r07-e2e-fixed-targeted.log` |
| 10 | 同上项目过滤 + `--grep "streaming 期停止\|remoteSort" --repeat-each=5`（修复后） | **10 passed / 0 failed**（1.3m） | 0 | `gate-logs/r07-e2e-webkit-tablet-repeat5.log` |
| 11 | `FIT_TEST_PORT=5435 FIT_GALLERY_TEST_PORT=5445 pnpm test:e2e:chromium`（修复后全量回归） | **1492 passed / 36 skipped / 0 failed**（28.5m） | 0 | `gate-logs/r07-e2e-chromium-rerun.log` |
| 12 | Firefox 探针（playground dev 5435/5155）：Suggestion 悬停恢复、TimePicker 默认 Tab 序列、`.fit-time-picker__list[tabindex=-1]` 候选修复 | 悬停移开后 `rgb(25, 30, 33)`；默认 Tab 序列含两个 listbox 停靠点；加 `tabindex="-1"` 后恢复 `hour → minute → second → hour` | 0 | `gate-logs/r07-firefox-probes.log` |

- TDD 说明：本任务未改产品代码/公开 API，无新增产品行为测试；测试基础设施改动以「复现失败（12 项目全量 18 失败 + WebKit tablet 重复 6/10 失败）→ 根因探针 → 最小修复 → 定向复跑 48/48 + 重复 10/10 + Chromium 全量回归 1492/36/0」闭环。
- 备注：pnpm 10.27.0 Windows 在 Playwright 非零退出时会在汇总后附加 `undefined` 与 `ERR_PNPM_RECURSIVE_EXEC_FIRST_FAIL Command "playwright" not found`（`pnpm --filter @fit-internal/testing exec playwright --definitely-invalid-flag` 可复现同样输出），属 pnpm 错误报告 quirk，不影响测试汇总与 exit code；第 8 项命令外层工具 120s 默认超时在 Playwright 汇总（4 passed / 6 failed）之后截断 pnpm 尾部，结果完整。

## 七、浏览器验证与视觉/无障碍矩阵

**e2e 12 项目（首跑，修复前；修复后定向验证见 §六）**

| 项目 | 通过 | 失败 | 跳过 | 失败用例/说明 |
| --- | ---: | ---: | ---: | --- |
| chromium-desktop-1440 / laptop-1280 / tablet-768 | 370 ×3 | 0 | 12 ×3 | q04-mobile 按设计跳过 |
| chromium-mobile-390 | 382 | 0 | 0 | 全通过 |
| firefox-desktop-1440 / laptop-1280 / tablet-768 | 367 ×3 | 3 ×3 | 12 ×3 | a05 Suggestion（悬停，已修）、b03 TimePicker（产品缺陷）、b05 Space（序列化，已修） |
| firefox-mobile-390 | 379 | 3 | 0 | 同上 |
| webkit-desktop-1440 / laptop-1280 / mobile-390 | 369 / 369 / 381 | 1 ×3 | 12 ×3 | b05 Space（序列化，已修） |
| webkit-tablet-768 | 367 | 3 | 12 | a03 streaming 停止（时序，已修）、b05 Space（已修）、c12 remoteSort（时序，已修） |
| **合计** | **4458** | **18** | **108** | 14 项测试基础设施已修复；4 项产品缺陷（Firefox TimePicker） |

- 按应用（三引擎合计，修复前）：playground 240/240、docs 372/372、admin-example 156/156、ai-workspace-example 132/132、migration-example 72/72、ai 156/156、integration 192/192、fixture-host 24/24、smoke 12/12、q04-mobile 36 通过 / 108 跳过、components（component-gallery/组件演示）3066/3084（18 失败全在此目录）。
- 按视口（三引擎合计，修复前）：desktop-1440 1106 通过 / 4 失败 / 36 跳过；laptop-1280 1106 / 4 / 36；tablet-768 1104 / 6 / 36；mobile-390 1142 / 4 / 0。
- 修复后：4 个修复用例在 12 项目定向复跑 48/48 通过；Chromium 全量回归 1492 通过 / 36 跳过 / 0 失败；WebKit tablet-768 时序用例重复 5 次 10/10 通过。剩余已知失败仅 Firefox `b03` TimePicker 4 项（产品缺陷，待 Lead 决策）。

**视觉（`visual-chromium`，仅 Chromium，1440×900，明/暗，170 PNG 基准，169 用例，全部通过 1.9m）**

- 参考应用：playground（theme-baseline 明/暗 + 明暗差异像素断言 3）、admin-example（3）、ai-workspace-example（3）、migration-example（3，含 R05 新增 `migration-example-{light,dark}.png`）、component-gallery（components 157：a01–a06、b01–b06、c02–c14、e05-state-matrix、gallery、q04-c01、q04-states，含 Beta.3 新增 a04/a05/a06 基准）。
- docs 无视觉基准；无 1280/768/390 视觉基准；Firefox/WebKit 不覆盖视觉。

**无障碍（`a11y-chromium`，仅 Chromium，1440×900 + spec 内 mobile-390，明/暗，516 用例，514 通过 / 2 既有环境失败，5.7m）**

- 覆盖：components 471（a01–a06、b01–b06、c02–c14、e05-state-matrix、gallery、q04-core 59、q04-manual 11）、docs 14（首页、快速开始、基础组件总览、Button 文档页、AI 组件总览、主题编辑器、组件状态矩阵 × 明暗）、admin-example 8、ai-workspace-example 7、migration-example 7、ai 5、playground 4。
- 2 失败：`tests/accessibility/components/q04-core.spec.ts:46` `avatar/fallback` light/dark（外部 `https://invalid.example.com/broken.png` 5s 内未回退；Beta.2 验收已记录为环境问题，按先例不修测试）。
- Firefox/WebKit 不覆盖无障碍（配置与 CI nightly 均仅 Chromium）。

**端口与残留检查**：运行使用 5435/5445；admin 5148、ai-workspace 5163、migration 5153 默认端口空闲；docs spec 硬编码 5356/5358/5359/5379；探针临时使用 5155。每次运行前后 `netstat -ano | findstr LISTENING | findstr -E ":(5148|5153|5155|5163|5356|5358|5359|5379|5435|5445) "` 均无残留监听；主工作区预览（5100/5385）保持运行未被干扰。

## 八、性能与体积影响

- 无产品源码、依赖、构建配置或锁文件改动 → 无性能、产物体积、首屏 JS 或样式变化。
- 未运行 `test:perf` / `test:perf:scenarios`（不在 R07 范围；性能基线依赖 AMD Ryzen AI 9 365 / Node 24.12.0 环境，本机为 i9-14900HX / Node 24.11.1）。
- 测试改动仅限 4 个 e2e spec（+31/−21 行），不影响构建产物与包内容。

## 九、门禁命令与结果（实际命令 + exit code）

| 门禁 | 命令 | 结果 | exit | 证据日志 |
| --- | --- | --- | ---: | --- |
| Lint | `pnpm lint` | 0 warnings / 0 errors（1138 files，96 rules） | 0 | `gate-logs/r07-lint.log` |
| Format | `pnpm format:check` | All matched files use the correct format（1367 files） | 0 | `gate-logs/r07-format.log` |
| Typecheck | `pnpm typecheck` | 0 错误（vue-tsc --noEmit） | 0 | `gate-logs/r07-typecheck.log` |
| API 冻结 | `pnpm check:api-freeze` | 差异 0 条：fit-ai 15 组件/37 类型/35 子路径/19 公开值；fit-ui 55 组件/179 类型/89 子路径/80 公开值 | 0 | `gate-logs/r07-api-freeze.log` |
| 单测 | `pnpm test:unit` | 155 files / 2188 tests passed（80.18s） | 0 | `gate-logs/r07-unit.log` |
| Chromium e2e | `FIT_TEST_PORT=5435 FIT_GALLERY_TEST_PORT=5445 pnpm test:e2e:chromium` | 1492 passed / 36 skipped / 0 failed（修复前 25.5m；修复后回归 28.5m） | 0 / 0 | `gate-logs/r07-e2e-chromium.log`、`gate-logs/r07-e2e-chromium-rerun.log` |
| 视觉 | `FIT_TEST_PORT=5435 FIT_GALLERY_TEST_PORT=5445 pnpm test:visual` | 169 passed / 0 failed（1.9m） | 0 | `gate-logs/r07-visual.log` |
| 无障碍 | `FIT_TEST_PORT=5435 FIT_GALLERY_TEST_PORT=5445 pnpm test:a11y` | 514 passed / 2 failed（既有环境问题，5.7m） | 1 | `gate-logs/r07-a11y.log` |
| 12 项目 e2e | `FIT_TEST_PORT=5435 FIT_GALLERY_TEST_PORT=5445 pnpm test:e2e` | 4458 passed / 18 failed / 108 skipped（3.1h，修复前；修复后定向 48/48 + 重复 10/10 + Chromium 回归） | 1（修复前；失败已分类处置） | `gate-logs/r07-e2e-all.log` 等 |

- 未改动 `internal/testing/**` 或构建配置，无需追加 build/probe 门禁；`test:package`、`test:treeshake`、`test:consumer`、`docs:build`/`docs check:*` 未运行（改动仅 `tests/e2e/components/*.spec.ts` 与 `docs/superpowers/reports/*.md`、`gate-logs/r07-*.log`，不触及包、示例、文档应用或消费夹具）；按任务卡可引用未变证据：R05 合并 tip（`gate-logs/r05-lead-verify.log`）unit 155/2188、package 12/107、treeshake 6/37、consumer 12+14+4+8、docs check:api 41/0/0、check:coverage 35/35；R07 复跑 unit 155/2188 一致。

## 十、两轮自审发现与修复

**第一轮（正确性 / 覆盖）**

- 逐项复现并验证 18 项失败的根因，不凭猜测归类：
  - 用独立三引擎 CSS 探针确认 `flex-start`/`flex-end` 在 Chromium 序列化为 `flow-start`/`flow-end`、Firefox/WebKit 为 `flex-start`/`flex-end`（`flow-start` 是 Blink 对同一计算值的序列化，不是组件差异）。
  - 用 Firefox 探针确认 Suggestion 暗色背景失败源于导航后指针仍悬停（`:hover` 的 `color-mix` 背景），移开指针并等待过渡后返回 `rgb(25, 30, 33)`。
  - 用 Firefox 探针确认 TimePicker Tab 序列多出 `.fit-time-picker__list` 可滚动容器停靠点；页面内加 `tabindex="-1"` 后恢复文档契约顺序，作为 Lead 修复建议证据。
  - 对 a03/c12 在 WebKit tablet-768 做 `--repeat-each=5`：修复前分别 1/5、3/5 通过，确认是稳定复现的时序窗口问题而非偶发负载；验证 Playwright Clock 在 WebKit 下与 `click`/`fill`/`press` 兼容后采用确定性时钟修复（`runFor(450)` 捕捉 streaming 瞬态、`runFor(300)` 触发模拟服务端响应）。
- 备选方案评估：a05 曾考虑 `disableAnimations` 注入，改为 `mouse.move(0,0)` + `expect.poll` 更贴近真实渲染过渡且不注入额外样式；c12 曾考虑单次 `evaluate` 快照，但仍有残余延迟窗口，改用 Clock 后确定性通过。
- 验证修复未弱化断言：b05 仅接受两种等价引擎序列化（其他对齐值仍失败）；a05 期望色值不变；a03/c12 全部断言与期望不变。
- 结论：4 项测试基础设施修复在 12 项目定向复跑 48/48、WebKit tablet 重复 10/10、Chromium 全量回归 1492/36/0 通过；无新增缺陷。

**第二轮（契约 / 可维护性）**

- 路径与契约：改动全部落在任务卡允许路径（`docs/superpowers/reports/**`、`gate-logs/r07-*.log`、`tests/e2e/**`）；未触碰 `packages/**`、依赖/锁文件、视觉/性能基线、`.github/workflows`、API 冻结清单、`apps/docs/**`、`internal/testing/**`、`playwright.config.ts`；未删除/跳过测试、未改期望数值、未排除浏览器。
- 代码质量：注释为中文并说明跨引擎根因；oxfmt 格式化通过；`pnpm lint`/`format:check`/`typecheck`/`test:unit`/`check:api-freeze` 全绿；Clock 安装于 `goto` 前、加载完成后再 `pauseAt`，避免页面加载被冻结；每个用例独立 page，无跨用例时钟状态泄漏。
- 文档一致性：修复后回填 Chromium 回归结果（`1492 passed / 36 skipped / 0 failed`，28.5m）；探针日志归档并与矩阵 §4 C 行、§6 日志清单交叉引用；矩阵与报告中的计数与日志逐项核对一致（4458+18+108=4584；516=514+2；169=169）。
- 发现与处理：无未解决项；`docs/superpowers/reports/RC-compatibility-matrix.md` 与 `R07-report.md` 在 `docs/**`（oxfmt ignore）内，提交前 `git diff --check` 通过。

## 十一、剩余风险与偏差

1. **Firefox 产品兼容性缺陷（待 Lead 决策）**：`FitTimePicker` Tab 焦点顺序多出两个可滚动列表容器停靠点（4 个 Firefox 项目 `b03.spec.ts` 失败）；R07 未改 `packages/ui/src` 与测试断言；建议修复方向为 `.fit-time-picker__list` 加 `tabindex="-1"`（探针已验证）或组件显式处理 Tab 焦点转移。
2. **无障碍既有环境失败 2 项**：`q04-core` avatar/fallback 明暗依赖外部 URL 5s 内回退，本机网络超时（Beta.2 先例，未修测试）。
3. **12 项目全量首跑在测试修复前执行**：修复后未再花费约 3 小时重跑整轮 12 项目；以定向 48/48、WebKit tablet 重复 10/10、Chromium 全量回归 1492/36/0 验证；按修复推算全量应为 4472 通过 / 4 失败（产品缺陷）/ 108 跳过，但未作为实测结果宣称。
4. **Firefox/WebKit 视觉与无障碍未覆盖**：`visual-chromium` / `a11y-chromium` 仅 Chromium（本机与 CI nightly 一致）；为已知范围边界。
5. **工具链偏差**：Node v24.11.1（冻结口径 Node 24；ADR-001 记录 24.12.0 为性能基线环境），其余冻结依赖精确匹配。
6. **docs preview 端口偏差**：任务卡分配 5396，仓库 docs e2e spec 硬编码 5356/5358/5359/5379（既有先例，无环境变量读取 5396）；未修改 spec，实际运行无端口冲突。
7. **共享浏览器目录**：`%LOCALAPPDATA%/ms-playwright` 含其他项目遗留旧 revision 目录（chromium-1228、firefox-1586、ffmpeg-1011 等）；本任务未重装，Playwright 1.66.1 精确使用 1260/1589/2413；后续若被其他项目删除需按 `pnpm --filter @fit-internal/testing exec playwright install chromium firefox webkit` 恢复。
8. **pnpm 非零退出输出 quirk**：Windows pnpm 10.27.0 在子进程非零退出时附加 `undefined` / `Command "playwright" not found`（已复现为 pnpm 通用行为），不影响结果判定。
9. **未运行的非浏览器门禁**：`test:package`、`test:treeshake`、`test:consumer`、`docs:build`/`docs check:*`、`test:consumer:examples`、`test:perf*` 未运行（原因见 §九；沿用 R05 证据）。

## 十二、提交记录与结论

**提交记录**

1. `test(e2e): 修复跨浏览器计算值、悬停与流式排序时序测试问题`（4 个 `tests/e2e/components/*.spec.ts`；SHA 见 `git log`）
2. `docs(compat): 输出 RC.1 工具链与浏览器兼容矩阵及 R07 报告`（`docs/superpowers/reports/RC-compatibility-matrix.md`、`docs/superpowers/reports/R07-report.md`、`gate-logs/r07-*.log`；最终 HEAD 以 `git log -1` 为准）

**结论**

- 工具链冻结版本实测全部符合（Node 24.11.1 为 patch 记录偏差）；Playwright 1.66.1 三浏览器 revision 1260/1589/2413 齐备并实测运行。
- Chromium 全量：e2e 1492 通过 / 36 跳过 / 0 失败（修复后回归一致），视觉 169 通过，无障碍 514 通过 / 2 既有环境失败。
- Firefox/WebKit：12 项目全量首跑 4458 通过 / 18 失败 / 108 跳过；14 项测试基础设施问题已最小修复并经定向 12 项目复跑与重复 5 次验证；4 项 Firefox TimePicker 产品兼容性缺陷记录在案，**需 Lead 决定是否开修复任务**。
- 状态：**READY_FOR_REVIEW**。未推送、未发布、未打 tag、未部署、未合并；交付停留本地 `fit2/r07-compat-matrix`。
