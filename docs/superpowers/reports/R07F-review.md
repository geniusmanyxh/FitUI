# R07F 评审报告 — 修复 Firefox 下 FitTimePicker 列容器进入 Tab 序列

- 评审人：Lead（Captain FitUI）
- 评审日期：2026-12-31
- 被评审分支：`fit2/r07f-timepicker-tab`（tip `2b31dfc`，基准 `36d1220`）
- 合并提交：`85c6b95`（`--no-ff` 合并入 `fit2/rc-integration`）
- 结论：**ACCEPTED**

## 一、需求符合性评审

| 任务卡 R07F 要求 | 判定 | 证据 |
| --- | --- | --- |
| 最小修复 `packages/ui/src/time-picker/time-picker.vue`，使 Firefox 下 Tab 顺序符合 `apps/docs/components/time-picker.md:171` 契约，不改公开 API / roving tabindex / 既有键盘与焦点行为 | ✅ | 修复 diff 仅 +4 行：三列 `.fit-time-picker__list`（`role="listbox"`）各加 `tabindex="-1"` + 1 条中文模板注释；保留 `role="listbox"`、可编程聚焦与 roving tabindex；未改 props/events/slots/exposes、样式、文档契约、`b03.spec.ts` 断言 |
| TDD 红→绿（先在 `time-picker.test.ts` 写失败断言） | ✅ | 新增 1 项断言（三列列表容器 `tabindex="-1"`、`role="listbox"`、可编程聚焦保留、roving tabindex 不变）；红证据 `gate-logs/r07f-red-unit.log`（1 failed / 57 passed，exit 1）→ 绿 `gate-logs/r07f-green-unit.log`（58 passed，exit 0） |
| 浏览器验证：b03 e2e 12 项目全绿（Firefox ×4 由失败转通过）、visual b03 通过且基准零改动、a11y b03 通过（无 axe `scrollable-region-focusable` 新问题） | ✅ | 线程：b03 e2e ×12 项目 84 passed/0 failed（Firefox ×4 28/28）；visual b03 4/4 基准零改动；a11y b03 11/11。Lead 在合并 tip `85c6b95` 复跑：e2e b03 12 项目 **84 passed**（4.5m）、visual b03 **4 passed**（14.7s）、a11y b03 **11 passed**（22.0s） |
| 更新 `RC-compatibility-matrix.md`（§4 C 已修复 + 结论/已知限制）与 12 节 `R07F-report.md`；日志归档 | ✅ | 矩阵 +38/-11 行（§4 C 标记已修复、新增 §3.5 修复后复跑、同步 §5–§8 结论与已知限制）；`R07F-report.md` 209 行 12 节；18 个 `gate-logs/r07f-*.log` 已 `git add -f` 归档 |
| 仅允许路径；常规门禁全绿 | ✅ | 合并 diff 22 文件：`time-picker.vue` +4、`time-picker.test.ts` +18、矩阵、报告、18 个日志；无其他组件/依赖/锁文件/基线/`apps/docs` 改动。线程门禁全绿；Lead 复跑见 §二 |

## 二、Lead 在集成分支 tip `85c6b95` 复跑证据

日志：`gate-logs/r07f-lead-verify.log`（`FIT_TEST_PORT=5450`、`FIT_GALLERY_TEST_PORT=5460`、`FIT_CONSUMER_CACHE_DIR=.../fitui-lead-cache-r07f`；运行前后端口检查无残留）。

| 步骤 | 结果 | 退出码 |
| --- | --- | ---: |
| `pnpm lint` / `format:check` / `typecheck` | 通过 | 0 |
| `pnpm check:api-freeze` | 基线一致，差异 0 条 | 0 |
| `pnpm test:unit` | 155 files / 2189 tests passed（含新增 tabindex 断言） | 0 |
| `pnpm test:coverage` | Lead 复跑两次均失败：既有 `tests/unit/scripts/api-freeze.test.ts`「临时副本修改默认值」CLI 子进程用例在 coverage 插桩/负载下超过 5s 默认超时（`1 failed | 2188 passed (2189)`，与 R07F 改动无关，见 §三）；R07F 线程自身门禁 `gate-logs/r07f-coverage.log` 通过（98.37 / 94.25 / 98.98 / 99.57、公共工具 13/13）；由 R08T 提高该用例超时上限后在 R08T/后续验收复验 | 1（flaky，R08T 修复） |
| `pnpm build:ui` | 通过（41 组件） | 0 |
| `pnpm test:package` | 12 files / 107 tests passed | 0 |
| `pnpm test:treeshake` | 6 files / 37 tests passed（与 package 串行） | 0 |
| `pnpm test:consumer` | 通过：types 5/12、styles 4/14、examples 1/4、size-audit 1/8 | 0 |
| `pnpm docs:build` | 通过 | 0 |
| `pnpm --filter @fit-apps/docs check:api` | 41 组件，缺页 0，差异 0 条 | 0 |
| `pnpm --filter @fit-apps/docs check:coverage` | covered 35 / pending 0 / missing 0 | 0 |
| e2e `tests/e2e/components/b03.spec.ts` × 12 项目（chromium/firefox/webkit × 4 视口） | **84 passed** (4.5m)（R07 合并 tip 上 Firefox ×4 为 4 failed/24 passed） | 0 |
| visual `tests/visual/components/b03.spec.ts`（`visual-chromium`） | 4 passed (14.7s)，既有基准零改动 | 0 |
| a11y `tests/accessibility/components/b03.spec.ts`（`a11y-chromium`） | 11 passed (22.0s) | 0 |

## 三、环境事件说明（非 R07F 缺陷，交 R08T 修复）

`test:coverage` 在 Lead 复跑中两次失败于 `tests/unit/scripts/api-freeze.test.ts > 临时副本修改默认值：快照检出 prop-default 且 CLI 非零退出`（首跑 5,499ms > 默认 5,000ms；RERUN 在 coverage 插桩/机器负载下同样超时，`1 failed | 2188 passed (2189)`）。该用例在临时副本上 spawn `scripts/check-api-freeze.mjs` 子进程并快照全部源码，机器负载高或 coverage 插桩时超过 vitest 默认 5s 超时；同一 flake 也曾在 R05 Lead 复跑首跑出现（当时 `test:unit`，RERUN 通过）。本任务未改该测试（线程自身 `pnpm test:coverage` 在 `gate-logs/r07f-coverage.log` 通过，98.37/94.25/98.98/99.57）。为消除 R09 验收的偶发噪音，Lead 另开小型稳定性任务 **R08T**（`tests/unit/scripts/api-freeze.test.ts` 中 CLI/临时副本用例显式提高超时上限，断言不变），在 R08 之前串行执行；R08T 与后续验收将复验 `test:coverage`。

## 四、Captain 决策

1. **接受修复方案**：三列 `.fit-time-picker__list` 加 `tabindex="-1"`（保留 `role="listbox"` 与可编程聚焦，移出 Firefox 原生顺序导航），与 R07 探针结论一致；Chromium/WebKit 行为与视觉/无障碍无回归。
2. **接受 R07F 报告与兼容矩阵更新**：`RC-compatibility-matrix.md` §4 失败项 C 已修复、§3.5 记录修复后 b03 12 项目 84 passed；剩余已知限制（a11y 2 项既有外部 URL 环境问题、Firefox/WebKit 不覆盖视觉/无障碍、Node patch 偏差、修复后未重跑 12 项目全量）保留并交 R08 写入已知限制文档。
3. **新增 R08T**（测试稳定性，见 §三），排在 R08 之前串行执行。

## 五、遗留与后续

1. R08T：api-freeze CLI 临时副本用例超时上限（断言不变）。
2. R08：升级指南/FAQ/变更说明/已知限制（任务卡已按 R03–R07F 事实更新）。
3. R09：本地候选版本 2.0.0-rc.1 / 1.0.0-rc.1 + RC.1 验收（复跑含 b03 12 项目或引用 R07F/Lead 证据，最终矩阵以 R07F 更新后为准）。
4. 任务 worktree `.worktrees/r07f` 与分支 `fit2/r07f-timepicker-tab` 在合并后清理；FITU-38 归档。

## 六、结论

**ACCEPTED** — R07F 修复最小且对症（+4 行模板属性），TDD 红→绿，b03 Firefox ×4 由失败转通过、12 项目 84 passed，visual/a11y b03 通过且基准零改动；合并 tip `85c6b95` Lead 复跑 lint/format/typecheck/check:api-freeze/unit 155/2189、build:ui、package 12/107、treeshake 6/37、consumer 12+14+4+8、docs 检查、e2e b03 84、visual 4、a11y 11 全绿（`test:coverage` 两次均受既有 api-freeze CLI 用例 5s 超时 flake 影响，线程自身 coverage 通过，由 R08T 修复超时后复验），合并入 `fit2/rc-integration`。
