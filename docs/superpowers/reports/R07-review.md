# R07 评审报告 — 工具链与浏览器兼容矩阵

- 评审人：Lead（Captain FitUI）
- 评审日期：2026-12-31
- 被评审分支：`fit2/r07-compat-matrix`（tip `f7e015a`，代码提交 `2763f2e`，基准 `739c3ee`）
- 合并提交：`8f45245`（`--no-ff` 合并入 `fit2/rc-integration`）
- 结论：**ACCEPTED**（4 项 Firefox 产品兼容性缺陷记录在案，由 Lead 决定另开 R07F 修复任务）

## 一、需求符合性评审

| 任务卡 R07 要求 | 判定 | 证据 |
| --- | --- | --- |
| 工具链实测与冻结版本逐项对照（ADR-001/ADR-011），浏览器二进制版本 | ✅ | `RC-compatibility-matrix.md` §1：Node v24.11.1、pnpm 10.27.0；vue/@vue/compiler-sfc 3.6.0-rc.20、vite 8.4.5、@vitejs/plugin-vue 6.1.2、vitest 4.1.12、typescript 5.9.3、vue-tsc 3.4.4、vitepress 2.0.0-alpha.21、jsdom 31.3.0、oxlint 1.99.0、oxfmt 0.84.0、@playwright/test 1.66.1、axe-core 4.14.1、@changesets/cli 3.2.0 等全部精确命中；Playwright 1.66.1 期望 revision（chromium 1260 / firefox 1589 / webkit 2413）与本机 `ms-playwright` 实际目录/二进制版本逐项匹配（`gate-logs/r07-toolchain.log`）；Node patch 24.11.1 vs ADR-001 记录的 24.12.0（性能基线环境）如实记录为偏差 |
| Chromium 全量 e2e/visual/a11y 实际运行并记录各项目/应用通过/失败/跳过与已知问题 | ✅ | e2e `1492 passed / 36 skipped / 0 failed`（25.5m；修复后回归同结果 28.5m，`r07-e2e-chromium-rerun.log`）；visual `169 passed / 0 failed`（1.9m）；a11y `514 passed / 2 failed`（5.7m，2 项为既有 `q04-core` avatar/fallback 外部 URL 环境问题，按 Beta.2 先例不修测试）；测试资产清单 `--list` 5269 tests / 122 files（`r07-test-inventory.log`）；6 个参考应用全覆盖 |
| Firefox/WebKit 实际运行（12 项目 e2e）并逐项目记录通过/失败/跳过与失败分类 | ✅ | 首跑 `pnpm test:e2e`（3.1h，`r07-e2e-all.log` + `-summary.log`）：`4458 passed / 18 failed / 108 skipped`（108 = q04-mobile 在 9 个非 mobile-390 项目按设计跳过）；18 项失败逐条分类（§4）：14 项测试基础设施问题（A b05 等价 CSS 序列化 8、B a05 Firefox 悬停保持 4、D a03 streaming 时序 1、E c12 remoteSort 时序 1）已最小修复；4 项 Firefox 产品兼容性缺陷（C b03 TimePicker Tab 焦点顺序）未修、如实记录 |
| 跨浏览器测试基础设施问题可最小修复且不得弱化断言/改产品实现 | ✅ | Lead 复核 4 个 spec diff：b05 用正则 `/^(flow-start\|flex-start)$/`、`/^(flow-end\|flex-end)$/` 接受三引擎等价序列化（不削弱断言）；a05 暗色采样前 `page.mouse.move(0, 0)` + `expect.poll` 等待过渡（断言值不变）；a03/c12 用 Playwright Clock（`install`/`pauseAt`/`runFor`）确定性推进到瞬态再断言（断言不变）；定向 12 项目复跑 48/48、WebKit tablet-768 重复 5 次 10/10（修复前 4/10）、Chromium 全量回归 1492/36/0 |
| 视觉/无障碍矩阵与 Firefox/WebKit 覆盖说明 | ✅ | §5：`visual-chromium`（169 用例、170 PNG 基准、仅 Chromium、1440×900 明暗）、`a11y-chromium`（516 用例、仅 Chromium、axe-core serious/critical 零容忍）；配置与 CI `fit2-nightly` 均仅 Chromium 覆盖视觉/无障碍，Firefox/WebKit 不覆盖属已知范围边界 |
| 产出 `RC-compatibility-matrix.md` 与 12 节 `R07-report.md`；日志归档 | ✅ | 矩阵 190 行（工具链表、引擎×视口×应用矩阵、失败分类表 A–F、视觉/无障碍矩阵、命令/端口/日志清单、已知限制、结论）；`R07-report.md` 12 节；19 个 `gate-logs/r07-*.log` 已 `git add -f` 归档 |
| 仅允许路径；不改产品/公开 API/依赖/锁文件/既有基线/CI | ✅ | 合并 diff 25 文件：新增 2 篇报告 + 19 个日志；修改仅 `tests/e2e/components/{a03,a05,b05,c12}.spec.ts` 4 个 spec（测试基础设施最小修复）；`packages/**`、`apps/docs/**`、`pnpm-lock.yaml`、基线、`.github/workflows` 零改动 |

## 二、Lead 在集成分支 tip `8f45245` 复跑证据

日志：`gate-logs/r07-lead-verify.log`（端口 `FIT_TEST_PORT=5435`、`FIT_GALLERY_TEST_PORT=5445`；运行前后端口检查无残留）。

| 步骤 | 结果 | 退出码 |
| --- | --- | ---: |
| `pnpm lint` / `format:check` / `typecheck` | 通过 | 0 |
| `pnpm check:api-freeze` | 基线一致，差异 0 条 | 0 |
| `pnpm test:unit` | 155 files / 2188 tests passed | 0 |
| 4 个修复 spec × 12 个 e2e 项目（a03/a05/b05/c12，chromium/firefox/webkit × 4 视口） | **432 passed** (12.9m) | 0 |
| 缺陷复现：`tests/e2e/components/b03.spec.ts` Firefox ×4 视口 | **4 failed / 24 passed**（预期失败，`expect(locator).toBeFocused()` 失败；确认缺陷 C 在合并 tip 存在，供 R07F 修复后对照） | 1（预期） |

## 三、Captain 决策（对 R07 线程提出事项的裁决）

1. **Firefox `FitTimePicker` Tab 焦点顺序产品兼容性缺陷（失败项 C）**：**开修复任务 R07F**（独立任务卡 `docs/superpowers/tasks/R07F.md`，分支 `fit2/r07f-timepicker-tab`，worktree `.worktrees/r07f`）——在 `packages/ui/src/time-picker/time-picker.vue` 做最小修复（候选：三列 `.fit-time-picker__list` 加 `tabindex="-1"`，R07 探针已在本机 Firefox 验证 Tab 序列恢复 `hour → minute → second → hour`；Chromium/WebKit 不受影响）；不改公开 API、不改 `b03.spec.ts` 断言、不改文档契约；TDD 红→绿 + b03 12 项目全绿 + visual/a11y b03 回归 + 常规门禁；修复后更新 `RC-compatibility-matrix.md`。R07 本身按任务卡「发现真实产品缺陷记录并报 Lead」完成，先接受。
2. **接受 4 项测试基础设施最小修复**（b05 等价序列化正则、a05 移开指针 + poll、a03/c12 Playwright Clock）：均不弱化断言，Lead 复核 diff 与 432 passed 复跑通过。
3. **偏差知悉**：Node v24.11.1（ADR-001 记录的 24.12.0 为性能基线环境，大版本符合）；docs preview 端口 5396 未被使用（docs e2e spec 既有硬编码 5356/5358/5359/5379，不改 spec）；pnpm 非零退出附加 `ERR_PNPM_RECURSIVE_EXEC_FIRST_FAIL` quirk 不影响结果与退出码判定。

## 四、遗留与后续

1. R07F 修复 Firefox TimePicker 缺陷并复跑 b03 12 项目、更新兼容矩阵；R09 验收时以修复后的矩阵为最终证据。
2. 已知限制交 R08：a11y 2 项既有外部 URL 环境问题（`q04-core` avatar/fallback）；Firefox/WebKit 不覆盖视觉/无障碍（配置与 CI nightly 仅 Chromium）；Node patch 偏差；12 项目全量首跑在测试修复前执行（修复后以定向 48/48 + 重复 10/10 + Chromium 全量回归验证，未重跑整轮 3h）。
3. 任务 worktree `.worktrees/r07` 与分支 `fit2/r07-compat-matrix` 在合并后清理；FITU-37 归档。

## 五、结论

**ACCEPTED** — R07 交付物完整（工具链逐项对照、Chromium 全量 1492/36/0 + visual 169 + a11y 514/2、12 项目首跑 4458/18/108 与失败分类 A–F、14 项测试基础设施最小修复、兼容矩阵与 12 节报告、19 个证据日志）；合并 tip `8f45245` Lead 复跑 lint/format/typecheck/check:api-freeze/unit 155/2188 + 4 个修复 spec × 12 项目 432 passed 全绿，并复现 b03 Firefox ×4 失败确认缺陷 C；合并入 `fit2/rc-integration`，缺陷 C 由 R07F 修复。
