# R07F 交付报告 — 修复 Firefox 下 FitTimePicker 列容器进入 Tab 序列（RC.1）

## 一、任务信息

| 项目 | 内容 |
| --- | --- |
| 任务 ID | R07F（FITU-38，RC.1，P1，R07 失败项 C 跟进） |
| 分支 | `fit2/r07f-timepicker-tab` |
| worktree | `.worktrees/r07f`（`F:/CodeSpace/FitUI/.worktrees/r07f`） |
| base SHA | `36d1220`（`fit2/rc-integration` tip，含 Beta.3、R03、R04、R05、R07） |
| 代码提交 SHA | `7f0584c`（test）、`0a6740d`（fix）；文档与证据提交紧随其后，最终 HEAD 以 `git log -1` 为准 |
| 状态 | **READY_FOR_REVIEW** |

**任务目标**：修复 R07 兼容矩阵实测发现的产品兼容性缺陷（失败项 C）——Firefox 把 `FitTimePicker` 的可滚动列容器 `.fit-time-picker__list` 纳入原生 Tab 序列，导致 Tab 顺序违反组件文档契约（`apps/docs/components/time-picker.md:171`「Tab 焦点圈定在浮层内循环（三列活动项首尾互跳）」）。要求最小修复、不改公开 API、不改 roving tabindex 与既有键盘/焦点行为、不改文档契约与 `tests/e2e/components/b03.spec.ts` 断言；TDD 红→绿；b03 12 项目 e2e、visual、a11y 全部通过；更新兼容矩阵并新增本报告与证据日志。

## 二、问题复现（含 Firefox 序列证据与 Lead 复现）

### 2.1 缺陷现象（R07 兼容矩阵 §4 失败项 C）

- Firefox 下 `tests/e2e/components/b03.spec.ts:64`「TimePicker：键盘导航（方向键/Home/End/左右列/Enter/Tab/Escape）与焦点还原」在 4 个 Firefox 项目（desktop-1440 / laptop-1280 / tablet-768 / mobile-390）全部失败：`expect(locator).toBeFocused()` 期望 Tab 后聚焦分钟活动项 `minute[tabindex="0"]`，实际焦点停在分钟列容器 `.fit-time-picker__list`（`role="listbox"`）。
- Chromium / WebKit 四视口均通过，Tab 序列满足契约 `hour 活动项 → minute 活动项 → second 活动项 → hour 活动项`。
- 契约出处：`apps/docs/components/time-picker.md:171`「Tab 焦点圈定在浮层内循环（三列活动项首尾互跳）」；`tests/e2e/components/b03.spec.ts:114-125` 与 `255-272` 断言三列活动项首尾互跳（测试断言正确，本任务未改测试）。

### 2.2 R07 Firefox 探针证据（`gate-logs/r07-firefox-probes.log`）

默认状态（未加 `tabindex`）的 Firefox Tab 序列：

```text
tp start: BUTTON class="fit-time-picker__option is-selected" unit=hour value=9 tabindex=0 role=option
tp Tab#1: DIV class="fit-time-picker__list" unit=minute value=null tabindex=null role=listbox
tp Tab#2: BUTTON class="fit-time-picker__option is-selected" unit=minute value=30 tabindex=0 role=option
tp Tab#3: DIV class="fit-time-picker__list" unit=second value=null tabindex=null role=listbox
tp Tab#4: BUTTON class="fit-time-picker__option is-selected" unit=second value=0 tabindex=0 role=option
tp Tab#5: BUTTON class="fit-time-picker__option is-selected" unit=hour value=9 tabindex=0 role=option
tp Tab#6: DIV class="fit-time-picker__list" unit=minute value=null tabindex=null role=listbox
tp Shift+Tab: BUTTON class="fit-time-picker__option is-selected" unit=second value=0 tabindex=0 role=option
```

即实测序列 `hour → minute listbox → minute → second listbox → second → hour`，比 Chromium/WebKit 多出两个可滚动容器停靠点。

同一探针在页面内为 `.fit-time-picker__list` 加 `tabindex="-1"` 后：

```text
after tabindex=-1 start: BUTTON unit=hour value=9 role=option tabindex=0
after tabindex=-1 Tab#1: BUTTON unit=minute value=30 role=option tabindex=0
after tabindex=-1 Tab#2: BUTTON unit=second value=0 role=option tabindex=0
after tabindex=-1 Tab#3: BUTTON unit=hour value=9 role=option tabindex=0
after tabindex=-1 Tab#4: BUTTON unit=minute value=30 role=option tabindex=0
after tabindex=-1 Shift+Tab: BUTTON unit=hour value=9 role=option tabindex=0
```

Tab 序列恢复 `hour → minute → second → hour`、Shift+Tab 反向，验证了候选修复方向。

### 2.3 Lead 在合并 tip 复现（`gate-logs/r07-lead-verify.log`）

Lead 在 `fit2/rc-integration` @ `36d1220` 复跑 `tests/e2e/components/b03.spec.ts` Firefox ×4 视口：**4 failed / 24 passed**（2.3m）。失败均为 `b03.spec.ts:119` `await expect(activeMinute).toBeFocused()`，报错 `Expected: focused / Received: inactive`，焦点落在列容器而非分钟活动选项。

### 2.4 本任务 TDD 红证据（`gate-logs/r07f-red-unit.log`）

在 `packages/ui/src/time-picker/__tests__/time-picker.test.ts` 新增断言后、实现前运行：

```text
$ pnpm exec vitest run packages/ui/src/time-picker/__tests__/time-picker.test.ts
FAIL ... > 三列列表容器 tabindex="-1"：保留 listbox 语义与可编程聚焦，不进入 Tab 序列（Firefox 兼容）
AssertionError: expected [ null, null, null ] to deeply equal [ '-1', '-1', '-1' ]
Test Files  1 failed (1)
     Tests  1 failed | 57 passed (58)
EXIT=1
```

既有 57 项单测保持通过，仅新增断言失败，确认因行为缺失而失败。

## 三、根因

- 组件三列时/分/秒列表容器 `.fit-time-picker__list` 使用 `overflow-y: auto`（样式 `packages/ui/src/time-picker/style/index.css:207-219`，高度 200px，列内 24/60/60 个选项溢出可滚动）、`role="listbox"`，模板未声明 `tabindex`（`packages/ui/src/time-picker/time-picker.vue:713/743/773` 附近）。
- Firefox 会把可滚动容器（`overflow-y: auto/scroll` 且内容溢出）默认纳入键盘焦点与原生 Tab 顺序；Chromium/WebKit 不会。因此 Firefox 在列活动项之间插入两个 `role="listbox"` 容器停靠点。
- 组件浮层的 Tab 处理 `onPanelKeydown` / `getTabbables`（`time-picker.vue:539-576`）只在首尾边界（`active === last` / `active === first`）调用 `preventDefault()` 并手动首尾互跳，中间步骤交给浏览器原生顺序；因此 Firefox 的原生序列缺陷直接暴露在中间步骤。
- 列内选项本身已是 roving tabindex（每列活动项 `0`、其余 `-1`），所以问题仅在于列容器自身被 Firefox 视为可聚焦且可 Tab 到达；显式 `tabindex="-1"` 可保留其可编程聚焦/滚动能力（以及 `role="listbox"` 语义），同时把它移出顺序导航，与 Chromium/WebKit 的既有行为一致。

## 四、改动范围

**产品修复（最小）**

- `packages/ui/src/time-picker/time-picker.vue`（+4 行）：
  - 三列 `.fit-time-picker__list` 容器各增加静态属性 `tabindex="-1"`；
  - 在 `.fit-time-picker__columns` 前增加一条中文模板注释说明 Firefox 可滚动容器行为与保留原因。
  - 未改动 `onPanelKeydown` / `getTabbables` / `useFocusTrap` / `onColumnKeydown` / roving tabindex / 选项模板 / 事件 / `defineExpose` / 样式。

**测试（TDD）**

- `packages/ui/src/time-picker/__tests__/time-picker.test.ts`（+18 行）：在 `FitTimePicker 基础渲染与受控值` 下新增用例「三列列表容器 tabindex="-1"：保留 listbox 语义与可编程聚焦，不进入 Tab 序列（Firefox 兼容）」，断言：
  - 三列 `.fit-time-picker__list` 均带 `tabindex="-1"`；
  - `role="listbox"` 语义保留；
  - 列容器仍可编程聚焦（`lists[1].focus()` → `document.activeElement === lists[1]`）；
  - 列内 roving tabindex 不变（时/分/秒三列活动项仍分别为 `09`/`05`/`07`，`tabindex="0"`）。
  - 既有 57 项单测未改动、未删除、未跳过。

**文档与证据**

- `docs/superpowers/reports/RC-compatibility-matrix.md`：§4 失败项 C 标记已修复（修复方式、b03 12 项目 84/84、visual/a11y b03、日志）；新增 §3.5 R07F 修复后定向验证；同步 §5 矩阵、§6 端口/日志、§7 已知限制、§8 结论（注明「修复后 b03 全绿；其余 14 项测试基础设施修复已于 R07 完成」）。
- 新增 `docs/superpowers/reports/R07F-report.md`（本报告，12 节）。
- 新增 `gate-logs/r07f-*.log`（`git add -f`）：`r07f-red-unit.log`、`r07f-green-unit.log`、`r07f-e2e-b03.log`、`r07f-visual-b03.log`、`r07f-a11y-b03.log`、`r07f-lint.log`、`r07f-format.log`、`r07f-typecheck.log`、`r07f-api-freeze.log`、`r07f-unit.log`、`r07f-coverage.log`、`r07f-build-ui.log`、`r07f-package.log`、`r07f-treeshake.log`、`r07f-consumer.log`、`r07f-docs-check-api.log`、`r07f-docs-check-coverage.log`、`r07f-docs-build.log`。

**未改动（逐项确认）**

- 公开 API / `docs/superpowers/api/public-api-freeze.json` / `scripts/check-api-freeze.mjs`：未改。
- `apps/docs/**`（含 `apps/docs/components/time-picker.md` 契约）：未改。
- `tests/e2e/components/b03.spec.ts` 及其他既有测试断言：未改；无删除/跳过/弱化断言。
- 其他组件、`packages/ai/src`、依赖、`pnpm-lock.yaml`、`pnpm-workspace.yaml`、视觉/性能基线、`internal/testing/**`、`.github/workflows/**`：未改。
- 主工作区 `F:/CodeSpace/FitUI`、`.worktrees/integration`、`.worktrees/beta3-integration` 及其他 worktree：未触碰。

## 五、公共 API 与兼容影响

- **公开 API 零改动**：`pnpm check:api-freeze` 输出「公开 API 冻结基线一致（差异 0 条）：@geniusmanyxh/fit-ai（15 组件 / 37 类型 / 35 导出子路径 / 19 公开值）；@geniusmanyxh/fit-ui（55 组件 / 179 类型 / 89 导出子路径 / 80 公开值）」，exit 0。Props / events / slots / exposes 与 `types.ts` 未变；`pnpm --filter @fit-apps/docs check:api` 输出「合计：41 组件，缺页 0，差异 0 条」，exit 0。
- **契约对齐**：实现向文档契约 `apps/docs/components/time-picker.md:171` 对齐（Tab 焦点圈定在浮层内循环，三列活动项首尾互跳），未修改文档。
- **Firefox 行为变化**：Tab/Shift+Tab 序列由 `hour → minute listbox → minute → second listbox → second → hour` 恢复为 `hour → minute → second → hour`（反向同理）；与 Chromium/WebKit 一致。R07 探针与 R07F b03 12 项目实测验证。
- **Chromium/WebKit 行为**：两引擎本就不把 `.fit-time-picker__list` 纳入 Tab 序列；`getTabbables()`（`[tabindex]:not([tabindex="-1"])`）与 `useFocusTrap` 的 `FOCUSABLE_SELECTOR` 同样排除 `[tabindex="-1"]`，首尾循环逻辑与顺序不变。b03 在 Chromium/WebKit ×4 视口 56 例全部通过（84 总数 − Firefox 28）。
- **无障碍语义**：`role="listbox"` + `aria-label`（时/分/秒）与选项 `role="option"` / `aria-selected` / `aria-disabled` / roving tabindex 不变；列容器仍可编程聚焦。axe-core 4.14.1 `scrollable-region-focusable` 规则要求 `any: ['focusable-content', 'focusable-element']`，每列均含 `tabindex="0"` 活动选项满足 `focusable-content`；a11y b03 11/11 实测通过（含三列浮层展开态与步长浮层展开态明暗主题）。
- **既有交互不变**：方向键/Home/End/ArrowLeft/ArrowRight/Enter/Space/Escape、焦点还原、外部点击关闭、点击选择保持展开、清空、步长与时间限制、表单校验联动均未改动，由 b03 与单测回归覆盖。

## 六、测试命令、结果与退出码

所有命令在工作树根 `F:/CodeSpace/FitUI/.worktrees/r07f` 执行；日志位于 `gate-logs/r07f-*.log`。

| # | 命令 | 结果 | exit | 日志 |
| ---: | --- | --- | ---: | --- |
| 1 | `pnpm exec vitest run packages/ui/src/time-picker/__tests__/time-picker.test.ts`（TDD 红，实现前） | 1 failed / 57 passed（58）；`expected [ null, null, null ] to deeply equal [ '-1', '-1', '-1' ]` | 1 | `r07f-red-unit.log` |
| 2 | `pnpm exec vitest run packages/ui/src/time-picker/__tests__/time-picker.test.ts`（TDD 绿，实现后） | 58 passed（58） | 0 | `r07f-green-unit.log` |
| 3 | `pnpm lint` | 0 warnings / 0 errors（1138 files，96 rules） | 0 | `r07f-lint.log` |
| 4 | `pnpm format:check` | All matched files use the correct format（1367 files） | 0 | `r07f-format.log` |
| 5 | `pnpm typecheck` | vue-tsc 无错误 | 0 | `r07f-typecheck.log` |
| 6 | `pnpm check:api-freeze` | 差异 0 条（fit-ai 15/37/35/19；fit-ui 55/179/89/80） | 0 | `r07f-api-freeze.log` |
| 7 | `pnpm test:unit` | 155 files / **2189 passed**（基线 2188 + 新增 1 项） | 0 | `r07f-unit.log` |
| 8 | `pnpm test:coverage` | 155 files / 2189 passed；All files **98.37 / 94.25 / 98.98 / 99.57**（与基线一致）；`time-picker.vue` 96.24 / 90.64 / 98.21 / 99.2；公共工具 `demo-protocol.ts` 13/13（100%）PASS | 0 | `r07f-coverage.log` |
| 9 | `pnpm build:ui` | 生成 41 个组件入口，构建完成 | 0 | `r07f-build-ui.log` |
| 10 | `FIT_CONSUMER_CACHE_DIR="C:/Users/16245/AppData/Local/Temp/fitui-r07f-cache" pnpm test:package` | 12 files / 107 passed | 0 | `r07f-package.log` |
| 11 | `rm -rf node_modules/.cache/q02-ai-consumer && FIT_CONSUMER_CACHE_DIR="C:/Users/16245/AppData/Local/Temp/fitui-r07f-cache" pnpm test:treeshake`（与 package 串行） | 6 files / 37 passed | 0 | `r07f-treeshake.log` |
| 12 | `FIT_CONSUMER_CACHE_DIR="C:/Users/16245/AppData/Local/Temp/fitui-r07f-cache" pnpm test:consumer` | types 5 files/12、styles 4 files/14、examples 1 file/4、size-audit 1 file/8 全部通过（12+14+4+8） | 0 | `r07f-consumer.log` |
| 13 | `pnpm --filter @fit-apps/docs check:api` | 41 组件，缺页 0，差异 0 条 | 0 | `r07f-docs-check-api.log` |
| 14 | `pnpm --filter @fit-apps/docs check:coverage` | 35 目录：covered 35 / pending 0 / missing 0 | 0 | `r07f-docs-check-coverage.log` |
| 15 | `pnpm docs:build` | build complete in 4.40s | 0 | `r07f-docs-build.log` |

- 说明：本任务未改 `apps/docs/**`，仍实际运行 docs 构建、`check:api` 与 `check:coverage` 以确认无回归；`test:package` / `test:treeshake` 串行执行，三者均使用独立消费缓存 `C:/Users/16245/AppData/Local/Temp/fitui-r07f-cache`（未污染共享 `%TEMP%/fitui-consumer-cache`）。
- 门禁基线核对：unit 155 文件/2188 → 155 文件/2189（仅新增 1 项）；coverage 98.37/94.25/98.98/99.57 不变；package 12/107、treeshake 6/37、consumer 12+14+4+8、check:api-freeze 差异 0、docs check:api 41/0/0、check:coverage 35/35 均与基线一致且全部 exit 0。

## 七、浏览器验证

浏览器二进制核对：`%LOCALAPPDATA%/ms-playwright` 含冻结 Playwright 1.66.1 所需 `chromium-1260`、`chromium_headless_shell-1260`、`firefox-1589`、`webkit-2413`（另有其他项目遗留的 1228/1586/1011 目录，Playwright 按精确 revision 使用，未重装、未改动共享目录）。

| 范围 | 命令 | 结果 | 耗时 | exit | 日志 |
| --- | --- | --- | --- | ---: | --- |
| e2e b03 × 12 项目（chromium/firefox/webkit × desktop-1440/laptop-1280/tablet-768/mobile-390） | `FIT_TEST_PORT=5450 FIT_GALLERY_TEST_PORT=5460 pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --project=chromium-* --project=firefox-* --project=webkit-* tests/e2e/components/b03.spec.ts` | **84 passed / 0 failed**（每项目 7 例全部通过；Firefox ×4 由 R07 的 4 failed 转为 28/28 通过） | 2.7m | 0 | `r07f-e2e-b03.log` |
| visual b03（`visual-chromium`） | `FIT_TEST_PORT=5450 FIT_GALLERY_TEST_PORT=5460 pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --project=visual-chromium tests/visual/components/b03.spec.ts` | **4 passed / 0 failed**（状态示例亮/暗、三列浮层亮/暗）；既有视觉基准零改动，未使用 `--update-snapshots`，`git status --short tests/visual` 为空 | 11.5s | 0 | `r07f-visual-b03.log` |
| a11y b03（`a11y-chromium`） | `FIT_TEST_PORT=5450 FIT_GALLERY_TEST_PORT=5460 pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --project=a11y-chromium tests/accessibility/components/b03.spec.ts` | **11 passed / 0 failed**（basic/features/states 明暗 6 例 + 三列/步长浮层展开态明暗 4 例 + 表单错误态 1 例）；axe 无 serious/critical 违规，未触发 `scrollable-region-focusable` | 15.8s | 0 | `r07f-a11y-b03.log` |

- b03 键盘用例（`b03.spec.ts:64`）在 Firefox ×4 实测通过：展开后聚焦小时活动项 → Tab → 分钟活动项 → Tab → 秒活动项 → Tab → 小时活动项 → Shift+Tab → 秒活动项，同时覆盖方向键/Home/End/左右列/Enter/Escape 与焦点还原；`b03.spec.ts:255` 覆盖外部点击关闭与 Tab 首尾循环。
- 端口：按任务卡使用 `FIT_TEST_PORT=5450`（playground）、`FIT_GALLERY_TEST_PORT=5460`（gallery）；admin-example 5148、ai-workspace-example 5163、migration-example 5153 为默认端口且运行时空闲；每次运行前后 `netstat -ano | grep LISTENING` 检查 5148/5153/5163/5450/5460 无残留监听，未占用主工作区预览 5100/5385。
- 其他 time-picker 相关 spec 检查：`tests/e2e/components/c13.spec.ts` 仅在 Form readonly 用例中点击 `FitTimePicker` 触发器断言只读时不展开（不涉及浮层 Tab 序列），本任务未改 Form/readonly 逻辑，未运行该可选回归；`tests/e2e/components/b03.spec.ts` 已覆盖 TimePicker 全部交互与键盘契约。
- 截图/视觉证据：本任务未产生新截图；既有 b03 4 张视觉基准（`b03-light.png`、`b03-dark.png`、`b03-panel-light.png`、`b03-panel-dark.png`）在零改动前提下通过，说明 `tabindex` 属性不改变像素渲染。

## 八、性能与体积

- **运行时**：仅模板静态属性与一条模板注释改动，无新增 JS 逻辑、事件监听、定时器、观察器或响应式状态；运行时零额外开销。Firefox 下 Tab 导航减少 2 个多余停靠点（交互体验改善）。
- **构建产物**：`pnpm build:ui` 通过；编译产物 `packages/ui/dist/time-picker-Y5m724R-.js`（31,186 B 未压缩）中三列模板编译为 `... role=listbox tabindex=-1 ...`，模板注释在编译时剔除；无新增文件/依赖/子路径，样式文件零改动。
- **门禁**：`test:package`（12/107）、`test:treeshake`（6/37）、`test:consumer`（含 size-audit 8 项）全部通过，未出现体积/摇树回归；未单独重跑 `test:perf`（非本任务门禁，且无运行时路径变化）。

## 九、两轮评审发现与修复

**第一轮（正确性 / 覆盖）**

- 核对三列容器全部修复（`hour` / `minute` / `second` 各 `tabindex="-1"`），面板自身既有 `tabindex="-1"` 与清空按钮先例一致；`role="listbox"`、`aria-label`、`onColumnKeydown` 均保留。
- 核对 Tab 逻辑：`getTabbables()` 选择器为 `'button:not([tabindex="-1"]), [href], input:not([tabindex="-1"]), select:not([tabindex="-1"]), textarea:not([tabindex="-1"]), [tabindex]:not([tabindex="-1"])'`，列容器加 `-1` 后仍不进入 `getTabbables()`，首元素/末元素仍为小时/秒活动项，边界循环逻辑与改动前一致；`useFocusTrap` 的 `FOCUSABLE_SELECTOR` 同样排除 `[tabindex="-1"]`，中间步骤仍交给浏览器原生顺序，Firefox 现在与 Chromium/WebKit 一致。
- 核对无障碍规则实现：阅读 axe-core 4.14.1 中 `scrollable-region-focusable`（`any: ['focusable-content', 'focusable-element']`）与 `focusableContentEvaluate`（存在 tabbable 后代即通过），确认每列活动选项 `tabindex="0"` 满足该检查；随后以 a11y b03 11/11（含展开态明暗）实测确认无违规。
- 核对单测红→绿：红阶段 1 failed / 57 passed，绿阶段 58/58；新增断言覆盖属性、语义、可编程聚焦与 roving tabindex；覆盖率未下降（time-picker.vue 96.24/90.64/98.21/99.2，整体 98.37/94.25/98.98/99.57 与基线一致）。
- 发现与处理：评估过在 `onPanelKeydown` 中显式 `preventDefault()` 并手动在活动选项间转移焦点的备选方案，因其扩大行为面、与浏览器原生顺序重复且需要额外处理 Shift+Tab/禁用项边界，不如静态 `tabindex="-1"` 最小且与 Chromium/WebKit 既有行为一致，故采用属性方案（与 R07 探针验证一致）。无遗留正确性缺陷。

**第二轮（契约 / 可维护性）**

- 契约：实现向 `apps/docs/components/time-picker.md:171` 对齐，文档契约未改；公开 API 冻结差异 0 条；`docs check:api` 41/0/0；`docs check:coverage` 35/35。
- 路径与纪律：改动全部位于允许路径（`packages/ui/src/time-picker/**`、`docs/superpowers/reports/RC-compatibility-matrix.md`、新增 `docs/superpowers/reports/R07F-report.md` 与 `gate-logs/r07f-*.log`）；未改其他组件、`packages/ai`、依赖/锁文件、`apps/docs/**`、既有测试断言/视觉基准、CI 配置；未删除/跳过测试；未 push/合并/tag/部署。
- 代码质量：模板注释为中文、与文件既有中文注释风格一致，说明 Firefox 根因防止后续误删；`tabindex="-1"` 静态属性写法与组件面板/清空按钮一致；`pnpm exec oxfmt` 已格式化，lint/format:check/typecheck/diff --check 全部通过。
- 文档一致性：更新兼容矩阵后全局检索确认无残留「未修复 / 待 Lead / 决定是否开修复 / 报 Lead」表述；§3.5 新增定向验证表、§4 C 行、§5 矩阵、§6 日志清单、§7 已知限制、§8 结论与 R07F 实测计数逐项一致（b03 84 = 12×7；visual 4；a11y 11；unit 2189 = 2188+1）。
- 发现与处理：矩阵中旧「未修复」表述与 §4 合计行已同步更新为已修复并注明「修复后 b03 全绿；其余 14 项测试基础设施修复已于 R07 完成」；报告补充 TDD 红/绿输出与编译产物证据。无未解决项。

## 十、剩余风险

1. **Firefox/WebKit 视觉与无障碍未覆盖**：`visual-chromium` / `a11y-chromium` 仅定义 Chromium 项目（本机与 CI nightly 一致）；本任务 b03 visual/a11y 验证仅 Chromium。Firefox/WebKit 的 b03 视觉/无障碍属于既有矩阵范围边界，未新增覆盖。
2. **12 项目全量未在修复后重跑**：R07 已完成 12 项目全量首跑（4458/18/108）与 4 个测试基础设施修复用例的定向复跑（48/48）及 Chromium 全量回归（1492/36/0）；R07F 仅定向运行 b03 ×12 项目 84/84、visual b03 4/4、a11y b03 11/11，未再花费约 3 小时重跑全量。按修复推算全量应为 4472 通过 / 0 失败 / 108 跳过，但未作为实测结果宣称。
3. **a11y 既有环境失败 2 项**：`q04-core` avatar/fallback 明暗依赖外部 URL 5s 内 404 回退，本机网络超时（Beta.2 先例，不修测试），与本次改动无关。
4. **工具链 patch 偏差**：Node 实测 v24.11.1（冻结口径 Node 24；ADR-001 记录的 24.12.0 为性能基线环境），其余冻结依赖精确命中；本任务未升级/改动依赖或锁文件。
5. **共享浏览器目录**：`%LOCALAPPDATA%/ms-playwright` 含其他项目遗留旧 revision 目录；若后续被其他项目删除/改动 1260/1589/2413，需按 `pnpm --filter @fit-internal/testing exec playwright install chromium firefox webkit` 恢复，不要改测试断言。
6. **未来回归风险**：若后续重构误删三列容器的 `tabindex="-1"`，Firefox Tab 序列会回归多出两个停靠点；已由单测属性断言（`time-picker.test.ts` 新增用例）、模板注释与 b03 Firefox ×4 回归共同防护。
7. **端口/残留**：本任务使用 5450/5460，未使用 docs 预览端口 5399（未改 docs spec/页面）；运行前后检查无残留监听，未干扰主工作区 5100/5385。

## 十一、提交记录

1. `7f0584c` — `test(time-picker): 新增三列列表容器 tabindex 契约断言`（`packages/ui/src/time-picker/__tests__/time-picker.test.ts`）
2. `0a6740d` — `fix(time-picker): 为三列列表容器增加 tabindex=-1 修复 Firefox Tab 序列`（`packages/ui/src/time-picker/time-picker.vue`）
3. `docs(compat): 更新 R07 兼容矩阵标记 Firefox TimePicker 缺陷已修复`（`docs/superpowers/reports/RC-compatibility-matrix.md`；SHA 见 `git log`）
4. `docs(report): 新增 R07F 修复报告与门禁证据`（`docs/superpowers/reports/R07F-report.md`、`gate-logs/r07f-*.log` 经 `git add -f`；SHA 见 `git log`）

- 仅本地提交，停留在 `fit2/r07f-timepicker-tab`；未 push、未合并、未打 tag、未发布、未部署；未 amend/rebase 已有提交。

## 十二、状态

- **状态：READY_FOR_REVIEW**
- 失败项：0（所有必跑门禁与浏览器验证 exit 0；唯一预期失败为 TDD 红阶段记录在案）。
- 需 Lead 决定事项：无阻塞决策；请 Lead 评审 diff 与证据并在集成 worktree 复核（可复跑 b03 Firefox ×4 或 12 项目、visual/a11y b03）。
- 最终 HEAD 以 `git log -1` 为准（本报告与兼容矩阵、`gate-logs/r07f-*.log` 的文档提交位于代码提交 `0a6740d` 之后）。
