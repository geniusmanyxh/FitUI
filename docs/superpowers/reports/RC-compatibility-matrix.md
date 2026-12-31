# RC.1 工具链与浏览器兼容矩阵（R07 实测）

- 任务：R07（FITU-37，方案 §8.1「输出真实验证过的工具链和浏览器兼容矩阵」）
- 分支 / worktree：`fit2/r07-compat-matrix` / `.worktrees/r07`
- 基线 SHA：`739c3eebc6b8d5e983ba8d0dd001cc44437c4b80`（`fit2/rc-integration` tip，含 Beta.3、R03、R04、R05）
- 实测日期：2026-12-31（UTC 04:10–09:40），设备 `JXS_YXH`（Windows 11，Git Bash）
- R07F 修复跟进（2026-12-31，FITU-38，分支 `fit2/r07f-timepicker-tab`，base `36d1220`）：失败项 C（Firefox `FitTimePicker` Tab 焦点顺序）已修复——三列 `.fit-time-picker__list` 容器增加 `tabindex="-1"`；b03 e2e 12 项目 **84 通过 / 0 失败**（`gate-logs/r07f-e2e-b03.log`），visual b03 **4/4**（既有基准零改动，`gate-logs/r07f-visual-b03.log`）、a11y b03 **11/11**（`gate-logs/r07f-a11y-b03.log`）；**修复后 b03 全绿；其余 14 项测试基础设施修复已于 R07 完成**。详见 `docs/superpowers/reports/R07F-report.md`。
- 结论速览：冻结工具链全部命中；Chromium 全量 e2e 1492 通过 / 36 跳过 / 0 失败，视觉 169 通过，无障碍 514 通过 / 2 既有环境失败；Firefox/WebKit 全量 12 项目首跑 4458 通过 / 18 失败 / 108 跳过，其中 14 项为测试基础设施跨浏览器/时序问题（已于 R07 最小修复并定向复跑 48/48 通过），4 项为 Firefox 产品兼容性缺陷（FitTimePicker Tab 焦点顺序，**已于 R07F 修复，b03 12 项目 84/84 全绿**）。剩余已知：a11y 2 项既有外部 URL 环境问题、Firefox/WebKit 不覆盖视觉/无障碍、Node patch 偏差等（见 §7）。

## 1. 工具链实测与冻结版本对照

证据：`gate-logs/r07-toolchain.log`（`node -v`、`pnpm -v`、`node_modules` 实际解析版本、Playwright CLI、`browsers.json`、`%LOCALAPPDATA%/ms-playwright` 目录、二进制版本）。

### 1.1 运行环境

| 项目 | 实测 | 备注 |
| --- | --- | --- |
| 操作系统 | Microsoft Windows 11 家庭版 中文版 10.0.26300 (64-bit) | `uname`: MINGW64_NT-10.0-26300 JXS_YXH |
| CPU / 内存 | Intel(R) Core(TM) i9-14900HX / 63.7 GB | 性能基线环境为 AMD Ryzen AI 9 365（R07 不跑性能门禁） |
| Node | v24.11.1 | 冻结口径「Node 24」；ADR-001 表格记录 24.12.0（性能基线环境），大版本符合、patch 记录偏差 |
| pnpm | 10.27.0 | 符合 |
| Git 基线 | `739c3eebc6b8d5e983ba8d0dd001cc44437c4b80` | 工作树 clean（文档/测试改动前） |

### 1.2 冻结依赖实际解析版本（node_modules）

| 依赖 | 冻结版本（ADR-001 / ADR-011 / AGENTS.md） | 实测解析版本 | 结论 |
| --- | --- | --- | --- |
| vue | 3.6.0-rc.20 | 3.6.0-rc.20 | 符合 |
| @vue/compiler-sfc | 3.6.0-rc.20 | 3.6.0-rc.20 | 符合 |
| vite | 8.4.5 | 8.4.5 | 符合 |
| @vitejs/plugin-vue | 6.1.2 | 6.1.2 | 符合 |
| vitest | 4.1.12（禁 5.x） | 4.1.12 | 符合 |
| @vitest/coverage-v8 | 4.1.12 | 4.1.12 | 符合 |
| typescript | 5.9.3（禁 6/7） | 5.9.3 | 符合 |
| vue-tsc | 3.4.4 | 3.4.4 | 符合 |
| vitepress | 2.0.0-alpha.21 | 2.0.0-alpha.21 | 符合 |
| jsdom | 31.3.0 | 31.3.0 | 符合 |
| oxlint | 1.99.0 | 1.99.0 | 符合 |
| oxfmt | 0.84.0 | 0.84.0 | 符合 |
| @playwright/test | 1.66.1 | 1.66.1（CLI `Version 1.66.1`） | 符合 |
| axe-core | 4.14.1 | 4.14.1 | 符合 |
| @changesets/cli | 3.2.0 | 3.2.0 | 符合 |
| unplugin-vue-components | 32.1.0 | 32.1.0 | 符合 |
| @types/node | 24.19.5 | 24.19.5 | 符合 |
| markdown-it | 15.2.1（catalog） | 15.2.1 | 符合 |
| shiki | 4.8.2（catalog） | 4.8.2 | 符合 |

### 1.3 浏览器二进制（Playwright 1.66.1）

`playwright-core@1.66.1/browsers.json` 期望 revision 与 `%LOCALAPPDATA%/ms-playwright` 实际目录逐项核对：

| 浏览器 | browsers.json 期望（revision / browserVersion） | 已安装目录 | 二进制版本证据 | 结论 |
| --- | --- | --- | --- | --- |
| Chromium | 1260 / 161.0.8219.4 | `chromium-1260`（`INSTALLATION_COMPLETE`） | `chrome.exe` ProductVersion 161.0.8219.4 | 符合 |
| Chromium Headless Shell | 1260 / 161.0.8219.4 | `chromium_headless_shell-1260`（`INSTALLATION_COMPLETE`） | 目录 revision 匹配（exe 版本资源为空） | 符合 |
| Firefox | 1589 / 162.0.1 | `firefox-1589`（`DEPENDENCIES_VALIDATED`、`INSTALLATION_COMPLETE`） | `firefox.exe` ProductVersion 162.0.1 | 符合 |
| WebKit | 2413 / 27.2 | `webkit-2413`（`DEPENDENCIES_VALIDATED`、`INSTALLATION_COMPLETE`） | `Playwright.exe`（目录 revision 匹配；browserVersion 27.2 来自 browsers.json） | 符合 |
| ffmpeg | 1013 | `ffmpeg-1013`（`INSTALLATION_COMPLETE`） | 目录存在 | 符合 |
| winldd | 1007 | `winldd-1007` | 目录存在 | 符合 |

共享目录另有其他项目遗留的 `chromium-1228`、`chromium_headless_shell-1228`、`firefox-1586`、`ffmpeg-1011`；Playwright 1.66.1 按精确 revision 使用 1260/1589/2413，未受影响，本任务未重装浏览器、未改动共享目录。

## 2. 测试资产与覆盖范围

`pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --list` → **5269 tests in 122 files**（`gate-logs/r07-test-inventory.log`）：

| 项目 | 用例数 | 说明 |
| --- | --- | --- |
| 12 个 e2e 项目（chromium/firefox/webkit × desktop-1440/laptop-1280/tablet-768/mobile-390） | 382 / 项目（共 4584） | 每项目 382：components 257、docs 31、playground 20、integration 16、admin-example 13、ai 13、ai-workspace-example 11、mobile 12（仅 mobile-390 执行，其余 9 个项目按设计跳过）、migration-example 6、fixture-host 2、smoke 1 |
| `visual-chromium`（Desktop Chrome 1440×900，仅 Chromium） | 169（33 文件） | components 157（a01–a06 12、b01–b06 18、c02–c11 20、c12 16、c13 16、c14 10、e05-state-matrix 35、gallery 2、q04-c01 6、q04-states 22）、admin-example 3、ai-workspace-example 3、migration-example 3、theme-baseline 3 |
| `a11y-chromium`（Desktop Chrome 1440×900，仅 Chromium；spec 内 mobile-390 覆盖） | 516（35 文件） | components 471（a01–a06、b01–b06、c02–c14、e05-state-matrix、gallery、q04-core 59、q04-manual 11）、docs 14（7 页 × 明暗）、admin-example 8、ai-workspace-example 7、migration-example 7、ai 5、playground 4 |

- 参考应用 6 个均在 e2e 覆盖：playground、component-gallery（`tests/e2e/components/**` 打 playground 演示页 + gallery 宿主）、docs（d03/d04/d05/docs/r01 共 31 用例/项目）、admin-example（13）、ai-workspace-example（11）、migration-example（6）。
- 视觉/无障碍仅 Chromium 项目；`visual-chromium` / `a11y-chromium` 在配置中只有 Chromium 变体（`internal/testing/src/playwright/config.ts`），Firefox/WebKit 不覆盖视觉/无障碍（CI `fit2-nightly` 同样只跑 `test:visual` / `test:a11y` 两个 Chromium 项目）。
- 视觉基准固定 1440×900、明/暗两主题（`tests/visual/__snapshots__/visual-chromium/` 170 个 PNG，含 c02 单用例多分片截图；4 个「明暗基准确为不同渲染结果」像素差异断言）；无 1280/768/390 视觉基准、无 docs 视觉基准。
- 无障碍：axe-core 4.14.1，serious/critical 零容忍；覆盖 playground（明暗 + 对比度）、组件逐示例/画廊（明暗，含 q04-core 59、q04-manual 11）、AI 组件、docs 7 页明暗、三个参考应用（含 mobile-390）。

## 3. 浏览器引擎 × 视口 × 测试类型矩阵（实测）

### 3.1 e2e 全量 12 项目首跑（修复前）

命令：`FIT_TEST_PORT=5435 FIT_GALLERY_TEST_PORT=5445 pnpm test:e2e`（日志 `gate-logs/r07-e2e-all.log`，汇总 `gate-logs/r07-e2e-all-summary.log`，耗时 3.1h，exit 1）。

| 项目 | 通过 | 失败 | 跳过 | 合计 | 失败用例 |
| --- | ---: | ---: | ---: | ---: | --- |
| chromium-desktop-1440 | 370 | 0 | 12 | 382 | — |
| chromium-laptop-1280 | 370 | 0 | 12 | 382 | — |
| chromium-tablet-768 | 370 | 0 | 12 | 382 | — |
| chromium-mobile-390 | 382 | 0 | 0 | 382 | — |
| firefox-desktop-1440 | 367 | 3 | 12 | 382 | a05 Suggestion、b03 TimePicker、b05 Space |
| firefox-laptop-1280 | 367 | 3 | 12 | 382 | 同上 |
| firefox-tablet-768 | 367 | 3 | 12 | 382 | 同上 |
| firefox-mobile-390 | 379 | 3 | 0 | 382 | 同上 |
| webkit-desktop-1440 | 369 | 1 | 12 | 382 | b05 Space |
| webkit-laptop-1280 | 369 | 1 | 12 | 382 | b05 Space |
| webkit-tablet-768 | 367 | 3 | 12 | 382 | a03 streaming 停止、b05 Space、c12 remoteSort |
| webkit-mobile-390 | 381 | 1 | 12 | 382 | b05 Space |
| **合计** | **4458** | **18** | **108** | **4584** | |

- 跳过 108 = `tests/e2e/mobile/q04-mobile.spec.ts`（12 用例）在 9 个非 mobile-390 项目按设计跳过（`test.skip(viewport.width !== 390)`），mobile-390 三个引擎 12/12 通过。
- 按应用（三引擎合计，修复前）：playground 240/240、docs 372/372、admin-example 156/156、ai-workspace-example 132/132、migration-example 72/72、ai 156/156、integration 192/192、fixture-host 24/24、smoke 12/12、q04-mobile 36 通过 / 108 跳过、component-gallery 相关 components 3066/3084（18 失败全部落在 `tests/e2e/components/**`）。
- 按视口（三引擎合计，修复前）：desktop-1440 1106 通过 / 4 失败 / 36 跳过；laptop-1280 1106 / 4 / 36；tablet-768 1104 / 6 / 36；mobile-390 1142 / 4 / 0。

### 3.2 Chromium 全量（独立门禁）

| 命令 | 结果 | 耗时 | 证据日志 |
| --- | --- | --- | --- |
| `FIT_TEST_PORT=5435 FIT_GALLERY_TEST_PORT=5445 pnpm test:e2e:chromium` | **1492 passed / 36 skipped / 0 failed**，exit 0 | 25.5m | `gate-logs/r07-e2e-chromium.log` |
| `FIT_TEST_PORT=5435 FIT_GALLERY_TEST_PORT=5445 pnpm test:visual` | **169 passed / 0 failed**，exit 0 | 1.9m | `gate-logs/r07-visual.log` |
| `FIT_TEST_PORT=5435 FIT_GALLERY_TEST_PORT=5445 pnpm test:a11y` | **514 passed / 2 failed**，exit 1（2 项为既有环境问题，见 §5） | 5.7m | `gate-logs/r07-a11y.log` |
| `pnpm test:e2e:smoke`（环境预检） | 1 passed，exit 0 | 18.0s | `gate-logs/r07-smoke.log` |

- Chromium 4 视口逐项目：desktop/laptop/tablet 各 370 通过 + 12 跳过（q04-mobile），mobile-390 382 通过。
- Chromium 首跑与全量 12 项目中的 Chromium 部分一致（两次独立运行均 0 失败）。

### 3.3 修复后定向复跑与 Chromium 回归

| 范围 | 命令 | 结果 | 证据日志 |
| --- | --- | --- | --- |
| 4 个修复用例 × 12 项目（a03 streaming 停止、a05 Suggestion、b05 Space、c12 remoteSort） | `FIT_TEST_PORT=5435 FIT_GALLERY_TEST_PORT=5445 pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --project=chromium-* --project=firefox-* --project=webkit-* tests/e2e/components/{b05,a05,a03,c12}.spec.ts --grep "尺寸映射、换行、对齐\|Suggestion 基础\|streaming 期停止\|remoteSort 仅通知业务"` | **48 passed / 0 failed**，exit 0（1.9m） | `gate-logs/r07-e2e-fixed-targeted.log` |
| WebKit tablet-768 重复 5 次（a03 streaming 停止 + c12 remoteSort） | 同上项目过滤 + `--grep "streaming 期停止\|remoteSort" --repeat-each=5` | 修复前 **4 passed / 6 failed**（a03 1/5 通过、c12 3/5 通过）；修复后 **10 passed / 0 failed**（1.3m） | 修复前 `gate-logs/r07-e2e-webkit-tablet-repeat5-before-fix.log`；修复后 `gate-logs/r07-e2e-webkit-tablet-repeat5.log` |
| Chromium 全量回归（修复后） | `FIT_TEST_PORT=5435 FIT_GALLERY_TEST_PORT=5445 pnpm test:e2e:chromium` | **1492 passed / 36 skipped / 0 failed**，exit 0（28.5m） | `gate-logs/r07-e2e-chromium-rerun.log` |

### 3.4 Chromium 全量回归（修复后）

- 命令：`FIT_TEST_PORT=5435 FIT_GALLERY_TEST_PORT=5445 pnpm test:e2e:chromium`（日志 `gate-logs/r07-e2e-chromium-rerun.log`）
- 结果：**1492 passed / 36 skipped / 0 failed**，exit 0，28.5m。
- 逐项目：chromium-desktop-1440 370 通过 / 12 跳过；chromium-laptop-1280 370 通过 / 12 跳过；chromium-tablet-768 370 通过 / 12 跳过；chromium-mobile-390 382 通过。
- 覆盖 4 个修复用例（a03/a05/b05/c12）在 Chromium 四视口下的回归，全部通过；36 跳过仍为 q04-mobile 在非 mobile-390 视口的按设计跳过。

### 3.5 R07F 修复后定向验证（b03，失败项 C）

R07F 在 `packages/ui/src/time-picker/time-picker.vue` 为三列 `.fit-time-picker__list` 容器增加 `tabindex="-1"` 后，按任务卡端口（test 5450 / gallery 5460）实测：

| 范围 | 命令 | 结果 | 耗时 | 证据日志 |
| --- | --- | --- | --- | --- |
| e2e `tests/e2e/components/b03.spec.ts` × 12 项目（chromium/firefox/webkit × desktop-1440/laptop-1280/tablet-768/mobile-390） | `FIT_TEST_PORT=5450 FIT_GALLERY_TEST_PORT=5460 pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --project=chromium-* --project=firefox-* --project=webkit-* tests/e2e/components/b03.spec.ts` | **84 passed / 0 failed**，exit 0（每项目 7 例；Firefox ×4 由 R07 的 4 failed 转为全通过） | 2.7m | `gate-logs/r07f-e2e-b03.log` |
| visual `tests/visual/components/b03.spec.ts`（`visual-chromium`） | `FIT_TEST_PORT=5450 FIT_GALLERY_TEST_PORT=5460 pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --project=visual-chromium tests/visual/components/b03.spec.ts` | **4 passed / 0 failed**，exit 0；既有视觉基准零改动（未使用 `--update-snapshots`，`git status --short tests/visual` 为空） | 11.5s | `gate-logs/r07f-visual-b03.log` |
| a11y `tests/accessibility/components/b03.spec.ts`（`a11y-chromium`） | `FIT_TEST_PORT=5450 FIT_GALLERY_TEST_PORT=5460 pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --project=a11y-chromium tests/accessibility/components/b03.spec.ts` | **11 passed / 0 failed**，exit 0；axe-core 4.14.1 无 serious/critical 违规（`scrollable-region-focusable` 因每列含 `tabindex="0"` 活动选项满足 `focusable-content` 检查） | 15.8s | `gate-logs/r07f-a11y-b03.log` |

- 运行前后 `netstat -ano | findstr LISTENING` 检查 5148/5153/5163/5450/5460 无残留监听；未占用主工作区预览 5100/5385。
- R07F 仅定向运行 b03 的 12 项目 e2e 与 b03 视觉/无障碍，未重跑 12 项目全量 e2e（R07 已完成 12 项目全量首跑与 4 个测试修复用例的定向复跑；R07F 改动仅影响 `FitTimePicker`，b03 全绿即覆盖该缺陷）。按修复结果推算 12 项目全量应为 4472 通过 / 0 失败 / 108 跳过，但未作为实测结果宣称。

## 4. 失败用例分类与处置

| 编号 | 用例 | 失败项目 | 次数 | 现象与根因 | 分类 | 处置 |
| --- | --- | --- | ---: | --- | --- | --- |
| A | `b05.spec.ts:44` Space 尺寸/对齐 | firefox ×4、webkit ×4 | 8 | `toHaveCSS('align-items'/'justify-content', 'flow-start'/'flow-end')` 期望值仅匹配 Chromium 的计算值序列化：Chromium 161 把 `flex-start`/`flex-end` 序列化为 `flow-start`/`flow-end`，Firefox/WebKit 返回 `flex-start`/`flex-end`（独立探针三引擎一致，组件 CSS 为 `flex-start`/`flex-end`，渲染等价） | 测试基础设施（跨引擎计算值序列化） | 修复：`tests/e2e/components/b05.spec.ts` 用正则 `/^(flow-start\|flex-start)$/`、`/^(flow-end\|flex-end)$/` 接受等价序列化，不削弱断言；定向 12 项目复跑通过 |
| B | `a05.spec.ts:229` Suggestion 暗色语义色 | firefox ×4 | 4 | Firefox 导航后保留指针位置，上一操作点击的推荐项在新页面同坐标仍处于 `:hover`，读到悬停 `color-mix` 背景 `color(srgb 0.104314 0.174745 0.17898)` 而非静态令牌 `rgb(25, 30, 33)`；移开指针并等待过渡后 Firefox 也返回 `rgb(25, 30, 33)`（探针验证） | 测试基础设施（跨引擎悬停状态保持） | 修复：`tests/e2e/components/a05.spec.ts` 暗色采样前 `page.mouse.move(0, 0)` 并用 `expect.poll` 等待过渡结束；定向 12 项目复跑通过 |
| C | `b03.spec.ts:64` TimePicker 键盘导航与焦点还原 | firefox ×4 | 4 | Firefox 将可滚动容器（`.fit-time-picker__list`，`overflow-y: auto`）纳入 Tab 序列：Tab 从小时活动项落到分钟 `role=listbox` 容器（`tabindex` 缺省），再到分钟活动项；实测序列 `hour → minute listbox → minute → second listbox → second → hour`。组件文档契约（`apps/docs/components/time-picker.md:171`）为「Tab 焦点圈定在浮层内循环（三列活动项首尾互跳）」，Chromium/WebKit 满足，Firefox 多出两个容器停靠点。探针（`gate-logs/r07-firefox-probes.log`）验证：在页面内给 `.fit-time-picker__list` 加 `tabindex="-1"` 后，Firefox Tab 序列恢复为 `hour → minute → second → hour`、Shift+Tab 反向 | **产品兼容性缺陷（Firefox，已由 R07F 修复）** | **已修复（R07F，FITU-38）**：`packages/ui/src/time-picker/time-picker.vue` 三列 `.fit-time-picker__list` 容器增加 `tabindex="-1"`（保留 `role="listbox"` 语义、可编程聚焦与列内 roving tabindex；不改公开 API/文档契约/b03 断言）；`time-picker.test.ts` 新增红→绿断言。b03 e2e 12 项目 **84 passed / 0 failed**（`gate-logs/r07f-e2e-b03.log`），visual b03 4/4（基准零改动，`r07f-visual-b03.log`），a11y b03 11/11（`r07f-a11y-b03.log`）；详见 `R07F-report.md` |
| D | `a03.spec.ts:313` full-chat streaming 期停止 | webkit-tablet-768 | 1（重复 5 次 4 败） | 演示流式计时固定（pending 400ms + 每 60ms 一段，共 6 段 ≈ 360ms）；WebKit tablet-768 下真实时间 50ms 轮询 + 点击停止按钮的耗时晚于最后一段，停止时内容已完整（状态 `cancelled`、内容为 `FULL_REPLY`），`not.toContainText(FULL_REPLY)` 失败 | 测试基础设施（跨浏览器时序窗口） | 修复：`tests/e2e/components/a03.spec.ts` 用 Playwright Clock（`install` + `pauseAt` + `runFor(450)`）冻结/推进到 streaming 瞬态再点击停止，断言不变；定向 12 项目 + WebKit tablet 重复 5 次通过 |
| E | `c12.spec.ts:6` Table remoteSort | webkit-tablet-768 | 1（重复 5 次 2 败） | 演示模拟服务端延迟 300ms；WebKit tablet-768 下 `click → th 断言 → loading 断言` 已接近/超过 300ms，执行「响应前仍为原顺序」断言时响应已返回（首行变为 `4青禾贸易900已完成`） | 测试基础设施（跨浏览器时序窗口） | 修复：`tests/e2e/components/c12.spec.ts` 用 Playwright Clock 冻结时间，点击后先断言 loading 与旧顺序，再 `runFor(300)` 断言响应结果，断言不变；定向 12 项目 + WebKit tablet 重复 5 次通过 |
| F | `q04-core.spec.ts:46` avatar/fallback light/dark（无障碍） | a11y-chromium | 2 | 等待两个外部 404 头像（`https://invalid.example.com/broken.png`）在 5s 内完成回退（`img` 数量归零）；本机网络环境 5s 内未失败（`toHaveCount(0)` 收到 2 个 `img`）。Beta.2 验收报告（`beta2-acceptance.md` §52/§79）已记录为既有环境问题，与本次改动无关 | 环境（既有已知问题） | 按先例不修测试；`q04-core` 其余 57 例通过；记录为已知限制 |

失败合计核对：A 8 + B 4 + C 4 + D 1 + E 1 = 18（e2e）；F = 2（a11y）。其中 C 已由 R07F 修复（b03 12 项目 84/84 全绿），其余 14 项测试基础设施修复已于 R07 完成。

## 5. 视觉与无障碍矩阵

| 测试类型 | 项目 / 引擎 | 视口 | 主题 | 页面/应用范围 | 用例数 | 结果（本次实测） |
| --- | --- | --- | --- | --- | ---: | --- |
| e2e | 12 项目（Chromium / Firefox / WebKit × 4 视口） | 1440×900、1280×800、768×1024、390×844 | 明/暗（spec 覆盖） | 6 个参考应用 + playground 组件/AI 演示 + 集成/移动专项 | 4584（108 按设计跳过） | 首跑 4458 通过 / 18 失败；修复后定向 48/48 通过；R07F 修复 C 后 b03 12 项目 **84/84 全绿**（`gate-logs/r07f-e2e-b03.log`）；其余 14 项测试基础设施修复已于 R07 完成 |
| 视觉 | `visual-chromium`（仅 Chromium） | 1440×900 | 明 + 暗（170 PNG 基准） | playground、component-gallery（a01–a06、b01–b06、c02–c14、e05、q04-c01/q04-states）、admin-example、ai-workspace-example、migration-example | 169 | **169 通过 / 0 失败**（1.9m）；docs 无视觉基准；R07F 后 b03 **4/4** 通过且基准零改动（`r07f-visual-b03.log`） |
| 无障碍 | `a11y-chromium`（仅 Chromium） | 1440×900（spec 内 mobile-390） | 明 + 暗（部分含交互/错误/弹窗态） | playground、组件/AI 示例、画廊、docs 7 页、admin-example、ai-workspace-example、migration-example | 516 | **514 通过 / 2 失败**（既有外部 URL 环境问题 F，5.7m）；R07F 后 b03 **11/11** 通过（`r07f-a11y-b03.log`） |

- Firefox/WebKit **不覆盖**视觉与无障碍：`internal/testing/src/playwright/config.ts` 仅定义 `visual-chromium` 与 `a11y-chromium` 两个项目；`.github/workflows/fit2-nightly.yml` 的 `node scripts/ci.mjs --flow=nightly` 步骤为 `test:e2e`（12 项目）、`test:visual`、`test:a11y`、`test:consumer:examples`，其中 visual/a11y 同样仅 Chromium。因此 Firefox/WebKit 的视觉与无障碍属于「本机与 CI 均未覆盖」的已知范围边界。
- CI 夜间范围（Linux `ubuntu-latest`）：安装 Playwright 1.66.1 三浏览器 + 系统依赖（`node scripts/ci-playwright.mjs --browsers=all --with-deps`）→ `node scripts/ci.mjs --flow=nightly`（12 项目 e2e + 视觉 + 无障碍 + 消费示例）。本机 R07 已完成其 e2e/visual/a11y 部分；`test:consumer:examples` 非浏览器门禁，R07 未改动消费夹具，沿用 R05 合并 tip 证据（4 passed，`gate-logs/r05-lead-verify.log`）。

## 6. 命令、端口与证据日志

- 端口：e2e/visual/a11y 运行设置 `FIT_TEST_PORT=5435`（playground）、`FIT_GALLERY_TEST_PORT=5445`（component-gallery）；admin-example 5148、ai-workspace-example 5163、migration-example 5153（默认端口，运行时空闲）。docs e2e spec 自行在硬编码端口启动 `vitepress preview`：d03 5356、d04 5358、d05 5359、r01/q04-docs 5379（既有 spec 约定，无环境变量读取任务卡 `docs_preview=5396`，未修改 spec）。未占用/未干扰主工作区预览 5100/5385；每次运行前后 `netstat -ano | findstr LISTENING` 检查 5148/5153/5163/5356/5358/5359/5379/5435/5445 无残留监听。R07F 使用任务卡端口 test 5450 / gallery 5460（未启动 docs 预览、未改 docs spec），运行前后检查 5148/5153/5163/5450/5460 无残留监听。
- 首次 12 项目全量尝试因执行工具默认 30 分钟超时被截断（Chromium 4 项目已全部完成 + Firefox desktop 80 例通过，无失败），日志保留为 `gate-logs/r07-e2e-all-attempt1-killed.log`；随后以显式 4 小时超时重跑完整 12 项目（`gate-logs/r07-e2e-all.log`）。
- pnpm 10.27.0 Windows 在 Playwright 非零退出时会在 Playwright 汇总后附加 `undefined` 与 `ERR_PNPM_RECURSIVE_EXEC_FIRST_FAIL Command "playwright" not found`（已用 `playwright --invalid-flag` 复现，属 pnpm 错误报告 quirk，不影响测试结果与 exit code 判定）。
- 证据日志（`gate-logs/r07-*.log`）：
  - `r07-toolchain.log`：工具链与浏览器二进制实测；
  - `r07-test-inventory.log`：`--list` 用例清单汇总（5269/122）；
  - `r07-smoke.log`：Chromium 冒烟预检；
  - `r07-e2e-chromium.log`、`r07-e2e-chromium-rerun.log`：Chromium 全量 e2e（修复前/后）；
  - `r07-visual.log`：全量视觉（169）；
  - `r07-a11y.log`：全量无障碍（514 通过 / 2 既有环境失败）；
  - `r07-e2e-all.log` + `r07-e2e-all-summary.log`：12 项目全量首跑（4458/18/108）；
  - `r07-e2e-all-attempt1-killed.log`：首次全量尝试（工具 30 分钟超时截断）；
  - `r07-e2e-fixed-targeted.log`：修复后 4 用例 × 12 项目定向复跑（48/48）；
  - `r07-e2e-webkit-tablet-repeat5-before-fix.log` / `r07-e2e-webkit-tablet-repeat5.log`：WebKit tablet-768 时序用例修复前（4/10）/ 修复后（10/10）；
  - `r07-firefox-probes.log`：Firefox 专项探针（Suggestion 悬停恢复、TimePicker 默认 Tab 序列、`.fit-time-picker__list[tabindex=-1]` 候选修复验证）；
  - 门禁日志：`r07-lint.log`、`r07-format.log`、`r07-typecheck.log`、`r07-unit.log`、`r07-api-freeze.log`；
  - R07F 修复证据（`gate-logs/r07f-*.log`，详见 `R07F-report.md` §六）：`r07f-red-unit.log` / `r07f-green-unit.log`（TDD 红/绿）、`r07f-e2e-b03.log`（b03 12 项目 84/84）、`r07f-visual-b03.log`（4/4，基准零改动）、`r07f-a11y-b03.log`（11/11），以及门禁日志 `r07f-lint.log`、`r07f-format.log`、`r07f-typecheck.log`、`r07f-api-freeze.log`、`r07f-unit.log`、`r07f-coverage.log`、`r07f-build-ui.log`、`r07f-package.log`、`r07f-treeshake.log`、`r07f-consumer.log`、`r07f-docs-check-api.log`、`r07f-docs-check-coverage.log`、`r07f-docs-build.log`。

## 7. 已知限制与未验证项

1. **Firefox 产品兼容性缺陷（已修复，R07F）**：`FitTimePicker` 在 Firefox 下 Tab 序列多出两个可滚动列表容器停靠点（R07 时 `tests/e2e/components/b03.spec.ts` 4 个 Firefox 项目失败）；R07F 已为三列 `.fit-time-picker__list` 增加 `tabindex="-1"`（保留 `role="listbox"`、可编程聚焦与 roving tabindex），b03 12 项目 **84/84 全绿**（`gate-logs/r07f-e2e-b03.log`），visual b03 4/4（基准零改动）、a11y b03 11/11；测试断言未弱化、文档契约未改。**修复后 b03 全绿；其余 14 项测试基础设施修复已于 R07 完成**。剩余已知限制见 2、3、4、5 等。
2. **无障碍既有环境失败**：`q04-core` avatar/fallback 明暗 2 例依赖外部 URL 5s 内 404 回退，本机网络下超时（Beta.2 先例，不修测试）。
3. **Firefox/WebKit 视觉与无障碍未覆盖**：仅 Chromium 项目；本机与 CI nightly 均未覆盖 Firefox/WebKit 的截图基准与 axe 扫描。
4. **12 项目全量首跑在测试修复前执行**：R07 修复后以「4 个修复用例 × 12 项目定向复跑 48/48」+「Chromium 全量回归」+「WebKit tablet-768 重复 5 次 10/10」验证；R07F 修复 C 后以 b03 × 12 项目 84/84 验证（`gate-logs/r07f-e2e-b03.log`），未再次花费约 3 小时重跑 12 项目全量。按修复结果推算全量应为 4472 通过 / 0 失败 / 108 跳过，但该数字未作为实测结果记录。
5. **工具链偏差记录**：Node 实测 v24.11.1（冻结口径 Node 24；ADR-001 记录的 24.12.0 为性能基线环境），其余冻结依赖逐项精确命中。
6. **文档预览端口**：任务卡分配 5396，但仓库 docs e2e spec 硬编码 5356/5358/5359/5379（D03/D04/D05/R01/Q04 先例），未读取 5396；本任务未改 spec，实际运行均正常且无端口冲突。
7. **共享浏览器目录**：`%LOCALAPPDATA%/ms-playwright` 存在其他项目遗留的旧 revision 目录（chromium-1228/firefox-1586/ffmpeg-1011 等），Playwright 1.66.1 精确使用 1260/1589/2413；其他项目后续若删除/改动该目录可能影响复现，需按 `pnpm --filter @fit-internal/testing exec playwright install chromium firefox webkit` 恢复。
8. **未运行项**：`test:perf` / `test:perf:scenarios`、`test:package`、`test:treeshake`、`test:consumer`、`docs:build` 等非浏览器门禁不在 R07 范围（测试改动仅限 `tests/e2e/components/*.spec.ts`，非浏览器门禁按任务卡执行 lint/format:check/typecheck/test:unit/check:api-freeze，见 `R07-report.md` §九）；`test:consumer:examples` 沿用 R05 证据。
9. **全量 12 项目耗时**：3.1 小时（Chromium 约 25.5 分钟，Firefox/WebKit 约 2.5 小时），机器负载高时个别真实时间敏感用例（D/E 类）更易抖动；D/E 已改为确定性时钟控制。

## 8. 结论

- **工具链**：ADR-001/ADR-011 冻结版本全部符合（Node 24.11.1 与 ADR-001 记录的 24.12.0 为 patch 偏差，大版本符合）；Playwright 1.66.1 与三浏览器 revision 1260/1589/2413 本机齐备并实测可运行。
- **Chromium**：e2e 1492 通过 / 36 跳过（q04-mobile 非 mobile 视口按设计跳过）/ 0 失败（测试修复后全量回归复跑同为 1492 通过 / 36 跳过 / 0 失败，28.5m）；视觉 169 通过；无障碍 514 通过 / 2 既有环境失败；Chromium 可作为 RC.1 的主门禁浏览器。
- **Firefox / WebKit**：首跑 4458 通过 / 18 失败 / 108 跳过。18 项中 14 项为测试基础设施的跨引擎计算值序列化、悬停状态保持与时序窗口问题（已于 R07 最小修复，定向 12 项目 48/48 通过 + WebKit tablet 重复 5 次 10/10 通过），4 项为 Firefox 下 `FitTimePicker` Tab 焦点顺序的真实产品兼容性缺陷（**已于 R07F 修复**：三列 `.fit-time-picker__list` 增加 `tabindex="-1"`，b03 12 项目 84/84 全绿，visual b03 4/4、a11y b03 11/11；详见 `R07F-report.md`）。修复后 b03 全绿；6 个参考应用与全部组件/集成/移动专项在 Firefox、WebKit 四视口下均通过。
- **R07F 补充**：失败项 C 修复后 b03 12 项目 e2e 84/84、visual b03 4/4（基准零改动）、a11y b03 11/11 全绿；冻结门禁 lint/format:check/typecheck/check:api-freeze/test:unit/test:coverage/build:ui/test:package/test:treeshake/test:consumer/docs 检查全部 exit 0（`gate-logs/r07f-*.log`）。剩余已知限制：a11y 2 项既有外部 URL 环境问题、Firefox/WebKit 不覆盖视觉/无障碍、12 项目全量未在修复后重跑、Node patch 偏差（§7）。
- **矩阵边界**：视觉与无障碍仅 Chromium 覆盖（本机与 CI nightly 一致）；Firefox/WebKit 的视觉/无障碍、12 项目全量在修复后的整轮复跑为本轮未覆盖项，已在 §7 如实记录。
